import { RankingSession } from '../model/beatlesModels';

const STORAGE_KEY = 'top_of_the_slide_sessions_v1';

export function loadSavedSessions(): RankingSession[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RankingSession[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  } catch {
    return [];
  }
}

export function saveSessionToStorage(session: RankingSession): RankingSession[] {
  const existing = loadSavedSessions();
  const idx = existing.findIndex((s) => s.id === session.id);
  const next = idx >= 0 ? [...existing.slice(0, idx), session, ...existing.slice(idx + 1)] : [session, ...existing];
  next.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors gracefully
  }
  return next;
}

export function deleteSessionFromStorage(sessionId: string): RankingSession[] {
  const existing = loadSavedSessions().filter((s) => s.id !== sessionId);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // Ignore storage errors
  }
  return existing;
}
