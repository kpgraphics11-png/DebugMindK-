import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  analyzeCppSourceWithAI,
  evaluatePracticeAnswer,
  selectAdaptiveQuestion,
  TAXONOMY_MAP,
} from './server/debugmindData.ts';
import { generateCodingoReply, type CodingoContextData } from './server/codingoEngine.ts';
import {
  createFirebaseTokenVerifier,
  resolveQuestionBankItem,
  type VerifiedFirebaseCaller,
} from './server/firebaseAuth.ts';

const SERVER_ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(SERVER_ROOT_DIR, '.env') });
if (fs.existsSync(path.join(SERVER_ROOT_DIR, '.env.local'))) {
  dotenv.config({ path: path.join(SERVER_ROOT_DIR, '.env.local') });
}

interface AuthenticatedRequest extends Request {
  firebaseUser?: VerifiedFirebaseCaller;
}

function createApiError(status: number, message: string): Error & { status: number } {
  return Object.assign(new Error(message), { status });
}

function handleApiError(res: Response, err: unknown) {
  const maybeStatus = (err as { status?: number })?.status;
  const status = typeof maybeStatus === 'number' ? maybeStatus : 500;
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(status).json({ detail: message });
}

function getAllowedOrigins(): Set<string> {
  const candidates = [
    process.env.CORS_ORIGIN,
    process.env.FRONTEND_URL,
    process.env.APP_URL,
    process.env.RENDER_EXTERNAL_URL,
  ];
  const allowed = new Set<string>();
  for (const raw of candidates) {
    if (!raw) continue;
    for (const part of raw.split(',')) {
      const cleaned = part.trim().replace(/\/+$/, '');
      if (cleaned && cleaned !== '*') {
        try {
          allowed.add(new URL(cleaned).origin);
        } catch {
          // Ignore malformed origin entries
        }
      }
    }
  }
  return allowed;
}

function sanitizeCodingoContext(
  raw: unknown,
  caller: VerifiedFirebaseCaller,
): CodingoContextData {
  const fallback: CodingoContextData = {
    profile: {
      name: caller.name,
      institution: '',
      role: 'Student',
    },
    code_analyzer: {
      total_submissions: 0,
      category_counts: [],
      recent_submissions: [],
    },
    practice: {
      total_attempted: 0,
      total_solved: 0,
      total_incorrect: 0,
      accuracy_percent: null,
      category_performance: [],
      recent_attempts: [],
    },
  };

  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<CodingoContextData>;
  return {
    profile: {
      name: typeof obj.profile?.name === 'string' && obj.profile.name.trim()
        ? obj.profile.name.trim().slice(0, 100)
        : caller.name,
      institution: typeof obj.profile?.institution === 'string'
        ? obj.profile.institution.trim().slice(0, 150)
        : '',
      role: typeof obj.profile?.role === 'string'
        ? obj.profile.role.trim().slice(0, 150)
        : 'Student',
    },
    code_analyzer: {
      total_submissions: Number(obj.code_analyzer?.total_submissions) || 0,
      category_counts: Array.isArray(obj.code_analyzer?.category_counts)
        ? obj.code_analyzer.category_counts.slice(0, 18)
        : [],
      recent_submissions: Array.isArray(obj.code_analyzer?.recent_submissions)
        ? obj.code_analyzer.recent_submissions.slice(0, 10)
        : [],
    },
    practice: {
      total_attempted: Number(obj.practice?.total_attempted) || 0,
      total_solved: Number(obj.practice?.total_solved) || 0,
      total_incorrect: Number(obj.practice?.total_incorrect) || 0,
      accuracy_percent:
        typeof obj.practice?.accuracy_percent === 'number'
          ? obj.practice.accuracy_percent
          : null,
      category_performance: Array.isArray(obj.practice?.category_performance)
        ? obj.practice.category_performance.slice(0, 18)
        : [],
      recent_attempts: Array.isArray(obj.practice?.recent_attempts)
        ? obj.practice.recent_attempts.slice(0, 10)
        : [],
    },
  };
}

