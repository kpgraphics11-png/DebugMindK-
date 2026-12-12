import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  createAuthError,
  createAuthService,
  createEnvEmailSender,
  normalizeEmail,
  toPublicUser,
  type AuthError,
  type AuthStore,
  type OtpRecord,
  type StoredUser,
} from './server/authOtp.ts';
import {
  analyzeCppSourceWithAI,
  evaluatePracticeAnswer,
  QUESTION_BANK,
  TAXONOMY,
  TAXONOMY_MAP,
  type QuestionBankItem,
} from './server/debugmindData.ts';
import { generateCodingoReply, type CodingoContextData } from './server/codingoEngine.ts';

dotenv.config();

interface AnalysisRecord {
  id: string;
  user_id: number;
  submitted_at: string;
  predicted_category: string | null;
  category_name: string;
  confidence: string;
  issue_count: number;
}

interface PracticeAttemptRecord {
  id: string;
  user_id: number;
  question_id: string;
  target_category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  correct: boolean;
  submitted_at: string;
}

interface IssuedQuestionRecord {
  question_id: string;
  user_id: number;
  item: QuestionBankItem;
  issued_at: string;
}

interface PilotRecord {
  user_id: number;
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
  recorded_at: string;
}

interface PersistedState {
  nextUserId: number;
  users: StoredUser[];
  otps: OtpRecord[];
  analyses: AnalysisRecord[];
  attempts: PracticeAttemptRecord[];
  issuedQuestions: IssuedQuestionRecord[];
  pilots: PilotRecord[];
}

function resolveRuntimeDir(): string {
  const candidates = [
    process.env.DEBUGMIND_DATA_DIR
      ? path.resolve(process.env.DEBUGMIND_DATA_DIR)
      : path.join(os.homedir(), '.debugmind'),
    path.join(os.tmpdir(), 'debugmind-data'),
  ];
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      return dir;
    } catch {
      // Try next directory candidate
    }
  }
  return path.join(os.tmpdir(), 'debugmind-data');
}

const RUNTIME_DATA_DIR = resolveRuntimeDir();
const DATA_FILE = path.join(RUNTIME_DATA_DIR, 'state.json');
const SECRET_FILE = path.join(RUNTIME_DATA_DIR, 'secret');

function migrateLegacyWorkspaceFile(legacyName: string, targetPath: string) {
  const legacyPath = path.resolve(process.cwd(), legacyName);
  try {
    if (!fs.existsSync(legacyPath)) return;
    if (!fs.existsSync(targetPath)) {
      fs.copyFileSync(legacyPath, targetPath);
      fs.chmodSync(targetPath, 0o600);
    }
    fs.unlinkSync(legacyPath);
  } catch {
    // Ignore migration errors in restricted filesystems
  }
}

migrateLegacyWorkspaceFile('.debugmind-secret', SECRET_FILE);
migrateLegacyWorkspaceFile('.debugmind-state.json', DATA_FILE);

function loadSecret(): Buffer {
  if (process.env.DEBUGMIND_SECRET_KEY) {
    return Buffer.from(process.env.DEBUGMIND_SECRET_KEY, 'utf8');
  }
  if (fs.existsSync(SECRET_FILE)) {
    const hex = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (hex.length >= 64) return Buffer.from(hex, 'hex');
  }
  const secret = crypto.randomBytes(32);
  fs.writeFileSync(SECRET_FILE, secret.toString('hex'), { mode: 0o600 });
  return secret;
}

function loadState(): PersistedState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<PersistedState>;
      return {
        nextUserId: typeof raw.nextUserId === 'number' ? raw.nextUserId : 1,
        users: Array.isArray(raw.users) ? raw.users : [],
        otps: Array.isArray(raw.otps) ? raw.otps : [],
        analyses: Array.isArray(raw.analyses) ? raw.analyses : [],
        attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
        issuedQuestions: Array.isArray(raw.issuedQuestions) ? raw.issuedQuestions : [],
        pilots: Array.isArray(raw.pilots) ? raw.pilots : [],
      };
    }
  } catch {
    // Fall back to fresh state if file is unreadable
  }
  return {
    nextUserId: 1,
    users: [],
    otps: [],
    analyses: [],
    attempts: [],
    issuedQuestions: [],
    pilots: [],
  };
}

const state: PersistedState = loadState();

