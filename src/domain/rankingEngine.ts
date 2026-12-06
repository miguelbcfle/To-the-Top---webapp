import { filterCatalogSongs, findSongById } from '../data/beatlesCatalogData';
import {
  BeatlesEraMeta,
  CatalogFilters,
  createInitialStanding,
  getEraByNumber,
  getSessionNaturalEra,
  RankedSongEntry,
  RankingSession,
  SongStanding,
} from '../model/beatlesModels';
import {
  BadgeDef,
  BadgeEvent,
  evaluateStreakBreaker,
  evaluateStreakMilestone,
  evaluateVaultSaveBadge,
} from './badgeManager';

export const MAX_VAULT_SLOTS = 4;
export const NOWHERE_LAND_MAX_MATCHES = 10;
export const NOWHERE_LAND_TOP_ROSTER_SIZE = 11; // 11 contenders = 10 matches to settle Top 10

export interface NowhereLandEra6Transition {
  releasedVaultSongIds: string[];
  totalTopContenders: number;
}

export interface VoteOutcome {
  updatedSession: RankingSession;
  streakOrBreakerBadge?: BadgeEvent | null;
  completedEra?: BeatlesEraMeta | null;
  nextEraGate?: BeatlesEraMeta | null;
  enteredNowhereLandEra6?: NowhereLandEra6Transition | null;
  statusBanner?: string | null;
}

