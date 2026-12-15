// Thin client for the ResQAI Express backend (same endpoints the web app uses).

export const DEFAULT_BASE_URL = 'https://resqai-mdo4.onrender.com';

let baseUrl = DEFAULT_BASE_URL;
let authToken: string | null = null;

export function setBaseUrl(url: string) {
  baseUrl = normalizeBaseUrl(url) || DEFAULT_BASE_URL;
}
export function getBaseUrl() {
  return baseUrl;
}
export function setAuthToken(token: string | null) {
  authToken = token;
}

export function normalizeBaseUrl(url: string) {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(message: string, status: number, data: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  timeoutMs?: number;
  auth?: boolean;
  /** Resolve with the JSON body even when the status is not 2xx. */
  allowError?: boolean;
};

export async function api<T = any>(path: string, opts: Options = {}): Promise<T> {
  const { method = 'GET', body, query, timeoutMs = 30000, auth = true, allowError = false } = opts;
  let url = `${baseUrl}${path}`;
  if (query) {
    const qs = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (e: any) {
    throw new ApiError(
      e?.name === 'AbortError' ? 'The server took too long to respond.' : 'Could not reach the server. Check your connection.',
      0,
      null,
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok && !allowError) {
    const msg = data?.error || data?.message || `Request failed (${res.status})`;
    throw new ApiError(typeof msg === 'string' ? msg : `Request failed (${res.status})`, res.status, data);
  }
  return data as T;
}

/** POST /api/chat — the general AI endpoint used across all modules. */
export async function askAI(message: string, language = 'en'): Promise<string> {
  const data = await api<{ response?: string }>('/api/chat', {
    method: 'POST',
    body: { message, language },
    timeoutMs: 45000,
  });
  return data?.response || '';
}
