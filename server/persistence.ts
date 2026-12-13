import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Pool, type PoolConfig } from 'pg';
import { normalizeEmail, type AuthStore, type OtpPurpose, type OtpRecord, type StoredUser } from './authOtp.ts';
import type { QuestionBankItem } from './debugmindData.ts';

export interface AnalysisRecord {
  id: string;
  user_id: number;
  submitted_at: string;
  predicted_category: string | null;
  category_name: string;
  confidence: string;
  issue_count: number;
}

export interface PracticeAttemptRecord {
  id: string;
  user_id: number;
  question_id: string;
  target_category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  correct: boolean;
  submitted_at: string;
}

export interface IssuedQuestionRecord {
  question_id: string;
  user_id: number;
  item: QuestionBankItem;
  issued_at: string;
}

export interface PilotRecord {
  user_id: number;
  study_name: string;
  category: string;
  phase: 'before' | 'after';
  total_questions: number;
  errors: number;
  recorded_at: string;
}

export interface PersistedState {
  nextUserId: number;
  users: StoredUser[];
  otps: OtpRecord[];
  analyses: AnalysisRecord[];
  attempts: PracticeAttemptRecord[];
  issuedQuestions: IssuedQuestionRecord[];
  pilots: PilotRecord[];
}

export type StorageMode = 'postgres' | 'file';

export interface PersistentAppStore {
  mode: StorageMode;
  dataFile: string;
  secret: Buffer;
  state: PersistedState;
  authStore: AuthStore;
  addAnalysis(record: AnalysisRecord): Promise<void>;
  addAttempt(record: PracticeAttemptRecord): Promise<void>;
  addIssuedQuestion(record: IssuedQuestionRecord): Promise<void>;
  upsertPilot(record: PilotRecord): Promise<void>;
  close(): Promise<void>;
}

function stripQuotes(value: string | undefined): string {
  const trimmed = (value ?? '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function resolveDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  return stripQuotes(
    env.DATABASE_URL ||
      env.DEBUGMIND_DATABASE_URL ||
      env.POSTGRES_URL ||
      env.POSTGRESQL_URL,
  );
}

export function buildPoolConfig(connectionString: string): PoolConfig {
  let useSsl = true;
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
    const host = parsed.hostname.toLowerCase();
    if (
      sslMode === 'disable' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1'
    ) {
      useSsl = false;
    }
  } catch {
    if (/sslmode=disable|localhost|127\.0\.0\.1/i.test(connectionString)) {
      useSsl = false;
    }
  }

  return {
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
  };
}

export function resolveRuntimeDir(
  env: NodeJS.ProcessEnv = process.env,
  workspaceRoot: string = process.cwd(),
): string {
  const candidates: string[] = [];
  if (env.DEBUGMIND_DATA_DIR) {
    candidates.push(path.resolve(env.DEBUGMIND_DATA_DIR));
  }
  for (const mountBase of ['/var/data', '/data']) {
    try {
      if (fs.existsSync(mountBase) && fs.statSync(mountBase).isDirectory()) {
        candidates.push(path.join(mountBase, 'debugmind'));
      }
    } catch {
      // Ignore unavailable mount points
    }
  }
  candidates.push(path.join(workspaceRoot, '.debugmind-data'));
  candidates.push(path.join(os.homedir(), '.debugmind'));
  candidates.push(path.join(os.tmpdir(), 'debugmind-data'));

  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // Try next writable candidate
    }
  }
  return path.join(os.tmpdir(), 'debugmind-data');
}

