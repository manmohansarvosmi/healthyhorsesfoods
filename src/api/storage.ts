import { AppState, AuthUser } from '../types';
import { createSeedData } from './seedData';

const STATE_KEY = 'medicore_erp_state_v1';
const SESSION_KEY = 'medicore_erp_jwt_session_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(STATE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as AppState;
  } catch {
    const seed = createSeedData();
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(seed));
    } catch {
      // ignore quota error
    }
    return seed;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  const seed = createSeedData();
  saveAppState(seed);
  return seed;
}

export function loadSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(user: AuthUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore
  }
}
