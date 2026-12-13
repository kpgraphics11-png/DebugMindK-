const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';
const API_BASE = RAW_API_BASE.replace(/\/+$/, '').replace(/\/api$/i, '');

export const IS_MOCK_MODE = false;

let inMemoryAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token && token.trim() ? token.trim() : null;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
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
    'X-Requested-With': 'DebugMind',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (authenticated && inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    credentials: 'include',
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
            ? response.status === 404
              ? 'Backend API endpoint not found (404). Make sure the Node server is running ("npm start") instead of a static-only site or "vite preview", or set VITE_API_BASE_URL to your backend URL.'
              : `Server returned an unexpected response (${response.status}). Please try again.`
            : `Request failed with status ${response.status}`;

    throw new ApiError(detailMessage, response.status, parsed);
  }

  return parsed as T;
}