function persistState() {
  try {
    fs.mkdirSync(RUNTIME_DATA_DIR, { recursive: true, mode: 0o700 });
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), { mode: 0o600 });
  } catch {
    // Ignore persistence write error in read-only sandboxes
  }
}

const authStore: AuthStore = {
  getUserByEmail(email) {
    const clean = normalizeEmail(email);
    return state.users.find((u) => normalizeEmail(u.email) === clean);
  },
  getUserById(id) {
    return state.users.find((u) => u.id === id);
  },
  createUser(input) {
    const user: StoredUser = { ...input, email: normalizeEmail(input.email), id: state.nextUserId++ };
    state.users.push(user);
    persistState();
    return user;
  },
  updateUser(id, patch) {
    const existing = state.users.find((u) => u.id === id);
    if (!existing) return undefined;
    Object.assign(existing, patch);
    persistState();
    return existing;
  },
  deleteUser(id) {
    const idx = state.users.findIndex((u) => u.id === id);
    if (idx >= 0) {
      state.users.splice(idx, 1);
      persistState();
    }
  },
  markEmailVerified(email) {
    const clean = normalizeEmail(email);
    const user = state.users.find((u) => normalizeEmail(u.email) === clean);
    if (!user) return undefined;
    user.email_verified = true;
    persistState();
    return user;
  },
  getOtp(email) {
    const clean = normalizeEmail(email);
    return state.otps.find((o) => normalizeEmail(o.email) === clean);
  },
  saveOtp(record) {
    const clean = normalizeEmail(record.email);
    const normalized = { ...record, email: clean };
    const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
    if (idx >= 0) state.otps[idx] = normalized;
    else state.otps.push(normalized);
    persistState();
  },
  incrementOtpAttempts(email) {
    const clean = normalizeEmail(email);
    const rec = state.otps.find((o) => normalizeEmail(o.email) === clean);
    if (rec) {
      rec.attempts += 1;
      persistState();
    }
  },
  deleteOtp(email) {
    const clean = normalizeEmail(email);
    const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
    if (idx >= 0) {
      state.otps.splice(idx, 1);
      persistState();
    }
  },
};

const authService = createAuthService({
  store: authStore,
  secret: loadSecret(),
  sendEmail: createEnvEmailSender(process.env),
});

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    req.authUser = authService.authenticateBearer(req.headers.authorization);
    next();
  } catch (err) {
    const authErr = err as AuthError;
    res.status(authErr.status || 401).json({ detail: authErr.message || 'Authentication required.' });
  }
}

function handleApiError(res: Response, err: unknown) {
  const maybeStatus = (err as AuthError)?.status;
  const status = typeof maybeStatus === 'number' ? maybeStatus : 500;
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  res.status(status).json({ detail: message });
}

function getCategoryName(categoryId: string | null): string {
  if (!categoryId) return 'Uncategorized';
  return TAXONOMY_MAP.get(categoryId)?.name ?? categoryId;
}