export interface VaultSaveOutcome {
  updatedSession: RankingSession;
  vaultBadge: BadgeEvent;
  enteredNowhereLandEra6?: NowhereLandEra6Transition | null;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createNewSession(
  sessionId: string,
  sessionName: string,
  filters: CatalogFilters
): RankingSession {
  const songs = shuffle(filterCatalogSongs(filters));
  if (songs.length < 2) {
    throw new Error('Select at least one catalog with 2 or more songs.');
  }

  const champion = songs[0];
  const challenger = songs[1];
  const queue = songs.slice(2).map((s) => s.id);
  const initialScores: Record<string, SongStanding> = {};
  for (const s of songs) {
    initialScores[s.id] = createInitialStanding();
  }

  const now = Date.now();
  return {
    id: sessionId,
    sessionName: sessionName.trim().slice(0, 80) || 'My Beatles Slide',
    includeOfficial: filters.includeOfficial,
    includeBbc: filters.includeBbc,
    includeAnthology: filters.includeAnthology,
    includeLove: filters.includeLove,
    includeDuplicates: filters.includeDuplicates,
    totalSongs: songs.length,
    completedComparisons: 0,
    currentChampionId: champion.id,
    currentChallengerId: challenger.id,
    currentStreak: 0,
    championBadgeTier: 0,
    remainingQueueIds: queue,
    nowhereLandVaultSongIds: [],
    usedTriviaQuestionIds: [],
    unlockedBadgeIds: [],
    playerLevel: 0,
    highestEraGateShown: 0,
    phaseOverride: 0,
    inPlayoff: false,
    completed: false,
    songScores: initialScores,
    createdAt: now,
    updatedAt: now,
  };
}

export function recordVote(session: RankingSession, winnerId: string): VoteOutcome {
  const champId = session.currentChampionId;
  const chalId = session.currentChallengerId;
  if (!champId || !chalId || session.completed) {
    return { updatedSession: session };
  }
  if (winnerId !== champId && winnerId !== chalId) {
    throw new Error('Winner must be active champion or challenger.');
  }

  if (session.inPlayoff) {
    return recordNowhereLandEra6Vote(session, winnerId);
  }

  const champSong = findSongById(champId);
  const chalSong = findSongById(chalId);
  const scores: Record<string, SongStanding> = { ...session.songScores };
  const champStanding = scores[champId] ?? createInitialStanding();
  const chalStanding = scores[chalId] ?? createInitialStanding();

  const unlockedBadges = [...session.unlockedBadgeIds];
  const vaultSet = new Set(session.nowhereLandVaultSongIds);

  const expectedChamp = 1 / (1 + Math.pow(10, (chalStanding.rating - champStanding.rating) / 400));
  const expectedChal = 1 - expectedChamp;
  const kFactor = 32;

  let streakOrBreakerBadge: BadgeEvent | null = null;
  let statusBanner: string | null = null;

  let nextChampionId: string;
  let nextStreak: number;
  let nextBadgeTier: number;

  if (winnerId === champId) {
    const newStreak = session.currentStreak + 1;
    const newChampRating = Math.round(champStanding.rating + kFactor * (1 - expectedChamp));
    const newChalRating = Math.max(600, Math.round(chalStanding.rating + kFactor * (0 - expectedChal)));

    const milestoneBadge = evaluateStreakMilestone(newStreak, champSong?.title ?? 'Champion');
    streakOrBreakerBadge = milestoneBadge;

    const updatedChampBadges = [...champStanding.earnedBadgeIds];
    if (milestoneBadge) {
      if (!updatedChampBadges.includes(milestoneBadge.badge.id)) {
        updatedChampBadges.push(milestoneBadge.badge.id);
      }
      if (!unlockedBadges.includes(milestoneBadge.badge.id)) {
        unlockedBadges.push(milestoneBadge.badge.id);
      }
    }

    nextBadgeTier =
      newStreak >= 20
        ? 20
        : newStreak >= 15
          ? 15
          : newStreak >= 10
            ? 10
            : newStreak >= 4
              ? 4
              : session.championBadgeTier;

    scores[champId] = {
      ...champStanding,
      rating: newChampRating,
      wins: champStanding.wins + 1,
      bestStreak: Math.max(champStanding.bestStreak, newStreak),
      hallOfChampions: champStanding.hallOfChampions || newStreak >= 5,
      earnedBadgeIds: updatedChampBadges,
    };
    scores[chalId] = {
      ...chalStanding,
      rating: newChalRating,
      losses: chalStanding.losses + 1,
    };

    nextChampionId = champId;
    nextStreak = newStreak;
    statusBanner =
      newStreak >= 5 ? `${champSong?.title ?? 'Champion'} extends streak to ${newStreak} wins!` : null;
  } else {
    const prevStreak = session.currentStreak;
    const prevBadgeTier = session.championBadgeTier;

    const baseWinnerRating = Math.round(chalStanding.rating + kFactor * (1 - expectedChal));
    const baseLoserRating = Math.max(600, Math.round(champStanding.rating + kFactor * (0 - expectedChamp)));

    const breakerBadge = evaluateStreakBreaker(
      prevStreak,
      prevBadgeTier,
      champSong?.title ?? 'Previous Champion',
      chalSong?.title ?? 'New Champion',
      champId
    );
    streakOrBreakerBadge = breakerBadge;

    const updatedWinnerBadges = [...chalStanding.earnedBadgeIds];
    if (breakerBadge) {
      if (!updatedWinnerBadges.includes(breakerBadge.badge.id)) {
        updatedWinnerBadges.push(breakerBadge.badge.id);
      }
      if (!unlockedBadges.includes(breakerBadge.badge.id)) {
        unlockedBadges.push(breakerBadge.badge.id);
      }
    }

    const streakMasteryBonus =
      prevStreak >= 20
        ? 175 + (prevStreak - 20) * 12
        : prevStreak >= 15
          ? 125 + (prevStreak - 15) * 10
          : prevStreak >= 10
            ? 75 + (prevStreak - 10) * 8
            : prevStreak >= 5
              ? 40 + (prevStreak - 5) * 8
              : prevStreak === 4
                ? 18
                : 0;

    const giantSlayerBonus = prevStreak >= 4 ? Math.max(30, Math.min(220, prevStreak * 12)) : 0;

    const finalOutgoingRating =
      prevStreak >= 5
        ? Math.max(champStanding.rating, baseLoserRating) + streakMasteryBonus
        : baseLoserRating + streakMasteryBonus;

    scores[champId] = {
      ...champStanding,
      rating: finalOutgoingRating,
      losses: champStanding.losses + 1,
      championBonus: champStanding.championBonus + streakMasteryBonus,
      hallOfChampions: champStanding.hallOfChampions || prevStreak >= 5,
    };
    scores[chalId] = {
      ...chalStanding,
      rating: baseWinnerRating + giantSlayerBonus,
      wins: chalStanding.wins + 1,
      bestStreak: Math.max(chalStanding.bestStreak, 1),
      giantSlayerWins: chalStanding.giantSlayerWins + (prevStreak >= 4 ? 1 : 0),
      earnedBadgeIds: updatedWinnerBadges,
    };

    if (prevStreak >= 5) {
      statusBanner = `${champSong?.title} retired to Hall of Champions (+${streakMasteryBonus} pts) · ${chalSong?.title} Giant-Slayer (+${giantSlayerBonus} pts)!`;
    }

    nextChampionId = chalId;
    nextStreak = 1;
    nextBadgeTier = 0;
  }

  const filteredQueue = session.remainingQueueIds.filter((id) => !vaultSet.has(id));
  const nextChallengerId = filteredQueue[0] ?? '';
  const updatedQueue = filteredQueue.slice(1);
  const newComparisons = session.completedComparisons + 1;
  const reachedEndOfEra5 = !nextChallengerId;

  if (reachedEndOfEra5) {
    if (nextStreak >= 5) {
      const finalChamp = scores[nextChampionId] ?? createInitialStanding();
      const finalBonus = 40 + (nextStreak - 5) * 8;
      scores[nextChampionId] = {
        ...finalChamp,
        rating: finalChamp.rating + finalBonus,
        championBonus: finalChamp.championBonus + finalBonus,
        hallOfChampions: true,
      };
    }

    const baseAfterEra5: RankingSession = {
      ...session,
      completedComparisons: newComparisons,
      unlockedBadgeIds: unlockedBadges.slice(0, 30),
      songScores: scores,
      updatedAt: Date.now(),
    };
    const [era6Session, era6Transition] = buildNowhereLandEra6Session(baseAfterEra5);

    return {
      updatedSession: era6Session,
      streakOrBreakerBadge,
      enteredNowhereLandEra6: era6Transition,
      statusBanner,
    };
  }

  const provisionalSession: RankingSession = {
    ...session,
    completedComparisons: newComparisons,
    currentChampionId: nextChampionId,
    currentChallengerId: nextChallengerId,
    currentStreak: nextStreak,
    championBadgeTier: nextBadgeTier,
    remainingQueueIds: updatedQueue,
    unlockedBadgeIds: unlockedBadges.slice(0, 30),
    playerLevel: 0,
    completed: false,
    songScores: scores,
    updatedAt: Date.now(),
  };

  const naturalEra = getSessionNaturalEra(provisionalSession);
  const nextEraGate = naturalEra.number > provisionalSession.highestEraGateShown ? naturalEra : null;
  const completedEra =
    nextEraGate && nextEraGate.number > 1 && provisionalSession.highestEraGateShown >= 1
      ? getEraByNumber(Math.max(1, nextEraGate.number - 1))
      : null;

  return {
    updatedSession: provisionalSession,
    streakOrBreakerBadge,
    completedEra,
    nextEraGate,
    statusBanner,
  };
}

function recordNowhereLandEra6Vote(session: RankingSession, winnerId: string): VoteOutcome {
  const champId = session.currentChampionId;
  const chalId = session.currentChallengerId;
  const loserId = winnerId === champId ? chalId : champId;

  const scores: Record<string, SongStanding> = { ...session.songScores };
  const winnerStanding = scores[winnerId] ?? createInitialStanding();
  const loserStanding = scores[loserId] ?? createInitialStanding();

  const expectedWinner = 1 / (1 + Math.pow(10, (loserStanding.rating - winnerStanding.rating) / 400));
  const expectedLoser = 1 - expectedWinner;
  const finaleKFactor = 40;

  const newWinnerRating = Math.round(winnerStanding.rating + finaleKFactor * (1 - expectedWinner));
  const newLoserRating = Math.max(600, Math.round(loserStanding.rating + finaleKFactor * (0 - expectedLoser)));

  scores[winnerId] = {
    ...winnerStanding,
    rating: newWinnerRating,
    wins: winnerStanding.wins + 1,
  };
  scores[loserId] = {
    ...loserStanding,
    rating: newLoserRating,
    losses: loserStanding.losses + 1,
  };

  const nextChallengerId = session.remainingQueueIds[0] ?? '';
  const updatedQueue = session.remainingQueueIds.slice(1);
  const finishedEra6 = !nextChallengerId;

  const updatedSession: RankingSession = {
    ...session,
    completedComparisons: session.completedComparisons + 1,
    currentChampionId: finishedEra6 ? '' : winnerId,
    currentChallengerId: nextChallengerId,
    currentStreak: 0,
    championBadgeTier: 0,
    remainingQueueIds: updatedQueue,
    nowhereLandVaultSongIds: [],
    inPlayoff: true,
    completed: finishedEra6,
    songScores: scores,
    updatedAt: Date.now(),
  };

  return {
    updatedSession,
    streakOrBreakerBadge: null,
    completedEra: null,
    nextEraGate: null,
    enteredNowhereLandEra6: null,
    statusBanner: null,
  };
}

export function buildNowhereLandEra6Session(
  session: RankingSession
): [RankingSession, NowhereLandEra6Transition] {
  const releasedVault = Array.from(new Set(session.nowhereLandVaultSongIds)).filter(
    (id) => id in session.songScores
  );
  const releasedSet = new Set(releasedVault);

  const rankedNonVaultIds = Object.entries(session.songScores)
    .filter(([id]) => !releasedSet.has(id))
    .sort((a, b) => compareStandings(a[0], a[1], b[0], b[1]))
    .map(([id]) => id);

  const totalAvailable = Object.keys(session.songScores).length;
  const targetRosterSize = Math.max(2, Math.min(NOWHERE_LAND_TOP_ROSTER_SIZE, totalAvailable));
  const topNeeded = Math.max(0, targetRosterSize - releasedVault.length);
  const finaleRoster = shuffle(Array.from(new Set([...releasedVault, ...rankedNonVaultIds.slice(0, topNeeded)])));

  const firstChamp = finaleRoster[0] ?? '';
  const firstChal = finaleRoster[1] ?? '';
  const restQueue = finaleRoster.slice(2);

  const era6Session: RankingSession = {
    ...session,
    currentChampionId: firstChamp,
    currentChallengerId: firstChal,
    currentStreak: 0,
    championBadgeTier: 0,
    remainingQueueIds: restQueue,
    nowhereLandVaultSongIds: [],
    phaseOverride: 0,
    inPlayoff: true,
    completed: !firstChamp || !firstChal,
    updatedAt: Date.now(),
  };

  const transition: NowhereLandEra6Transition = {
    releasedVaultSongIds: releasedVault,
    totalTopContenders: finaleRoster.length,
  };
  return [era6Session, transition];
}

export function saveToNowhereLandVaultWithBadge(params: {
  session: RankingSession;
  songIdToSave: string;
  streakCount?: number;
  fromActiveMatchup?: boolean;
  replaceSongId?: string | null;
  preferredBadge?: BadgeDef;
}): VaultSaveOutcome {
  const {
    session,
    songIdToSave,
    streakCount = 0,
    fromActiveMatchup = false,
    replaceSongId = null,
    preferredBadge,
  } = params;

  const songTitle = findSongById(songIdToSave)?.title ?? 'Saved Track';
  const vaultBadge = evaluateVaultSaveBadge(songTitle, streakCount, preferredBadge);

  if (session.inPlayoff || session.completed) {
    return { updatedSession: session, vaultBadge };
  }

  const currentVault = [...session.nowhereLandVaultSongIds];
  const updatedQueue = [...session.remainingQueueIds];

  if (replaceSongId && currentVault.includes(replaceSongId)) {
    const idx = currentVault.indexOf(replaceSongId);
    if (idx !== -1) currentVault.splice(idx, 1);
    if (
      replaceSongId !== session.currentChampionId &&
      replaceSongId !== session.currentChallengerId &&
      !updatedQueue.includes(replaceSongId)
    ) {
      const insertIdx = updatedQueue.length === 0 ? 0 : Math.floor(Math.random() * (updatedQueue.length + 1));
      updatedQueue.splice(insertIdx, 0, replaceSongId);
    }
  }

  if (!currentVault.includes(songIdToSave) && currentVault.length < MAX_VAULT_SLOTS) {
    currentVault.push(songIdToSave);
  }

  const vaultSet = new Set(currentVault);
  let finalQueue = updatedQueue.filter((id) => !vaultSet.has(id));

  const unlocked = [...session.unlockedBadgeIds];
  if (!unlocked.includes(vaultBadge.badge.id)) {
    unlocked.push(vaultBadge.badge.id);
  }

  const updatedScores: Record<string, SongStanding> = { ...session.songScores };
  const existingStanding = updatedScores[songIdToSave] ?? createInitialStanding();
  const songBadges = existingStanding.earnedBadgeIds.includes(vaultBadge.badge.id)
    ? existingStanding.earnedBadgeIds
    : [...existingStanding.earnedBadgeIds, vaultBadge.badge.id];
  updatedScores[songIdToSave] = { ...existingStanding, earnedBadgeIds: songBadges };

  let nextChampId = session.currentChampionId;
  let nextChalId = session.currentChallengerId;
  let nextStreak = session.currentStreak;
  let nextBadgeTier = session.championBadgeTier;

  const isActivePairSong =
    fromActiveMatchup &&
    (songIdToSave === session.currentChampionId || songIdToSave === session.currentChallengerId);

  if (isActivePairSong) {
    const savedWasChampion = songIdToSave === session.currentChampionId;
    const survivingSongId = savedWasChampion ? session.currentChallengerId : session.currentChampionId;
    const nextOpponent = finalQueue[0];

    if (nextOpponent) {
      finalQueue = finalQueue.slice(1);
      nextChampId = survivingSongId;
      nextChalId = nextOpponent;
      if (savedWasChampion) {
        nextStreak = 0;
        nextBadgeTier = 0;
      }
    } else {
      const preEra6: RankingSession = {
        ...session,
        nowhereLandVaultSongIds: currentVault.slice(0, MAX_VAULT_SLOTS),
        remainingQueueIds: [],
        unlockedBadgeIds: unlocked.slice(0, 30),
        songScores: updatedScores,
        updatedAt: Date.now(),
      };
      const [era6Session, transition] = buildNowhereLandEra6Session(preEra6);
      return {
        updatedSession: era6Session,
        vaultBadge,
        enteredNowhereLandEra6: transition,
      };
    }
  }

  const updatedSession: RankingSession = {
    ...session,
    currentChampionId: nextChampId,
    currentChallengerId: nextChalId,
    currentStreak: nextStreak,
    championBadgeTier: nextBadgeTier,
    nowhereLandVaultSongIds: currentVault.slice(0, MAX_VAULT_SLOTS),
    remainingQueueIds: finalQueue,
    unlockedBadgeIds: unlocked.slice(0, 30),
    songScores: updatedScores,
    updatedAt: Date.now(),
  };

  return {
    updatedSession,
    vaultBadge,
    enteredNowhereLandEra6: null,
  };
}

export function openVaultIntoNextEra(session: RankingSession): RankingSession {
  if (session.nowhereLandVaultSongIds.length === 0 || session.completed || session.inPlayoff) {
    return session;
  }
  const vaultedSongs = Array.from(new Set(session.nowhereLandVaultSongIds));
  const updatedQueue = [...session.remainingQueueIds];
  const upcomingEraSlice = Math.max(1, Math.round(session.totalSongs * 0.2));

  for (const songId of shuffle(vaultedSongs)) {
    if (
      songId !== session.currentChampionId &&
      songId !== session.currentChallengerId &&
      !updatedQueue.includes(songId)
    ) {
      const maxInsert = Math.min(updatedQueue.length, upcomingEraSlice);
      const insertIdx = maxInsert <= 0 ? 0 : Math.floor(Math.random() * (maxInsert + 1));
      updatedQueue.splice(insertIdx, 0, songId);
    }
  }

  return {
    ...session,
    nowhereLandVaultSongIds: [],
    remainingQueueIds: updatedQueue,
    updatedAt: Date.now(),
  };
}

export function removeFromNowhereLandVault(session: RankingSession, songIdToRemove: string): RankingSession {
  if (!session.nowhereLandVaultSongIds.includes(songIdToRemove) || session.inPlayoff) {
    return session;
  }
  const currentVault = session.nowhereLandVaultSongIds.filter((id) => id !== songIdToRemove);
  const updatedQueue = [...session.remainingQueueIds];
  if (
    !session.completed &&
    songIdToRemove !== session.currentChampionId &&
    songIdToRemove !== session.currentChallengerId &&
    !updatedQueue.includes(songIdToRemove)
  ) {
    const insertIdx = updatedQueue.length === 0 ? 0 : Math.floor(Math.random() * (updatedQueue.length + 1));
    updatedQueue.splice(insertIdx, 0, songIdToRemove);
  }

  return {
    ...session,
    nowhereLandVaultSongIds: currentVault,
    remainingQueueIds: updatedQueue,
    updatedAt: Date.now(),
  };
}

export function markTriviaQuestionUsed(session: RankingSession, questionId: string): RankingSession {
  if (session.usedTriviaQuestionIds.includes(questionId)) return session;
  return {
    ...session,
    usedTriviaQuestionIds: [...session.usedTriviaQuestionIds, questionId].slice(0, 50),
    updatedAt: Date.now(),
  };
}

function compareStandings(idA: string, a: SongStanding, idB: string, b: SongStanding): number {
  if (b.rating !== a.rating) return b.rating - a.rating;
  if (b.hallOfChampions !== a.hallOfChampions) return b.hallOfChampions ? 1 : -1;
  if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
  if (b.wins !== a.wins) return b.wins - a.wins;
  const titleA = findSongById(idA)?.title ?? idA;
  const titleB = findSongById(idB)?.title ?? idB;
  return titleA.localeCompare(titleB);
}

export function buildRankedList(session: RankingSession): RankedSongEntry[] {
  const vaultSet = new Set(session.nowhereLandVaultSongIds);
  const entries: Array<{ song: NonNullable<ReturnType<typeof findSongById>>; standing: SongStanding; inVault: boolean }> = [];

  for (const [songId, standing] of Object.entries(session.songScores)) {
    const song = findSongById(songId);
    if (!song) continue;
    entries.push({ song, standing, inVault: vaultSet.has(songId) });
  }

  entries.sort((a, b) => compareStandings(a.song.id, a.standing, b.song.id, b.standing));

  return entries.map((item, idx) => ({
    rank: idx + 1,
    song: item.song,
    standing: item.standing,
    savedInNowhereLandVault: item.inVault,
  }));
}
