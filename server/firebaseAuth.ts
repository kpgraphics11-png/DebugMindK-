import fs from 'node:fs';
import path from 'node:path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { QUESTION_BANK_MAP, type QuestionBankItem } from './debugmindData.ts';

export interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

export interface VerifiedFirebaseCaller {
  uid: string;
  email: string;
  name: string;
}

export function loadValidFirebaseProjectId(workspaceRoot: string): string | null {
  const configPath = path.join(workspaceRoot, 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) return null;
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
    if (!projectId || projectId === 'remixed-project-id') {
      return null;
    }
    return projectId;
  } catch {
    return null;
  }
}

export function createFirebaseTokenVerifier(workspaceRoot: string): {
  projectId: string | null;
  verifyBearer: (authHeader: string | undefined) => Promise<VerifiedFirebaseCaller>;
} {
  const projectId = loadValidFirebaseProjectId(workspaceRoot);
  let adminAuth: Auth | null = null;

  if (projectId) {
    const app = getApps().length ? getApp() : initializeApp({ projectId });
    adminAuth = getAuth(app);
  }

  async function verifyBearer(authHeader: string | undefined): Promise<VerifiedFirebaseCaller> {
    if (!adminAuth) {
      throw Object.assign(new Error('Firebase authentication is not configured on the server.'), {
        status: 503,
      });
    }
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw Object.assign(new Error('Authentication required. Please sign in.'), {
        status: 401,
      });
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw Object.assign(new Error('Missing authentication token.'), { status: 401 });
    }

    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const email = typeof decoded.email === 'string' ? decoded.email : '';
      const name =
        typeof decoded.name === 'string' && decoded.name.trim()
          ? decoded.name.trim()
          : email.split('@')[0] || 'DebugMind Learner';
      return {
        uid: decoded.uid,
        email,
        name,
      };
    } catch {
      throw Object.assign(new Error('Invalid or expired session. Please sign in again.'), {
        status: 401,
      });
    }
  }

  return { projectId, verifyBearer };
}

export function resolveQuestionBankItem(questionId: string): QuestionBankItem | null {
  if (!questionId || typeof questionId !== 'string') return null;
  const trimmed = questionId.trim();
  if (!trimmed) return null;
  const direct = QUESTION_BANK_MAP.get(trimmed);
  if (direct) return direct;
  if (trimmed.includes('__')) {
    const baseId = trimmed.split('__')[0];
    return QUESTION_BANK_MAP.get(baseId) ?? null;
  }
  return null;
}
