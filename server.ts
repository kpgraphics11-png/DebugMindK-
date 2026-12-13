import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createAuthService,
  createEnvEmailSender,
  hasConfiguredEmailProvider,
  toPublicUser,
  type StoredUser,
} from './server/authOtp.ts';
import { generateCodingoReply } from './server/codingoEngine.ts';
import {
  analyzeCppSourceWithAI,
  evaluatePracticeAnswer,
  selectAdaptiveQuestion,
  TAXONOMY_MAP,
} from './server/debugmindData.ts';
import { createPersistentAppStore } from './server/persistence.ts';
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  extractAuthHeaderFromRequest,
  isRequestSecure,
  isSafeCookieMutation,
  resolveQuestionBankItem,
} from './server/serverAuth.ts';
import {
  computeActivityTimeline,
  computeCategoryStats,
  computeCodingoContext,
  computeDistribution,
  computeHistory,
  computeMisconceptionProfile,
  computeOverview,
  computePilotResults,
  computeRecentActivity,
  computeRecommendation,
} from './src/services/progressAnalytics.ts';

const SERVER_ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(SERVER_ROOT_DIR, '.env') });
if (fs.existsSync(path.join(SERVER_ROOT_DIR, '.env.local'))) {
  dotenv.config({ path: path.join(SERVER_ROOT_DIR, '.env.local') });
}

