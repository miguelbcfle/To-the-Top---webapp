import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { createInitialStanding, RankingSession, SongStanding } from '../model/beatlesModels';
import { auth, db } from './firebaseApp';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeSessionId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `run_${Date.now()}`;
}

function normalizeBadgeTier(tier: number): number {
  if (tier >= 20) return 20;
  if (tier >= 15) return 15;
  if (tier >= 10) return 10;
  if (tier >= 4) return 4;
  return 0;
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.trunc(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, n));
}

function sanitizeSongScores(
  rawScores: Record<string, SongStanding>
): Record<string, SongStanding> {
  const result: Record<string, SongStanding> = {};
  const entries = Object.entries(rawScores).slice(0, 600);
  for (const [songId, st] of entries) {
    result[songId] = {
      rating: clampInt(st.rating, 0, 100000),
      wins: clampInt(st.wins, 0, 100000),
      losses: clampInt(st.losses, 0, 100000),
      bestStreak: clampInt(st.bestStreak, 0, 1000),
      championBonus: clampInt(st.championBonus, 0, 100000),
      hallOfChampions: Boolean(st.hallOfChampions),
      giantSlayerWins: clampInt(st.giantSlayerWins, 0, 10000),
      earnedBadgeIds: Array.isArray(st.earnedBadgeIds)
        ? st.earnedBadgeIds.filter((b): b is string => typeof b === 'string').slice(0, 30)
        : [],
    };
  }
  return result;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number' && Number.isFinite(ts)) return ts;
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function mapDocToSession(docId: string, data: Record<string, unknown>): RankingSession {
  const rawScores = (data.songScores as Record<string, Record<string, unknown>> | undefined) ?? {};
  const songScores: Record<string, SongStanding> = {};
  for (const [songId, val] of Object.entries(rawScores)) {
    const base = createInitialStanding();
    songScores[songId] = {
      rating: typeof val?.rating === 'number' ? val.rating : base.rating,
      wins: typeof val?.wins === 'number' ? val.wins : base.wins,
      losses: typeof val?.losses === 'number' ? val.losses : base.losses,
      bestStreak: typeof val?.bestStreak === 'number' ? val.bestStreak : base.bestStreak,
      championBonus: typeof val?.championBonus === 'number' ? val.championBonus : base.championBonus,
      hallOfChampions: Boolean(val?.hallOfChampions),
      giantSlayerWins: typeof val?.giantSlayerWins === 'number' ? val.giantSlayerWins : 0,
      earnedBadgeIds: Array.isArray(val?.earnedBadgeIds)
        ? val.earnedBadgeIds.filter((x): x is string => typeof x === 'string')
        : [],
    };
  }

  return {
    id: docId,
    sessionName:
      typeof data.sessionName === 'string' && data.sessionName.trim().length > 0
        ? data.sessionName
        : 'My Beatles Slide',
    includeOfficial: Boolean(data.includeOfficial ?? true),
    includeBbc: Boolean(data.includeBbc),
    includeAnthology: Boolean(data.includeAnthology),
    includeLove: Boolean(data.includeLove),
    includeDuplicates: Boolean(data.includeDuplicates),
    totalSongs: typeof data.totalSongs === 'number' ? data.totalSongs : Object.keys(songScores).length,
    completedComparisons: typeof data.completedComparisons === 'number' ? data.completedComparisons : 0,
    currentChampionId: typeof data.currentChampionId === 'string' ? data.currentChampionId : '',
    currentChallengerId: typeof data.currentChallengerId === 'string' ? data.currentChallengerId : '',
    currentStreak: typeof data.currentStreak === 'number' ? data.currentStreak : 0,
    championBadgeTier: typeof data.championBadgeTier === 'number' ? data.championBadgeTier : 0,
    remainingQueueIds: Array.isArray(data.remainingQueueIds)
      ? data.remainingQueueIds.filter((x): x is string => typeof x === 'string')
      : [],
    nowhereLandVaultSongIds: Array.isArray(data.nowhereLandVaultSongIds)
      ? data.nowhereLandVaultSongIds.filter((x): x is string => typeof x === 'string').slice(0, 4)
      : [],
    usedTriviaQuestionIds: Array.isArray(data.usedTriviaQuestionIds)
      ? data.usedTriviaQuestionIds.filter((x): x is string => typeof x === 'string').slice(0, 50)
      : [],
    unlockedBadgeIds: Array.isArray(data.unlockedBadgeIds)
      ? data.unlockedBadgeIds.filter((x): x is string => typeof x === 'string').slice(0, 30)
      : [],
    playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : 0,
    highestEraGateShown: typeof data.highestEraGateShown === 'number' ? data.highestEraGateShown : 0,
    phaseOverride: typeof data.phaseOverride === 'number' ? data.phaseOverride : 0,
    inPlayoff: Boolean(data.inPlayoff),
    completed: Boolean(data.completed),
    songScores,
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

export async function listCloudSessions(userId: string): Promise<RankingSession[]> {
  const path = `users/${userId}/sessions`;
  try {
    const q = query(
      collection(db, 'users', userId, 'sessions'),
      orderBy('updatedAt', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToSession(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudSession(
  userId: string,
  session: RankingSession
): Promise<void> {
  const sid = sanitizeSessionId(session.id);
  const path = `users/${userId}/sessions/${sid}`;
  const payload = {
    userId,
    sessionName: (session.sessionName.trim() || 'My Beatles Slide').slice(0, 80),
    includeOfficial: Boolean(session.includeOfficial),
    includeBbc: Boolean(session.includeBbc),
    includeAnthology: Boolean(session.includeAnthology),
    includeLove: Boolean(session.includeLove),
    includeDuplicates: Boolean(session.includeDuplicates),
    totalSongs: clampInt(session.totalSongs, 2, 600),
    completedComparisons: clampInt(session.completedComparisons, 0, 100000),
    currentChampionId: session.currentChampionId.slice(0, 128),
    currentChallengerId: session.currentChallengerId.slice(0, 128),
    currentStreak: clampInt(session.currentStreak, 0, 1000),
    championBadgeTier: normalizeBadgeTier(session.championBadgeTier),
    remainingQueueIds: session.remainingQueueIds.slice(0, 600),
    nowhereLandVaultSongIds: session.nowhereLandVaultSongIds.slice(0, 4),
    usedTriviaQuestionIds: session.usedTriviaQuestionIds.slice(0, 50),
    unlockedBadgeIds: session.unlockedBadgeIds.slice(0, 30),
    playerLevel: clampInt(session.playerLevel, 0, 5),
    highestEraGateShown: clampInt(session.highestEraGateShown, 0, 5),
    phaseOverride: clampInt(session.phaseOverride, 0, 5),
    inPlayoff: Boolean(session.inPlayoff),
    completed: Boolean(session.completed),
    songScores: sanitizeSongScores(session.songScores),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', userId, 'sessions', sid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudSession(
  userId: string,
  session: RankingSession,
  wasAlreadyCompleted: boolean
): Promise<void> {
  const sid = sanitizeSessionId(session.id);
  const path = `users/${userId}/sessions/${sid}`;

  const updatePayload = wasAlreadyCompleted
    ? {
        sessionName: (session.sessionName.trim() || 'My Beatles Slide').slice(0, 80),
        phaseOverride: clampInt(session.phaseOverride, 0, 5),
        updatedAt: serverTimestamp(),
      }
    : {
        sessionName: (session.sessionName.trim() || 'My Beatles Slide').slice(0, 80),
        completedComparisons: clampInt(session.completedComparisons, 0, 100000),
        currentChampionId: session.currentChampionId.slice(0, 128),
        currentChallengerId: session.currentChallengerId.slice(0, 128),
        currentStreak: clampInt(session.currentStreak, 0, 1000),
        championBadgeTier: normalizeBadgeTier(session.championBadgeTier),
        remainingQueueIds: session.remainingQueueIds.slice(0, 600),
        nowhereLandVaultSongIds: session.nowhereLandVaultSongIds.slice(0, 4),
        usedTriviaQuestionIds: session.usedTriviaQuestionIds.slice(0, 50),
        unlockedBadgeIds: session.unlockedBadgeIds.slice(0, 30),
        playerLevel: clampInt(session.playerLevel, 0, 5),
        highestEraGateShown: clampInt(session.highestEraGateShown, 0, 5),
        phaseOverride: clampInt(session.phaseOverride, 0, 5),
        inPlayoff: Boolean(session.inPlayoff),
        completed: Boolean(session.completed),
        songScores: sanitizeSongScores(session.songScores),
        updatedAt: serverTimestamp(),
      };

  try {
    await updateDoc(doc(db, 'users', userId, 'sessions', sid), updatePayload);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('No document to update') || msg.includes('not-found')) {
      await createCloudSession(userId, session);
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudSession(
  userId: string,
  sessionId: string
): Promise<void> {
  const sid = sanitizeSessionId(sessionId);
  const path = `users/${userId}/sessions/${sid}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'sessions', sid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
