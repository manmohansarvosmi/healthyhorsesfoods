/**
 * Centralized API Client configured for Java 21 + Spring Boot REST APIs with JWT Auth.
 * When VITE_API_BASE_URL is configured and VITE_USE_MOCK_API=false, requests hit the live backend.
 * Otherwise, it operates against the persistent localStorage repository for demonstration.
 */

export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8080',
  useMock: (import.meta.env.VITE_USE_MOCK_API as string | undefined) !== 'false',
  timeoutMs: 15000,
};

export interface ApiResponse<T> {
  data: T;
  message?: string;
  timestamp: string;
  status: number;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const JWT_STORAGE_KEY = 'medicore_erp_jwt_session_v1';

export function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(JWT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token ?? null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ message: response.statusText }));
      throw new ApiError(errorBody.message || 'API request failed', response.status);
    }
    const data = await response.json();
    return {
      data,
      status: response.status,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(err instanceof Error ? err.message : 'Network error', 0);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Generates a realistic client-side demo JWT payload (unsigned, demo mode only).
 */
export function createDemoJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
    })
  );
  return `${header}.${body}.demo_signature`;
}