interface AuthenticatedRequest extends Request {
  currentUser?: StoredUser;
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

async function startServer() {
  const store = await createPersistentAppStore({ workspaceRoot: SERVER_ROOT_DIR });
  const requireEmailOtp = hasConfiguredEmailProvider(process.env);
  const authService = createAuthService({
    store: store.authStore,
    secret: store.secret,
    sendEmail: createEnvEmailSender(process.env),
    requireEmailOtp,
  });

  console.log(
    `[DebugMind Store] Running in ${store.mode} mode (${store.mode === 'file' ? store.dataFile : 'PostgreSQL'}) | emailOtp=${requireEmailOtp}`,
  );

  async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const authHeader = extractAuthHeaderFromRequest(req);
      req.currentUser = await authService.authenticateBearer(authHeader);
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
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    if (!isSafeCookieMutation(req, allowedOrigins)) {
      res.status(403).json({ detail: 'Cross-site request rejected.' });
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      status: 'healthy',
      service: 'DebugMind API',
      auth_mode: 'server',
      storage_mode: store.mode,
    });
  });

  // ============================================================
  // AUTHENTICATION ROUTES
  // ============================================================
  app.post('/api/auth/register', async (req, res) => {
    try {
      const result = await authService.register({
        name: String(req.body?.name ?? ''),
        email: String(req.body?.email ?? ''),
        password: String(req.body?.password ?? ''),
        institution: typeof req.body?.institution === 'string' ? req.body.institution : '',
        role: typeof req.body?.role === 'string' ? req.body.role : 'Student',
      });
      if ('access_token' in result) {
        res.setHeader(
          'Set-Cookie',
          buildSessionCookieHeader(result.access_token, isRequestSecure(req)),
        );
      }
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const result = await authService.login({
        email: String(req.body?.email ?? ''),
        password: String(req.body?.password ?? ''),
      });
      if ('access_token' in result) {
        res.setHeader(
          'Set-Cookie',
          buildSessionCookieHeader(result.access_token, isRequestSecure(req)),
        );
      }
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/verify-email', async (req, res) => {
    try {
      const result = await authService.verifyEmail({
        email: String(req.body?.email ?? ''),
        code: String(req.body?.code ?? ''),
      });
      res.setHeader(
        'Set-Cookie',
        buildSessionCookieHeader(result.access_token, isRequestSecure(req)),
      );
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/resend-verification', async (req, res) => {
    try {
      const result = await authService.resendVerification({
        email: String(req.body?.email ?? ''),
      });
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/auth/session', async (req, res) => {
    try {
      const authHeader = extractAuthHeaderFromRequest(req);
      const user = await authService.authenticateBearer(authHeader);
      res.json({ authenticated: true, user: toPublicUser(user) });
    } catch {
      res.json({ authenticated: false, user: null });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: toPublicUser(req.currentUser!) });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const user = await authService.updateProfile(req.currentUser!.id, {
        name: typeof req.body?.name === 'string' ? req.body.name : undefined,
        institution: typeof req.body?.institution === 'string' ? req.body.institution : undefined,
        role: typeof req.body?.role === 'string' ? req.body.role : undefined,
      });
      res.json({ user });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    res.setHeader('Set-Cookie', buildClearSessionCookieHeader(isRequestSecure(req)));
    res.json({ ok: true });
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

      await store.addAnalysis({
        id,
        user_id: req.currentUser!.id,
        submitted_at,
        predicted_category: classification.predicted_category,
        category_name: classification.category_name,
        confidence: classification.confidence,
        issue_count: issues.length,
      });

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
  // PRACTICE QUESTIONS
  // ============================================================
  app.post('/api/questions/generate', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const difficulty = req.body?.difficulty;
      const category = req.body?.category ?? null;
      if (difficulty !== 'Easy' && difficulty !== 'Medium' && difficulty !== 'Hard') {
        throw createApiError(400, 'Difficulty must be Easy, Medium, or Hard.');
      }
      if (category !== null && !TAXONOMY_MAP.has(category)) {
        throw createApiError(400, 'Unknown category.');
      }

      const userId = req.currentUser!.id;
      const userAttempts = store.state.attempts.filter((a) => a.user_id === userId);
      const excludeQuestionId =
        typeof req.body?.exclude_question_id === 'string' ? req.body.exclude_question_id : null;
      const issuedExclude = excludeQuestionId
        ? store.state.issuedQuestions.find(
            (q) => q.question_id === excludeQuestionId && q.user_id === userId,
          )?.item.id
        : undefined;
      const lastItemId =
        issuedExclude ??
        (excludeQuestionId ? resolveQuestionBankItem(excludeQuestionId)?.id ?? null : null);

      const recentItemIds = userAttempts
        .slice(-150)
        .map((a) => (a.question_id.includes('__') ? a.question_id.split('__')[0] : a.question_id));
      const categoryStats = computeCategoryStats(userAttempts).map((c) => ({
        category: c.category,
        attempted: c.attempted,
        solved: c.solved,
      }));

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
      await store.addIssuedQuestion({
        question_id,
        user_id: userId,
        item: selected,
        issued_at: new Date().toISOString(),
      });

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

  app.post('/api/questions/validate', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.currentUser!.id;
      const questionId = String(req.body?.question_id ?? '');
      const answer = String(req.body?.answer ?? '');

      const issued = store.state.issuedQuestions.find(
        (q) => q.question_id === questionId && q.user_id === userId,
      );
      const item = issued?.item ?? resolveQuestionBankItem(questionId);
      if (!item) {
        throw createApiError(404, 'Question not found or no longer available.');
      }

      const correct = evaluatePracticeAnswer(item, answer);
      await store.addAttempt({
        id: crypto.randomUUID().replace(/-/g, ''),
        user_id: userId,
        question_id: questionId,
        target_category: item.target_category,
        difficulty: item.difficulty,
        correct,
        submitted_at: new Date().toISOString(),
      });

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
    const userId = req.currentUser!.id;
    const questionId = String(req.body?.question_id ?? '');
    const issued = store.state.issuedQuestions.find(
      (q) => q.question_id === questionId && q.user_id === userId,
    );
    const item = issued?.item ?? resolveQuestionBankItem(questionId);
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
  // PROGRESS & ANALYTICS
  // ============================================================
  function getUserRecords(userId: number) {
    return {
      analyses: store.state.analyses.filter((a) => a.user_id === userId),
      attempts: store.state.attempts.filter((p) => p.user_id === userId),
      pilots: store.state.pilots.filter((pi) => pi.user_id === userId),
    };
  }

  app.get('/api/progress/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeOverview(analyses, attempts));
  });

  app.get('/api/progress/categories', requireAuth, (req: AuthenticatedRequest, res) => {
    const { attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeCategoryStats(attempts));
  });

  app.get('/api/progress/timeline', requireAuth, (req: AuthenticatedRequest, res) => {
    const rawDays = Number(req.query.days ?? 14);
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeActivityTimeline(analyses, attempts, rawDays));
  });

  app.get('/api/progress/recent', requireAuth, (req: AuthenticatedRequest, res) => {
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeRecentActivity(analyses, attempts));
  });

  app.get('/api/progress/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const { attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeHistory(attempts));
  });

  app.get('/api/progress/recommendation', requireAuth, (req: AuthenticatedRequest, res) => {
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeRecommendation(analyses, attempts));
  });

  app.get('/api/progress/distribution', requireAuth, (req: AuthenticatedRequest, res) => {
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeDistribution(analyses, attempts));
  });

  app.get('/api/progress/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const { analyses, attempts } = getUserRecords(req.currentUser!.id);
    res.json(computeMisconceptionProfile(analyses, attempts));
  });

  app.get('/api/progress/pilot', requireAuth, (req: AuthenticatedRequest, res) => {
    const studyName =
      typeof req.query.study_name === 'string' && req.query.study_name.trim()
        ? req.query.study_name.trim()
        : undefined;
    const { pilots } = getUserRecords(req.currentUser!.id);
    res.json(computePilotResults(pilots, studyName));
  });

  app.post('/api/progress/pilot', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const study_name = String(req.body?.study_name ?? '').trim().slice(0, 100);
      const category = String(req.body?.category ?? '').trim();
      const phase = req.body?.phase === 'after' ? 'after' : req.body?.phase === 'before' ? 'before' : null;
      const total_questions = Number(req.body?.total_questions);
      const errors = Number(req.body?.errors);

      if (!study_name) {
        throw createApiError(400, 'Study name is required.');
      }
      if (!TAXONOMY_MAP.has(category)) {
        throw createApiError(400, 'Unknown misconception category.');
      }
      if (!phase) {
        throw createApiError(400, 'Phase must be before or after.');
      }
      if (!Number.isInteger(total_questions) || total_questions <= 0 || total_questions > 10_000) {
        throw createApiError(400, 'Total questions must be a positive integer.');
      }
      if (!Number.isInteger(errors) || errors < 0 || errors > total_questions) {
        throw createApiError(400, 'Errors must be an integer between 0 and total questions.');
      }

      await store.upsertPilot({
        user_id: req.currentUser!.id,
        study_name,
        category,
        phase,
        total_questions,
        errors,
        recorded_at: new Date().toISOString(),
      });

      res.json({ saved: true });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/progress/sync', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.currentUser!.id;
      const existingAnalyses = new Set(
        store.state.analyses.filter((a) => a.user_id === userId).map((a) => a.id),
      );
      const existingAttempts = new Set(
        store.state.attempts.filter((a) => a.user_id === userId).map((a) => a.id),
      );
      const existingPilots = new Set(
        store.state.pilots
          .filter((p) => p.user_id === userId)
          .map((p) => `${p.study_name}::${p.category}::${p.phase}`),
      );

      let synced_analyses = 0;
      let synced_attempts = 0;
      let synced_pilots = 0;

      const rawAnalyses = Array.isArray(req.body?.analyses) ? req.body.analyses.slice(0, 500) : [];
      for (const raw of rawAnalyses) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const id = typeof r.id === 'string' ? r.id.trim().slice(0, 64) : '';
        if (!id || existingAnalyses.has(id)) continue;
        const submitted_at =
          typeof r.submitted_at === 'string' && r.submitted_at.trim()
            ? r.submitted_at.trim().slice(0, 40)
            : new Date().toISOString();
        const predicted_category =
          typeof r.predicted_category === 'string' && TAXONOMY_MAP.has(r.predicted_category)
            ? r.predicted_category
            : null;
        const category_name =
          typeof r.category_name === 'string' && r.category_name.trim()
            ? r.category_name.trim().slice(0, 120)
            : 'Uncategorized';
        const confidence =
          typeof r.confidence === 'string' && r.confidence.trim()
            ? r.confidence.trim().slice(0, 32)
            : 'medium';
        const issue_count = Math.max(0, Math.min(1000, Math.floor(Number(r.issue_count) || 0)));

        await store.addAnalysis({
          id,
          user_id: userId,
          submitted_at,
          predicted_category,
          category_name,
          confidence,
          issue_count,
        });
        existingAnalyses.add(id);
        synced_analyses += 1;
      }

      const rawAttempts = Array.isArray(req.body?.attempts) ? req.body.attempts.slice(0, 500) : [];
      for (const raw of rawAttempts) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const id = typeof r.id === 'string' ? r.id.trim().slice(0, 64) : '';
        const question_id =
          typeof r.question_id === 'string' ? r.question_id.trim().slice(0, 120) : '';
        const target_category =
          typeof r.target_category === 'string' ? r.target_category.trim() : '';
        const difficulty =
          r.difficulty === 'Easy' || r.difficulty === 'Medium' || r.difficulty === 'Hard'
            ? r.difficulty
            : 'Medium';
        if (!id || !question_id || !TAXONOMY_MAP.has(target_category) || existingAttempts.has(id)) {
          continue;
        }
        const submitted_at =
          typeof r.submitted_at === 'string' && r.submitted_at.trim()
            ? r.submitted_at.trim().slice(0, 40)
            : new Date().toISOString();

        await store.addAttempt({
          id,
          user_id: userId,
          question_id,
          target_category,
          difficulty,
          correct: Boolean(r.correct),
          submitted_at,
        });
        existingAttempts.add(id);
        synced_attempts += 1;
      }

      const rawPilots = Array.isArray(req.body?.pilots) ? req.body.pilots.slice(0, 200) : [];
      for (const raw of rawPilots) {
        if (!raw || typeof raw !== 'object') continue;
        const r = raw as Record<string, unknown>;
        const study_name =
          typeof r.study_name === 'string' ? r.study_name.trim().slice(0, 100) : '';
        const category = typeof r.category === 'string' ? r.category.trim() : '';
        const phase = r.phase === 'after' ? 'after' : r.phase === 'before' ? 'before' : null;
        const total_questions = Number(r.total_questions);
        const errors = Number(r.errors);
        if (
          !study_name ||
          !TAXONOMY_MAP.has(category) ||
          !phase ||
          !Number.isInteger(total_questions) ||
          total_questions <= 0 ||
          total_questions > 10_000 ||
          !Number.isInteger(errors) ||
          errors < 0 ||
          errors > total_questions
        ) {
          continue;
        }
        const key = `${study_name}::${category}::${phase}`;
        if (existingPilots.has(key)) continue;

        await store.upsertPilot({
          user_id: userId,
          study_name,
          category,
          phase,
          total_questions,
          errors,
          recorded_at:
            typeof r.recorded_at === 'string' && r.recorded_at.trim()
              ? r.recorded_at.trim().slice(0, 40)
              : new Date().toISOString(),
        });
        existingPilots.add(key);
        synced_pilots += 1;
      }

      res.json({ synced_analyses, synced_attempts, synced_pilots });
    } catch (err) {
      handleApiError(res, err);
    }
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

    const user = req.currentUser!;
    const { analyses, attempts } = getUserRecords(user.id);
    const context = computeCodingoContext(
      {
        name: user.name,
        institution: user.institution,
        role: user.role,
      },
      analyses,
      attempts,
    );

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
  app.use((req, res, next) => {
    const cleanPath = decodeURIComponent(req.path || '').toLowerCase();
    if (
      cleanPath.includes('.debugmind-data') ||
      cleanPath.includes('.debugmind-state') ||
      cleanPath.includes('.debugmind-secret') ||
      cleanPath === '/.env' ||
      cleanPath.startsWith('/.env.')
    ) {
      res.status(404).end();
      return;
    }
    next();
  });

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
