import type { Request } from 'express';
import { TOKEN_LIFETIME_SECONDS } from './authOtp.ts';
import { QUESTION_BANK_MAP, type QuestionBankItem } from './debugmindData.ts';

export const SESSION_COOKIE_NAME = 'debugmind_session';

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

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const cookies: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

export function extractAuthHeaderFromRequest(req: Pick<Request, 'headers'>): string | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader;
  }
  const cookies = parseCookieHeader(
    typeof req.headers.cookie === 'string' ? req.headers.cookie : undefined,
  );
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return `Bearer ${cookieToken}`;
  }
  return undefined;
}

export function isRequestSecure(req: Pick<Request, 'secure' | 'headers'>): boolean {
  if (req.secure) return true;
  const forwardedProto = String(req.headers['x-forwarded-proto'] ?? '').toLowerCase();
  return forwardedProto.split(',').some((proto) => proto.trim() === 'https');
}

export function buildSessionCookieHeader(token: string, secureContext: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${TOKEN_LIFETIME_SECONDS}`,
    'HttpOnly',
  ];
  if (secureContext) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function buildClearSessionCookieHeader(secureContext: boolean): string {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
  ];
  if (secureContext) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function isSafeCookieMutation(
  req: Pick<Request, 'method' | 'headers'>,
  allowedOrigins: Set<string>,
): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return true;
  }
  const requestedWith = String(req.headers['x-requested-with'] ?? '');
  if (requestedWith === 'DebugMind') {
    return true;
  }
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] ?? '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const directHost = String(req.headers.host ?? '').trim().toLowerCase();
    return Boolean((forwardedHost && originHost === forwardedHost) || (directHost && originHost === directHost));
  } catch {
    return false;
  }
}