async function startServer() {
  const tokenVerifier = createFirebaseTokenVerifier(SERVER_ROOT_DIR);
  console.log(
    `[DebugMind Auth] Firebase Auth & Firestore mode (${tokenVerifier.projectId ?? 'unconfigured'})`,
  );

  async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      req.firebaseUser = await tokenVerifier.verifyBearer(req.headers.authorization);
      next();
    } catch (err) {
      const authErr = err as { status?: number; message?: string };
      res.status(authErr.status || 401).json({ detail: authErr.message || 'Authentication required.' });
    }
  }

  const app = express();
  app.set('trust proxy', 1);
  const allowedOrigins = getAllowedOrigins();
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      service: 'DebugMind API',
      auth_mode: 'firebase',
      storage_mode: 'firestore',
    });
  });

  // ============================================================
  // CODE ANALYZER
  // ============================================================
  app.post('/api/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 20_000) {
        throw createApiError(400, 'Submitted C++ code must be between 1 and 20,000 characters.');
      }
      const {
        issues,
        classification,
        evidence_interpretations,
        aggregated_evidence,
        explanation,
        causal_context,
        tools_run,
      } = await analyzeCppSourceWithAI(code);
      const id = crypto.randomUUID().replace(/-/g, '');
      const submitted_at = new Date().toISOString();

      res.json({
        id,
        submitted_at,
        code,
        issues,
        classification,
        evidence_interpretations,
        aggregated_evidence,
        explanation,
        causal_context,
        tools_run,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  // ============================================================
  // PRACTICE QUESTIONS (STATELESS ACROSS SERVER RESTARTS)
  // ============================================================
  app.post('/api/questions/generate', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const difficulty = req.body?.difficulty;
      const category = req.body?.category ?? null;
      if (difficulty !== 'Easy' && difficulty !== 'Medium' && difficulty !== 'Hard') {
        throw createApiError(400, 'Difficulty must be Easy, Medium, or Hard.');
      }
      if (category !== null && !TAXONOMY_MAP.has(category)) {
        throw createApiError(400, 'Unknown category.');
      }

      const excludeQuestionId =
        typeof req.body?.exclude_question_id === 'string' ? req.body.exclude_question_id : null;
      const lastItemId = excludeQuestionId
        ? resolveQuestionBankItem(excludeQuestionId)?.id ?? null
        : null;

      const recentItemIds = Array.isArray(req.body?.recent_item_ids)
        ? req.body.recent_item_ids.map(String).slice(0, 200)
        : [];
      const categoryStats = Array.isArray(req.body?.category_stats)
        ? req.body.category_stats
            .filter(
              (c: unknown): c is { category: string; attempted: number; solved: number } =>
                Boolean(c && typeof c === 'object' && 'category' in c),
            )
            .slice(0, 18)
        : [];

      const selected = selectAdaptiveQuestion({
        difficulty,
        category,
        recentItemIds,
        lastItemId,
        categoryStats,
      });
      if (!selected) {
        throw createApiError(404, 'No questions available.');
      }

      const question_id = `${selected.id}__${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

      res.json({
        question_id,
        target_category: selected.target_category,
        difficulty: selected.difficulty,
        question: selected.question,
        cpp_code: selected.cpp_code,
        expected_answer: selected.expected_answer,
        explanation: selected.explanation,
        learning_objective: selected.learning_objective,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/questions/validate', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const questionId = String(req.body?.question_id ?? '');
      const answer = String(req.body?.answer ?? '');
      const item = resolveQuestionBankItem(questionId);
      if (!item) {
        throw createApiError(404, 'Question not found or no longer available.');
      }
      const correct = evaluatePracticeAnswer(item, answer);

      res.json({
        correct,
        explanation: item.explanation,
        expected_answer: item.expected_answer,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/questions/validate-generation', requireAuth, (req: AuthenticatedRequest, res) => {
    const questionId = String(req.body?.question_id ?? '');
    const item = resolveQuestionBankItem(questionId);
    if (!item) {
      res.json({
        question_id: questionId,
        valid: false,
        target_category: String(req.body?.target_category ?? ''),
        compilation_status: 'not_run',
        diagnostic_match: false,
        validation_errors: ['Question was not recognized in the question bank.'],
      });
      return;
    }
    res.json({
      question_id: questionId,
      valid: true,
      target_category: item.target_category,
      compilation_status: 'not_run',
      diagnostic_match: true,
      validation_errors: [],
    });
  });

  // ============================================================
  // CODINGO ASSISTANT
  // ============================================================
  app.post('/api/codingo/chat', requireAuth, async (req: AuthenticatedRequest, res) => {
    const question = String(req.body?.question ?? '').trim();
    if (question.length < 2) {
      res.status(422).json({ detail: 'Please enter a more specific question.' });
      return;
    }

    const context = sanitizeCodingoContext(req.body?.context, req.firebaseUser!);

    try {
      const reply = await generateCodingoReply(question, context);
      res.json({
        answer: reply.answer,
        assistant: 'Codingo',
        model: reply.model,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Codingo could not generate a response.';
      res.status(503).json({ detail: `Codingo AI error: ${msg}` });
    }
  });

  // ============================================================
  // VITE MIDDLEWARE (DEV) / STATIC DIST (PROD)
  // ============================================================
  const httpServer = http.createServer(app);
  const distDir = path.join(SERVER_ROOT_DIR, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (process.env.RENDER === 'true' && fs.existsSync(path.join(distDir, 'index.html')));
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
      plugins: [
        {
          name: 'safe-vite-hmr-client',
          transform(code, id) {
            if (!id.endsWith('vite/dist/client/client.mjs')) return null;
            if (hmrDisabled) {
              return code.replace(
                'transport.connect(createHMRHandler(handleMessage));',
                '/* HMR disabled */',
              );
            }
            return code
              .replace(
                /console\.error\(`\[vite\] failed to connect to websocket[\s\S]*?`\);/g,
                'console.debug("[vite] websocket HMR connection unavailable.");',
              )
              .replace(
                'transport.connect(createHMRHandler(handleMessage));',
                'transport.connect(createHMRHandler(handleMessage)).catch(() => {});',
              );
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    app.all('/api/*', (_req, res) => {
      res.status(404).json({ detail: 'API endpoint not found.' });
    });
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`DebugMind server listening on http://localhost:${port}`);
  });
}

void startServer();