function computeStreakDays(userId: number): number {
  const dates = new Set<string>();
  for (const a of state.analyses) {
    if (a.user_id === userId && a.submitted_at) dates.add(a.submitted_at.slice(0, 10));
  }
  for (const p of state.attempts) {
    if (p.user_id === userId && p.submitted_at) dates.add(p.submitted_at.slice(0, 10));
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const cursor = new Date(today);
  if (!dates.has(cursor.toISOString().slice(0, 10))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  let streak = 0;
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'healthy', service: 'DebugMind API' });
  });

  // ============================================================
  // AUTHENTICATION WITH EMAIL OTP (REGISTER + LOGIN)
  // ============================================================
  app.post('/api/auth/register', async (req, res) => {
    try {
      const result = await authService.register(req.body ?? {});
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const result = await authService.login(req.body ?? {});
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/verify-email', async (req, res) => {
    try {
      const result = await authService.verifyEmail(req.body ?? {});
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/auth/resend-verification', async (req, res) => {
    try {
      const result = await authService.resendVerification(req.body ?? {});
      res.json(result);
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json(toPublicUser(req.authUser!));
  });

  const handleUpdateMe = (req: AuthenticatedRequest, res: Response) => {
    try {
      const updated = authService.updateProfile(req.authUser!.id, req.body ?? {});
      res.json(updated);
    } catch (err) {
      handleApiError(res, err);
    }
  };
  app.patch('/api/auth/me', requireAuth, handleUpdateMe);
  app.put('/api/auth/me', requireAuth, handleUpdateMe);

  // ============================================================
  // CODE ANALYZER
  // ============================================================
  app.post('/api/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const code = typeof req.body?.code === 'string' ? req.body.code : '';
      if (!code.trim() || code.length > 20_000) {
        throw createAuthError(400, 'Submitted C++ code must be between 1 and 20,000 characters.');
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

      state.analyses.push({
        id,
        user_id: req.authUser!.id,
        submitted_at,
        predicted_category: classification.predicted_category,
        category_name: classification.category_name,
        confidence: classification.confidence,
        issue_count: issues.length,
      });
      persistState();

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
  app.post('/api/questions/generate', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const difficulty = req.body?.difficulty;
      const category = req.body?.category ?? null;
      if (difficulty !== 'Easy' && difficulty !== 'Medium' && difficulty !== 'Hard') {
        throw createAuthError(400, 'Difficulty must be Easy, Medium, or Hard.');
      }
      if (category !== null && !TAXONOMY_MAP.has(category)) {
        throw createAuthError(400, 'Unknown category.');
      }
      const candidates = QUESTION_BANK.filter(
        (item) => item.difficulty === difficulty && (category === null || item.target_category === category),
      );
      if (candidates.length === 0) {
        throw createAuthError(404, 'No questions available.');
      }

      const excludeQuestionId =
        typeof req.body?.exclude_question_id === 'string' ? req.body.exclude_question_id : null;
      const excludedItemId = excludeQuestionId
        ? state.issuedQuestions.find(
            (q) => q.question_id === excludeQuestionId && q.user_id === req.authUser!.id,
          )?.item.id
        : [...state.issuedQuestions]
            .reverse()
            .find((q) => q.user_id === req.authUser!.id)?.item.id;

      const freshCandidates =
        candidates.length > 1 && excludedItemId
          ? candidates.filter((item) => item.id !== excludedItemId)
          : candidates;
      const pool = freshCandidates.length > 0 ? freshCandidates : candidates;
      const selected = pool[crypto.randomInt(0, pool.length)];
      const question_id = `q_${crypto.randomUUID().replace(/-/g, '')}`;

      state.issuedQuestions.push({
        question_id,
        user_id: req.authUser!.id,
        item: selected,
        issued_at: new Date().toISOString(),
      });
      if (state.issuedQuestions.length > 500) {
        state.issuedQuestions.splice(0, state.issuedQuestions.length - 500);
      }
      persistState();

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
      const issued = state.issuedQuestions.find(
        (q) => q.question_id === questionId && q.user_id === req.authUser!.id,
      );
      if (!issued) {
        throw createAuthError(404, 'Question not found or no longer available.');
      }
      const correct = evaluatePracticeAnswer(issued.item, answer);

      state.attempts.push({
        id: crypto.randomUUID().replace(/-/g, ''),
        user_id: req.authUser!.id,
        question_id: questionId,
        target_category: issued.item.target_category,
        difficulty: issued.item.difficulty,
        correct,
        submitted_at: new Date().toISOString(),
      });
      persistState();

      res.json({
        correct,
        explanation: issued.item.explanation,
        expected_answer: issued.item.expected_answer,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.post('/api/questions/validate-generation', requireAuth, (req: AuthenticatedRequest, res) => {
    const questionId = String(req.body?.question_id ?? '');
    const issued = state.issuedQuestions.find(
      (q) => q.question_id === questionId && q.user_id === req.authUser!.id,
    );
    if (!issued) {
      res.json({
        question_id: questionId,
        valid: false,
        target_category: String(req.body?.target_category ?? ''),
        compilation_status: 'not_run',
        diagnostic_match: false,
        validation_errors: ['Question was not issued by the backend.'],
      });
      return;
    }
    res.json({
      question_id: questionId,
      valid: true,
      target_category: issued.item.target_category,
      compilation_status: 'not_run',
      diagnostic_match: true,
      validation_errors: [],
    });
  });

  // ============================================================
  // PROGRESS & ANALYTICS
  // ============================================================
  app.get('/api/progress/overview', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const total_submissions = state.analyses.filter((a) => a.user_id === userId).length;
    const userAttempts = state.attempts.filter((a) => a.user_id === userId);
    const questions_attempted = userAttempts.length;
    const questions_solved = userAttempts.filter((a) => a.correct).length;
    const overall_progress = questions_attempted
      ? Math.round((questions_solved / questions_attempted) * 1000) / 10
      : 0;
    res.json({
      total_submissions,
      questions_attempted,
      questions_solved,
      overall_progress,
      current_streak_days: computeStreakDays(userId),
      total_xp: total_submissions * 15 + questions_solved * 25,
    });
  });

  app.get('/api/progress/categories', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const userAttempts = state.attempts.filter((a) => a.user_id === userId);
    const result = TAXONOMY.map((cat) => {
      const catAttempts = userAttempts.filter((a) => a.target_category === cat.id);
      const attempted = catAttempts.length;
      const solved = catAttempts.filter((a) => a.correct).length;
      return {
        category: cat.id,
        attempted,
        solved,
        accuracy: attempted ? Math.round((solved / attempted) * 1000) / 10 : 0,
      };
    });
    res.json(result);
  });

  app.get('/api/progress/activity', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const days = Math.min(365, Math.max(1, Number(req.query.days) || 14));
    const end = new Date();
    end.setUTCHours(0, 0, 0, 0);
    const points = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(end);
      d.setUTCDate(end.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const submissions = state.analyses.filter(
        (a) => a.user_id === userId && a.submitted_at.startsWith(iso),
      ).length;
      const dayAttempts = state.attempts.filter(
        (a) => a.user_id === userId && a.submitted_at.startsWith(iso),
      );
      points.push({
        date: iso,
        submissions,
        questions: dayAttempts.length,
        solved: dayAttempts.filter((a) => a.correct).length,
      });
    }
    res.json(points);
  });

  app.get('/api/progress/recent', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const events = [
      ...state.analyses
        .filter((a) => a.user_id === userId)
        .map((a) => ({
          id: a.id,
          kind: 'analysis' as const,
          title: 'Code analysis completed',
          detail: `${getCategoryName(a.predicted_category)}; ${a.issue_count} issue(s) found.`,
          category: a.predicted_category,
          time: a.submitted_at,
        })),
      ...state.attempts
        .filter((p) => p.user_id === userId)
        .map((p) => ({
          id: p.id,
          kind: 'practice' as const,
          title: `Practice answer ${p.correct ? 'correct' : 'incorrect'}`,
          detail: `${getCategoryName(p.target_category)} - ${p.difficulty}`,
          category: p.target_category,
          time: p.submitted_at,
        })),
    ]
      .sort((a, b) => (b.time || '').localeCompare(a.time || ''))
      .slice(0, 20);
    res.json(events);
  });

  app.get('/api/progress/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const items = state.attempts
      .filter((p) => p.user_id === userId)
      .map((p) => ({
        id: p.id,
        kind: 'practice',
        date: p.submitted_at.slice(0, 10),
        category: p.target_category,
        difficulty: p.difficulty,
        outcome: p.correct ? 'solved' : 'failed',
        score: p.correct ? 100 : 0,
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 200);
    res.json(items);
  });

  app.get('/api/progress/recommendation', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const userAnalyses = state.analyses.filter((a) => a.user_id === userId);
    const userAttempts = state.attempts.filter((a) => a.user_id === userId);

    const candidates = TAXONOMY.map((cat) => {
      const analysisCount = userAnalyses.filter((a) => a.predicted_category === cat.id).length;
      const catAttempts = userAttempts.filter((a) => a.target_category === cat.id);
      const attempted = catAttempts.length;
      const solved = catAttempts.filter((a) => a.correct).length;
      if (analysisCount === 0 && attempted === 0) return null;
      const accuracy = attempted ? solved / attempted : null;
      const priority = analysisCount + (attempted - solved) * 1.5;
      return { category: cat.id, analysisCount, attempted, solved, accuracy, priority };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    if (candidates.length === 0) {
      res.json({
        category: 'M1',
        title: 'Start with Null Pointer Misuse',
        reason:
          'No misconception or practice history is available yet. Start with an Easy question to establish a baseline.',
        accuracy: null,
        suggested_difficulty: 'Easy',
        analysis_count: 0,
        practice_attempted: 0,
      });
      return;
    }

    candidates.sort((a, b) => b.priority - a.priority);
    const selected = candidates[0];
    const accuracyPct = selected.accuracy !== null ? Math.round(selected.accuracy * 1000) / 10 : null;
    const suggested_difficulty =
      accuracyPct === null || accuracyPct < 40 ? 'Easy' : accuracyPct < 75 ? 'Medium' : 'Hard';

    const reasons: string[] = [];
    if (selected.analysisCount) {
      reasons.push(`detected in ${selected.analysisCount} code analysis submission(s)`);
    }
    if (selected.attempted) {
      reasons.push(`practice accuracy is ${accuracyPct}% across ${selected.attempted} answer(s)`);
    }

    res.json({
      category: selected.category,
      title: `Practice ${getCategoryName(selected.category)}`,
      reason: `Recommended because it was ${reasons.join(' and ')}.`,
      accuracy: accuracyPct,
      suggested_difficulty,
      analysis_count: selected.analysisCount,
      practice_attempted: selected.attempted,
    });
  });

  app.get('/api/progress/distribution', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const counts = new Map<string, number>();
    for (const a of state.analyses) {
      if (a.user_id === userId && a.predicted_category) {
        counts.set(a.predicted_category, (counts.get(a.predicted_category) ?? 0) + 1);
      }
    }
    for (const p of state.attempts) {
      if (p.user_id === userId) {
        counts.set(p.target_category, (counts.get(p.target_category) ?? 0) + 1);
      }
    }
    const items = TAXONOMY.map((cat) => ({
      category: cat.id,
      count: counts.get(cat.id) ?? 0,
    }));
    res.json(items);
  });

  app.get('/api/progress/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const userAnalyses = state.analyses.filter((a) => a.user_id === userId);
    const userAttempts = state.attempts.filter((a) => a.user_id === userId);

    const categories = TAXONOMY.map((cat) => {
      const catAnalyses = userAnalyses.filter((a) => a.predicted_category === cat.id);
      const catAttempts = userAttempts.filter((a) => a.target_category === cat.id);
      const solved = catAttempts.filter((a) => a.correct).length;
      const confidence_levels = [...new Set(catAnalyses.map((a) => a.confidence))].sort();
      return {
        category: cat.id,
        name: cat.name,
        analysis_count: catAnalyses.length,
        confidence_levels,
        first_seen: catAnalyses[0]?.submitted_at ?? null,
        last_seen: catAnalyses[catAnalyses.length - 1]?.submitted_at ?? null,
        practice_attempted: catAttempts.length,
        practice_correct: solved,
        practice_incorrect: catAttempts.length - solved,
        practice_accuracy: catAttempts.length
          ? Math.round((solved / catAttempts.length) * 1000) / 10
          : null,
      };
    });

    res.json({
      total_categories_tracked: categories.filter(
        (c) => c.analysis_count > 0 || c.practice_attempted > 0,
      ).length,
      total_analyses: categories.reduce((sum, c) => sum + c.analysis_count, 0),
      categories,
    });
  });

  app.post('/api/progress/pilot', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const study_name = String(req.body?.study_name ?? '').trim();
      const category = String(req.body?.category ?? '');
      const phase = req.body?.phase;
      const total_questions = Number(req.body?.total_questions);
      const errors = Number(req.body?.errors);

      if (!study_name || study_name.length > 100) {
        throw createAuthError(400, 'Study name must contain 1-100 characters.');
      }
      if (!TAXONOMY_MAP.has(category)) {
        throw createAuthError(400, 'Unknown category.');
      }
      if (phase !== 'before' && phase !== 'after') {
        throw createAuthError(400, 'Phase must be before or after.');
      }
      if (!Number.isInteger(total_questions) || total_questions <= 0) {
        throw createAuthError(400, 'Total questions must be greater than zero.');
      }
      if (!Number.isInteger(errors) || errors < 0 || errors > total_questions) {
        throw createAuthError(400, 'Errors must be between zero and total questions.');
      }

      const record: PilotRecord = {
        user_id: req.authUser!.id,
        study_name,
        category,
        phase,
        total_questions,
        errors,
        recorded_at: new Date().toISOString(),
      };
      const existingIdx = state.pilots.findIndex(
        (p) =>
          p.user_id === record.user_id &&
          p.study_name === study_name &&
          p.category === category &&
          p.phase === phase,
      );
      if (existingIdx >= 0) state.pilots[existingIdx] = record;
      else state.pilots.push(record);
      persistState();

      res.json({
        saved: true,
        study_name,
        category,
        phase,
        total_questions,
        errors,
        error_rate: Math.round((errors / total_questions) * 1000) / 10,
      });
    } catch (err) {
      handleApiError(res, err);
    }
  });

  app.get('/api/progress/pilot', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const studyFilter = typeof req.query.study_name === 'string' ? req.query.study_name : null;
    const userPilots = state.pilots.filter(
      (p) => p.user_id === userId && (!studyFilter || p.study_name === studyFilter),
    );
    const grouped = new Map<string, { before?: PilotRecord; after?: PilotRecord; study_name: string; category: string }>();
    for (const p of userPilots) {
      const key = `${p.study_name}::${p.category}`;
      const entry = grouped.get(key) ?? { study_name: p.study_name, category: p.category };
      entry[p.phase] = p;
      grouped.set(key, entry);
    }
    const results = [...grouped.values()].map((entry) => {
      const beforeRate = entry.before
        ? Math.round((entry.before.errors / entry.before.total_questions) * 1000) / 10
        : null;
      const afterRate = entry.after
        ? Math.round((entry.after.errors / entry.after.total_questions) * 1000) / 10
        : null;
      return {
        study_name: entry.study_name,
        category: entry.category,
        category_name: getCategoryName(entry.category),
        before: entry.before ?? null,
        after: entry.after ?? null,
        before_error_rate: beforeRate,
        after_error_rate: afterRate,
        percentage_point_change:
          beforeRate !== null && afterRate !== null
            ? Math.round((afterRate - beforeRate) * 10) / 10
            : null,
        relative_error_reduction:
          beforeRate !== null && afterRate !== null && beforeRate > 0
            ? Math.round(((beforeRate - afterRate) / beforeRate) * 1000) / 10
            : null,
        status:
          entry.before && entry.after
            ? 'complete'
            : entry.before
              ? 'awaiting_after'
              : 'awaiting_before',
      };
    });
    res.json({ results });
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

    const user = req.authUser!;
    const userAnalyses = state.analyses.filter((a) => a.user_id === user.id);
    const userAttempts = state.attempts.filter((a) => a.user_id === user.id);
    const attempted = userAttempts.length;
    const solved = userAttempts.filter((a) => a.correct).length;

    const categoryCountMap = new Map<string, { category: string; name: string; occurrences: number }>();
    for (const a of userAnalyses) {
      if (!a.predicted_category) continue;
      const existing = categoryCountMap.get(a.predicted_category);
      if (existing) existing.occurrences += 1;
      else {
        categoryCountMap.set(a.predicted_category, {
          category: a.predicted_category,
          name: getCategoryName(a.predicted_category),
          occurrences: 1,
        });
      }
    }

    const categoryPerformance = TAXONOMY.map((cat) => {
      const catAttempts = userAttempts.filter((a) => a.target_category === cat.id);
      const catAttempted = catAttempts.length;
      const catSolved = catAttempts.filter((a) => a.correct).length;
      return {
        category: cat.id,
        name: cat.name,
        attempted: catAttempted,
        solved: catSolved,
        incorrect: catAttempted - catSolved,
        accuracy_percent: catAttempted ? Math.round((catSolved / catAttempted) * 1000) / 10 : null,
      };
    }).filter((c) => c.attempted > 0);

    const context: CodingoContextData = {
      profile: {
        name: user.name,
        institution: user.institution,
        role: user.role,
      },
      code_analyzer: {
        total_submissions: userAnalyses.length,
        category_counts: [...categoryCountMap.values()].sort((a, b) => b.occurrences - a.occurrences),
        recent_submissions: userAnalyses.slice(-10).reverse().map((a) => ({
          submitted_at: a.submitted_at,
          predicted_category: a.predicted_category,
          category_name: a.category_name,
          confidence: a.confidence,
          issue_count: a.issue_count,
        })),
      },
      practice: {
        total_attempted: attempted,
        total_solved: solved,
        total_incorrect: attempted - solved,
        accuracy_percent: attempted ? Math.round((solved / attempted) * 1000) / 10 : null,
        category_performance: categoryPerformance,
        recent_attempts: userAttempts.slice(-10).reverse().map((p) => ({
          submitted_at: p.submitted_at,
          target_category: p.target_category,
          difficulty: p.difficulty,
          correct: p.correct,
        })),
      },
    };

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
  const isProd = process.env.NODE_ENV === 'production';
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
    const distDir = path.resolve(process.cwd(), 'dist');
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