function migrateLegacyWorkspaceFile(workspaceRoot: string, legacyName: string, targetPath: string) {
  const legacyPath = path.resolve(workspaceRoot, legacyName);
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

export function emptyState(): PersistedState {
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

export function loadStateFromFile(dataFile: string): PersistedState {
  try {
    if (fs.existsSync(dataFile)) {
      const raw = JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Partial<PersistedState>;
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
    // Fall back to empty state if unreadable
  }
  return emptyState();
}

export function writeFileAtomic(targetPath: string, content: string): void {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, content, { mode: 0o600 });
  fs.renameSync(tmpPath, targetPath);
}

function loadLocalSecret(secretFile: string, env: NodeJS.ProcessEnv): Buffer {
  if (env.DEBUGMIND_SECRET_KEY) {
    return Buffer.from(env.DEBUGMIND_SECRET_KEY, 'utf8');
  }
  try {
    if (fs.existsSync(secretFile)) {
      const hex = fs.readFileSync(secretFile, 'utf8').trim();
      if (hex.length >= 64) return Buffer.from(hex, 'hex');
    }
  } catch {
    // Generate fresh secret below
  }
  const secret = crypto.randomBytes(32);
  try {
    writeFileAtomic(secretFile, secret.toString('hex'));
  } catch {
    // Keep in memory in read-only filesystem
  }
  return secret;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS dm_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dm_users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    institution TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'Student',
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dm_otps (
    email TEXT PRIMARY KEY,
    otp_hash TEXT NOT NULL,
    purpose TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    last_sent_at BIGINT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS dm_analyses (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES dm_users(id) ON DELETE CASCADE,
    submitted_at TEXT NOT NULL,
    predicted_category TEXT,
    category_name TEXT NOT NULL,
    confidence TEXT NOT NULL,
    issue_count INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dm_attempts (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES dm_users(id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    target_category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    correct BOOLEAN NOT NULL,
    submitted_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dm_issued_questions (
    question_id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES dm_users(id) ON DELETE CASCADE,
    item_json JSONB NOT NULL,
    issued_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS dm_pilots (
    user_id INTEGER NOT NULL REFERENCES dm_users(id) ON DELETE CASCADE,
    study_name TEXT NOT NULL,
    category TEXT NOT NULL,
    phase TEXT NOT NULL,
    total_questions INTEGER NOT NULL,
    errors INTEGER NOT NULL,
    recorded_at TEXT NOT NULL,
    PRIMARY KEY (user_id, study_name, category, phase)
  )`,
];

function mapUserRow(row: Record<string, unknown>): StoredUser {
  return {
    id: Number(row.id),
    name: String(row.name ?? ''),
    email: normalizeEmail(String(row.email ?? '')),
    institution: String(row.institution ?? ''),
    role: String(row.role ?? 'Student'),
    password_salt: String(row.password_salt ?? ''),
    password_hash: String(row.password_hash ?? ''),
    email_verified: Boolean(row.email_verified),
    created_at: String(row.created_at ?? ''),
  };
}

function mapOtpRow(row: Record<string, unknown>): OtpRecord {
  return {
    email: normalizeEmail(String(row.email ?? '')),
    otp_hash: String(row.otp_hash ?? ''),
    purpose: (row.purpose === 'login' ? 'login' : 'register') as OtpPurpose,
    expires_at: Number(row.expires_at ?? 0),
    last_sent_at: Number(row.last_sent_at ?? 0),
    attempts: Number(row.attempts ?? 0),
  };
}

async function connectPoolWithRetry(pool: Pool): Promise<void> {
  const maxAttempts = 3;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }
  throw lastError;
}

export async function createPersistentAppStore(options?: {
  env?: NodeJS.ProcessEnv;
  workspaceRoot?: string;
}): Promise<PersistentAppStore> {
  const env = options?.env ?? process.env;
  const workspaceRoot = options?.workspaceRoot ?? process.cwd();
  const runtimeDir = resolveRuntimeDir(env, workspaceRoot);
  const dataFile = path.join(runtimeDir, 'state.json');
  const secretFile = path.join(runtimeDir, 'secret');

  migrateLegacyWorkspaceFile(workspaceRoot, '.debugmind-secret', secretFile);
  migrateLegacyWorkspaceFile(workspaceRoot, '.debugmind-state.json', dataFile);
  migrateLegacyWorkspaceFile(path.join(os.homedir(), '.debugmind'), 'secret', secretFile);
  migrateLegacyWorkspaceFile(path.join(os.homedir(), '.debugmind'), 'state.json', dataFile);

  const localState = loadStateFromFile(dataFile);
  const dbUrl = resolveDatabaseUrl(env);

  if (dbUrl) {
    const pool = new Pool(buildPoolConfig(dbUrl));
    await connectPoolWithRetry(pool);
    for (const stmt of SCHEMA_STATEMENTS) {
      await pool.query(stmt);
    }

    // Load or persist HMAC signing secret in database so tokens survive container restarts
    let secret: Buffer;
    if (env.DEBUGMIND_SECRET_KEY) {
      secret = Buffer.from(env.DEBUGMIND_SECRET_KEY, 'utf8');
    } else {
      const secretRes = await pool.query<{ value: string }>(
        'SELECT value FROM dm_meta WHERE key = $1',
        ['signing_secret'],
      );
      if (secretRes.rows[0]?.value && secretRes.rows[0].value.length >= 64) {
        secret = Buffer.from(secretRes.rows[0].value, 'hex');
      } else {
        const localSecret = loadLocalSecret(secretFile, env);
        const hex = localSecret.toString('hex');
        await pool.query(
          `INSERT INTO dm_meta (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO NOTHING`,
          ['signing_secret', hex],
        );
        const confirmed = await pool.query<{ value: string }>(
          'SELECT value FROM dm_meta WHERE key = $1',
          ['signing_secret'],
        );
        secret = Buffer.from(confirmed.rows[0]?.value || hex, 'hex');
      }
    }

    // Migrate any pre-existing local state.json accounts into Postgres if absent
    if (localState.users.length > 0) {
      const userIdMap = new Map<number, number>();
      for (const localUser of localState.users) {
        const cleanEmail = normalizeEmail(localUser.email);
        if (!cleanEmail) continue;
        const inserted = await pool.query<Record<string, unknown>>(
          `INSERT INTO dm_users (name, email, institution, role, password_salt, password_hash, email_verified, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT (email) DO NOTHING
           RETURNING *`,
          [
            localUser.name,
            cleanEmail,
            localUser.institution ?? '',
            localUser.role || 'Student',
            localUser.password_salt,
            localUser.password_hash,
            Boolean(localUser.email_verified),
            localUser.created_at || new Date().toISOString(),
          ],
        );
        if (inserted.rows[0]) {
          userIdMap.set(localUser.id, Number(inserted.rows[0].id));
        } else {
          const existing = await pool.query<{ id: number }>(
            'SELECT id FROM dm_users WHERE email = $1',
            [cleanEmail],
          );
          if (existing.rows[0]) {
            userIdMap.set(localUser.id, Number(existing.rows[0].id));
          }
        }
      }

      for (const a of localState.analyses) {
        const mappedUserId = userIdMap.get(a.user_id);
        if (!mappedUserId) continue;
        await pool.query(
          `INSERT INTO dm_analyses (id, user_id, submitted_at, predicted_category, category_name, confidence, issue_count)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [a.id, mappedUserId, a.submitted_at, a.predicted_category, a.category_name, a.confidence, a.issue_count],
        );
      }

      for (const p of localState.attempts) {
        const mappedUserId = userIdMap.get(p.user_id);
        if (!mappedUserId) continue;
        await pool.query(
          `INSERT INTO dm_attempts (id, user_id, question_id, target_category, difficulty, correct, submitted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (id) DO NOTHING`,
          [p.id, mappedUserId, p.question_id, p.target_category, p.difficulty, Boolean(p.correct), p.submitted_at],
        );
      }

      for (const pi of localState.pilots) {
        const mappedUserId = userIdMap.get(pi.user_id);
        if (!mappedUserId) continue;
        await pool.query(
          `INSERT INTO dm_pilots (user_id, study_name, category, phase, total_questions, errors, recorded_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (user_id, study_name, category, phase) DO NOTHING`,
          [mappedUserId, pi.study_name, pi.category, pi.phase, pi.total_questions, pi.errors, pi.recorded_at],
        );
      }
    }

    const state = emptyState();
    const usersRes = await pool.query<Record<string, unknown>>('SELECT * FROM dm_users ORDER BY id ASC');
    state.users = usersRes.rows.map(mapUserRow);
    state.nextUserId =
      state.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;

    const otpsRes = await pool.query<Record<string, unknown>>('SELECT * FROM dm_otps');
    state.otps = otpsRes.rows.map(mapOtpRow);

    const analysesRes = await pool.query<Record<string, unknown>>(
      'SELECT * FROM dm_analyses ORDER BY submitted_at ASC',
    );
    state.analyses = analysesRes.rows.map((r) => ({
      id: String(r.id),
      user_id: Number(r.user_id),
      submitted_at: String(r.submitted_at),
      predicted_category: r.predicted_category === null ? null : String(r.predicted_category),
      category_name: String(r.category_name),
      confidence: String(r.confidence),
      issue_count: Number(r.issue_count),
    }));

    const attemptsRes = await pool.query<Record<string, unknown>>(
      'SELECT * FROM dm_attempts ORDER BY submitted_at ASC',
    );
    state.attempts = attemptsRes.rows.map((r) => ({
      id: String(r.id),
      user_id: Number(r.user_id),
      question_id: String(r.question_id),
      target_category: String(r.target_category),
      difficulty: (r.difficulty === 'Easy' || r.difficulty === 'Hard' ? r.difficulty : 'Medium') as
        | 'Easy'
        | 'Medium'
        | 'Hard',
      correct: Boolean(r.correct),
      submitted_at: String(r.submitted_at),
    }));

    const issuedRes = await pool.query<Record<string, unknown>>(
      'SELECT * FROM dm_issued_questions ORDER BY issued_at DESC LIMIT 1500',
    );
    state.issuedQuestions = issuedRes.rows.reverse().map((r) => ({
      question_id: String(r.question_id),
      user_id: Number(r.user_id),
      item: (typeof r.item_json === 'string'
        ? JSON.parse(r.item_json)
        : r.item_json) as QuestionBankItem,
      issued_at: String(r.issued_at),
    }));

    const pilotsRes = await pool.query<Record<string, unknown>>('SELECT * FROM dm_pilots');
    state.pilots = pilotsRes.rows.map((r) => ({
      user_id: Number(r.user_id),
      study_name: String(r.study_name),
      category: String(r.category),
      phase: (r.phase === 'after' ? 'after' : 'before') as 'before' | 'after',
      total_questions: Number(r.total_questions),
      errors: Number(r.errors),
      recorded_at: String(r.recorded_at),
    }));

    function upsertLocalUser(user: StoredUser) {
      const idx = state.users.findIndex((u) => u.id === user.id || normalizeEmail(u.email) === user.email);
      if (idx >= 0) state.users[idx] = user;
      else state.users.push(user);
      if (user.id >= state.nextUserId) state.nextUserId = user.id + 1;
    }

    const authStore: AuthStore = {
      async getUserByEmail(email) {
        const clean = normalizeEmail(email);
        const res = await pool.query<Record<string, unknown>>(
          'SELECT * FROM dm_users WHERE email = $1 LIMIT 1',
          [clean],
        );
        if (res.rows[0]) {
          const mapped = mapUserRow(res.rows[0]);
          upsertLocalUser(mapped);
          return mapped;
        }
        const idx = state.users.findIndex((u) => normalizeEmail(u.email) === clean);
        if (idx >= 0) state.users.splice(idx, 1);
        return undefined;
      },
      async getUserById(id) {
        const res = await pool.query<Record<string, unknown>>(
          'SELECT * FROM dm_users WHERE id = $1 LIMIT 1',
          [id],
        );
        if (res.rows[0]) {
          const mapped = mapUserRow(res.rows[0]);
          upsertLocalUser(mapped);
          return mapped;
        }
        const idx = state.users.findIndex((u) => u.id === id);
        if (idx >= 0) state.users.splice(idx, 1);
        return undefined;
      },
      async createUser(input) {
        const clean = normalizeEmail(input.email);
        const res = await pool.query<Record<string, unknown>>(
          `INSERT INTO dm_users (name, email, institution, role, password_salt, password_hash, email_verified, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            input.name,
            clean,
            input.institution ?? '',
            input.role || 'Student',
            input.password_salt,
            input.password_hash,
            Boolean(input.email_verified),
            input.created_at,
          ],
        );
        const user = mapUserRow(res.rows[0]);
        upsertLocalUser(user);
        return user;
      },
      async updateUser(id, patch) {
        const current = state.users.find((u) => u.id === id) ?? (await this.getUserById(id));
        if (!current) return undefined;
        const next = { ...current, ...patch };
        const res = await pool.query<Record<string, unknown>>(
          `UPDATE dm_users
           SET name = $1, institution = $2, role = $3, password_salt = $4, password_hash = $5, created_at = $6
           WHERE id = $7
           RETURNING *`,
          [
            next.name,
            next.institution,
            next.role,
            next.password_salt,
            next.password_hash,
            next.created_at,
            id,
          ],
        );
        if (!res.rows[0]) return undefined;
        const mapped = mapUserRow(res.rows[0]);
        upsertLocalUser(mapped);
        return mapped;
      },
      async deleteUser(id) {
        await pool.query('DELETE FROM dm_users WHERE id = $1', [id]);
        const idx = state.users.findIndex((u) => u.id === id);
        if (idx >= 0) state.users.splice(idx, 1);
      },
      async markEmailVerified(email) {
        const clean = normalizeEmail(email);
        const res = await pool.query<Record<string, unknown>>(
          `UPDATE dm_users SET email_verified = TRUE WHERE email = $1 RETURNING *`,
          [clean],
        );
        if (!res.rows[0]) return undefined;
        const mapped = mapUserRow(res.rows[0]);
        upsertLocalUser(mapped);
        return mapped;
      },
      async getOtp(email) {
        const clean = normalizeEmail(email);
        const res = await pool.query<Record<string, unknown>>(
          'SELECT * FROM dm_otps WHERE email = $1 LIMIT 1',
          [clean],
        );
        if (!res.rows[0]) return undefined;
        const mapped = mapOtpRow(res.rows[0]);
        const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
        if (idx >= 0) state.otps[idx] = mapped;
        else state.otps.push(mapped);
        return mapped;
      },
      async saveOtp(record) {
        const clean = normalizeEmail(record.email);
        const normalized = { ...record, email: clean };
        await pool.query(
          `INSERT INTO dm_otps (email, otp_hash, purpose, expires_at, last_sent_at, attempts)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (email) DO UPDATE SET
             otp_hash = EXCLUDED.otp_hash,
             purpose = EXCLUDED.purpose,
             expires_at = EXCLUDED.expires_at,
             last_sent_at = EXCLUDED.last_sent_at,
             attempts = EXCLUDED.attempts`,
          [
            clean,
            normalized.otp_hash,
            normalized.purpose,
            normalized.expires_at,
            normalized.last_sent_at,
            normalized.attempts,
          ],
        );
        const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
        if (idx >= 0) state.otps[idx] = normalized;
        else state.otps.push(normalized);
      },
      async incrementOtpAttempts(email) {
        const clean = normalizeEmail(email);
        await pool.query('UPDATE dm_otps SET attempts = attempts + 1 WHERE email = $1', [clean]);
        const rec = state.otps.find((o) => normalizeEmail(o.email) === clean);
        if (rec) rec.attempts += 1;
      },
      async deleteOtp(email) {
        const clean = normalizeEmail(email);
        await pool.query('DELETE FROM dm_otps WHERE email = $1', [clean]);
        const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
        if (idx >= 0) state.otps.splice(idx, 1);
      },
    };

    return {
      mode: 'postgres',
      dataFile,
      secret,
      state,
      authStore,
      async addAnalysis(record) {
        await pool.query(
          `INSERT INTO dm_analyses (id, user_id, submitted_at, predicted_category, category_name, confidence, issue_count)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            record.id,
            record.user_id,
            record.submitted_at,
            record.predicted_category,
            record.category_name,
            record.confidence,
            record.issue_count,
          ],
        );
        state.analyses.push(record);
      },
      async addAttempt(record) {
        await pool.query(
          `INSERT INTO dm_attempts (id, user_id, question_id, target_category, difficulty, correct, submitted_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            record.id,
            record.user_id,
            record.question_id,
            record.target_category,
            record.difficulty,
            record.correct,
            record.submitted_at,
          ],
        );
        state.attempts.push(record);
      },
      async addIssuedQuestion(record) {
        await pool.query(
          `INSERT INTO dm_issued_questions (question_id, user_id, item_json, issued_at)
           VALUES ($1, $2, $3::jsonb, $4)`,
          [record.question_id, record.user_id, JSON.stringify(record.item), record.issued_at],
        );
        state.issuedQuestions.push(record);
        if (state.issuedQuestions.length > 1500) {
          state.issuedQuestions.splice(0, state.issuedQuestions.length - 1500);
        }
      },
      async upsertPilot(record) {
        await pool.query(
          `INSERT INTO dm_pilots (user_id, study_name, category, phase, total_questions, errors, recorded_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (user_id, study_name, category, phase) DO UPDATE SET
             total_questions = EXCLUDED.total_questions,
             errors = EXCLUDED.errors,
             recorded_at = EXCLUDED.recorded_at`,
          [
            record.user_id,
            record.study_name,
            record.category,
            record.phase,
            record.total_questions,
            record.errors,
            record.recorded_at,
          ],
        );
        const existingIdx = state.pilots.findIndex(
          (p) =>
            p.user_id === record.user_id &&
            p.study_name === record.study_name &&
            p.category === record.category &&
            p.phase === record.phase,
        );
        if (existingIdx >= 0) state.pilots[existingIdx] = record;
        else state.pilots.push(record);
      },
      async close() {
        await pool.end();
      },
    };
  }

  // Fallback: Atomic local JSON file persistence
  const secret = loadLocalSecret(secretFile, env);
  const state = localState;

  function persistToFile() {
    try {
      writeFileAtomic(dataFile, JSON.stringify(state, null, 2));
    } catch (err) {
      console.error('[DebugMind Persistence] Failed to write state file:', err);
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
      persistToFile();
      return user;
    },
    updateUser(id, patch) {
      const existing = state.users.find((u) => u.id === id);
      if (!existing) return undefined;
      Object.assign(existing, patch);
      persistToFile();
      return existing;
    },
    deleteUser(id) {
      const idx = state.users.findIndex((u) => u.id === id);
      if (idx >= 0) {
        state.users.splice(idx, 1);
        persistToFile();
      }
    },
    markEmailVerified(email) {
      const clean = normalizeEmail(email);
      const user = state.users.find((u) => normalizeEmail(u.email) === clean);
      if (!user) return undefined;
      user.email_verified = true;
      persistToFile();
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
      persistToFile();
    },
    incrementOtpAttempts(email) {
      const clean = normalizeEmail(email);
      const rec = state.otps.find((o) => normalizeEmail(o.email) === clean);
      if (rec) {
        rec.attempts += 1;
        persistToFile();
      }
    },
    deleteOtp(email) {
      const clean = normalizeEmail(email);
      const idx = state.otps.findIndex((o) => normalizeEmail(o.email) === clean);
      if (idx >= 0) {
        state.otps.splice(idx, 1);
        persistToFile();
      }
    },
  };

  return {
    mode: 'file',
    dataFile,
    secret,
    state,
    authStore,
    async addAnalysis(record) {
      state.analyses.push(record);
      persistToFile();
    },
    async addAttempt(record) {
      state.attempts.push(record);
      persistToFile();
    },
    async addIssuedQuestion(record) {
      state.issuedQuestions.push(record);
      if (state.issuedQuestions.length > 1500) {
        state.issuedQuestions.splice(0, state.issuedQuestions.length - 1500);
      }
      persistToFile();
    },
    async upsertPilot(record) {
      const existingIdx = state.pilots.findIndex(
        (p) =>
          p.user_id === record.user_id &&
          p.study_name === record.study_name &&
          p.category === record.category &&
          p.phase === record.phase,
      );
      if (existingIdx >= 0) state.pilots[existingIdx] = record;
      else state.pilots.push(record);
      persistToFile();
    },
    async close() {
      // No external pool to close
    },
  };
}
