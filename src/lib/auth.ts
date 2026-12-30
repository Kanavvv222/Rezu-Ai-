import type { AiAppConnectionState, AiAppId, AuthUser } from '../types/resume';

const AUTH_STORAGE_KEY = 'resuai_auth_user_v2';
const SYNC_STORAGE_KEY = 'resuai_ai_sync_state_v2';

export const DEFAULT_AI_SYNC_MAP: Record<AiAppId, AiAppConnectionState> = {
  gemini: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: true, syncAtsRules: true },
  },
  chatgpt: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: true, syncAtsRules: true },
  },
  claude: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: false, syncAtsRules: true },
  },
  perplexity: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: true, syncAtsRules: false },
  },
  notebooklm: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: true, syncAtsRules: true },
  },
  cursor: {
    connected: false,
    lastSyncedAt: null,
    prefs: { syncActiveResume: true, syncTargetJd: false, syncAtsRules: true },
  },
};

export function persistUserProfile(user: AuthUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore quota errors
  }
}

export function loadAiSyncState(): Record<AiAppId, AiAppConnectionState> {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_SYNC_MAP;
    return { ...DEFAULT_AI_SYNC_MAP, ...(JSON.parse(raw) as Record<AiAppId, AiAppConnectionState>) };
  } catch {
    return DEFAULT_AI_SYNC_MAP;
  }
}

export function saveAiSyncState(next: Record<AiAppId, AiAppConnectionState>): void {
  try {
    localStorage.setItem(SYNC_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
