const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';

export const IS_MOCK_MODE = false;

// Keep bearer token in JavaScript memory (never in localStorage/sessionStorage).
let memoryAuthToken: string | null = null;

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

export function setAuthToken(token: string): void {
  memoryAuthToken = token;
}

export function clearAuthToken(): void {
  memoryAuthToken = null;
}

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  authenticated?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, authenticated = true } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (authenticated && memoryAuthToken) {
    headers.Authorization = `Bearer ${memoryAuthToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const trimmed = typeof parsed === 'string' ? parsed.trim() : '';
    const isHtmlResponse =
      trimmed.startsWith('<') || /<!doctype|<html|<head|<body/i.test(trimmed.slice(0, 200));
    const detailMessage =
      parsed && typeof parsed === 'object' && 'detail' in parsed
        ? String((parsed as { detail: unknown }).detail)
        : trimmed && !isHtmlResponse
          ? trimmed
          : isHtmlResponse
            ? `Server returned an unexpected response (${response.status}). Please try again.`
            : `Request failed with status ${response.status}`;

    throw new ApiError(detailMessage, response.status, parsed);
  }

  return parsed as T;
}
