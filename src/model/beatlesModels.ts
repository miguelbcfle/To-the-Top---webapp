export enum BeatlesEraId {
  ERA_1_EARLY_YEARS = 'ERA_1_EARLY_YEARS',
  ERA_2_BEATLEMANIA = 'ERA_2_BEATLEMANIA',
  ERA_3_PSYCHEDELIC = 'ERA_3_PSYCHEDELIC',
  ERA_4_WHITE_ALBUM = 'ERA_4_WHITE_ALBUM',
  ERA_5_ABBEY_ROAD = 'ERA_5_ABBEY_ROAD',
}

export interface BeatlesEraMeta {
  id: BeatlesEraId;
  number: number;
  title: string;
  subtitle: string;
  years: string;
  gateSongTitle: string;
  gateSongSubtitle: string;
  audioSlotKey: string;
  fallbackSearchQuery: string;
  progressThreshold: number;
  gateStartMs: number;
  gateDurationMs: number;
  preferredSearchQuery?: string;
  posterImage: string;
}

export const BEATLES_ERAS: BeatlesEraMeta[] = [
  {
    id: BeatlesEraId.ERA_1_EARLY_YEARS,
    number: 1,
    title: 'Early Years',
    subtitle: 'Liverpool, Hamburg & The Cavern Club',
    years: '1958–1963',
    gateSongTitle: 'In Spite of All the Danger',
    gateSongSubtitle: '0:00–0:10 · The Quarrymen roots',
    audioSlotKey: 'era_1_in_spite_of_all_the_danger',
    fallbackSearchQuery: 'The Beatles In Spite of All the Danger',
    progressThreshold: 0.0,
    gateStartMs: 0,
    gateDurationMs: 10_000,
    posterImage: '/assets/images/img_era_1_early_years_1796425117186.jpg',
  },
  {
    id: BeatlesEraId.ERA_2_BEATLEMANIA,
    number: 2,
    title: 'Beatlemania',
    subtitle: 'Ed Sullivan, Stadiums & Screaming Crowds',
    years: '1964–1965',
    gateSongTitle: 'All My Loving (Live On The Ed Sullivan Show - Remastered)',
    gateSongSubtitle: '0:00–0:10 · Live On The Ed Sullivan Show (Remastered)',
    audioSlotKey: 'era_2_all_my_loving_ed_sullivan',
    fallbackSearchQuery: 'The Beatles All My Loving',
    progressThreshold: 0.2,
    gateStartMs: 0,
    gateDurationMs: 10_000,
    preferredSearchQuery: 'The Beatles All My Loving Live On The Ed Sullivan Show',
    posterImage: '/assets/images/img_era_2_beatlemania_1796425118105.jpg',
  },
  {
    id: BeatlesEraId.ERA_3_PSYCHEDELIC,
    number: 3,
    title: 'Psychedelic Revolution',
    subtitle: 'Revolver, Sgt. Pepper & Tape Loops',
    years: '1966–1967',
    gateSongTitle: 'Rain',
    gateSongSubtitle: '0:00–0:10 · Technicolor Studio Awakening',
    audioSlotKey: 'era_3_rain',
    fallbackSearchQuery: 'The Beatles Rain',
    progressThreshold: 0.4,
    gateStartMs: 0,
    gateDurationMs: 10_000,
    posterImage: '/assets/images/img_era_3_psychedelic_1796425119696.jpg',
  },
  {
    id: BeatlesEraId.ERA_4_WHITE_ALBUM,
    number: 4,
    title: 'The White Album',
    subtitle: 'Minimalism, Acoustic Clarity & Raw Rock',
    years: '1968',
    gateSongTitle: 'Blackbird',
    gateSongSubtitle: '0:00–0:10 · Pure Studio Simplicity',
    audioSlotKey: 'era_4_blackbird',
    fallbackSearchQuery: 'The Beatles Blackbird',
    progressThreshold: 0.6,
    gateStartMs: 0,
    gateDurationMs: 10_000,
    posterImage: '/assets/images/img_era_4_white_album_1796425121463.jpg',
  },
  {
    id: BeatlesEraId.ERA_5_ABBEY_ROAD,
    number: 5,
    title: 'Abbey Road & Twilight',
    subtitle: 'The Golden Medley & Final Bow',
    years: '1969–1970',
    gateSongTitle: 'The End',
    gateSongSubtitle: '1:30–1:50 (20s) · "And in the end, the love you take..."',
    audioSlotKey: 'era_5_the_end_love_you_take',
    fallbackSearchQuery: 'The Beatles The End Abbey Road',
    progressThreshold: 0.8,
    gateStartMs: 90_000,
    gateDurationMs: 20_000,
    posterImage: '/assets/images/img_era_5_abbey_road_1796425121897.jpg',
  },
];

export function getEraByNumber(num: number): BeatlesEraMeta {
  return BEATLES_ERAS.find((e) => e.number === num) ?? BEATLES_ERAS[0];
}

export function getEraById(id: BeatlesEraId): BeatlesEraMeta {
  return BEATLES_ERAS.find((e) => e.id === id) ?? BEATLES_ERAS[0];
}

export function getEraForProgress(progress: number): BeatlesEraMeta {
  if (progress >= 0.8) return BEATLES_ERAS[4];
  if (progress >= 0.6) return BEATLES_ERAS[3];
  if (progress >= 0.4) return BEATLES_ERAS[2];
  if (progress >= 0.2) return BEATLES_ERAS[1];
  return BEATLES_ERAS[0];
}

export enum CatalogGroup {
  OFFICIAL_STUDIO = 'OFFICIAL_STUDIO',
  LIVE_BBC = 'LIVE_BBC',
  ANTHOLOGY = 'ANTHOLOGY',
  LOVE = 'LOVE',
}

export const CATALOG_GROUP_META: Record<CatalogGroup, { displayName: string; subtitle: string }> = {
  [CatalogGroup.OFFICIAL_STUDIO]: {
    displayName: 'Official Catalog',
    subtitle: 'Please Please Me to Abbey Road & Let It Be (+ Past Masters)',
  },
  [CatalogGroup.LIVE_BBC]: {
    displayName: 'Live at the BBC',
    subtitle: 'BBC Radio Sessions Vol. 1 & Vol. 2',
  },
  [CatalogGroup.ANTHOLOGY]: {
    displayName: 'Anthology 1–3',
    subtitle: 'Early recordings, demos, outtakes & Free as a Bird / Real Love',
  },
  [CatalogGroup.LOVE]: {
    displayName: 'Love',
    subtitle: "George & Giles Martin's 2006 mashup & remix album",
  },
};

export enum ExportVersion {
  LATEST_RELEASED = 'LATEST_RELEASED',
  REMASTERED = 'REMASTERED',
  MONO = 'MONO',
}

export const EXPORT_VERSION_META: Record<
  ExportVersion,
  { displayName: string; shortLabel: string; description: string; youtubeQuerySuffix: string }
> = {
  [ExportVersion.LATEST_RELEASED]: {
    displayName: 'Latest released version',
    shortLabel: 'Latest',
    description: 'Newest official Beatles release or Giles Martin stereo mix · Never fan remixes',
    youtubeQuerySuffix: 'Mix',
  },
  [ExportVersion.REMASTERED]: {
    displayName: 'Remastered',
    shortLabel: 'Remastered',
    description: 'Official Beatles Remastered edition (e.g. 2009 Remastered) · Never fan uploads',
    youtubeQuerySuffix: 'Remastered 2009',
  },
  [ExportVersion.MONO]: {
    displayName: 'Mono',
    shortLabel: 'Mono',
    description: 'Official Beatles Mono master · Never fan uploads',
    youtubeQuerySuffix: 'Mono',
  },
};

export interface CatalogSong {
  id: string;
  title: string;
  canonicalTitle: string;
  album: string;
  year: number;
  catalogGroup: CatalogGroup;
  alternateTake: boolean;
  eraHint: number;
  albumAccentColor: string;
  searchQueryOverride?: string;
}

export interface CatalogFilters {
  includeOfficial: boolean;
  includeBbc: boolean;
  includeAnthology: boolean;
  includeLove: boolean;
  includeDuplicates: boolean;
}

export const DEFAULT_CATALOG_FILTERS: CatalogFilters = {
  includeOfficial: true,
  includeBbc: false,
  includeAnthology: false,
  includeLove: false,
  includeDuplicates: false,
};

export function hasAnyCatalogSelected(filters: CatalogFilters): boolean {
  return filters.includeOfficial || filters.includeBbc || filters.includeAnthology || filters.includeLove;
}

export interface SongMediaInfo {
  songId: string;
  artworkUrl?: string | null;
  previewUrl?: string | null;
  fetched: boolean;
}

export interface SongStanding {
  rating: number;
  wins: number;
  losses: number;
  bestStreak: number;
  championBonus: number;
  hallOfChampions: boolean;
  giantSlayerWins: number;
  earnedBadgeIds: string[];
}

export function createInitialStanding(): SongStanding {
  return {
    rating: 1200,
    wins: 0,
    losses: 0,
    bestStreak: 0,
    championBonus: 0,
    hallOfChampions: false,
    giantSlayerWins: 0,
    earnedBadgeIds: [],
  };
}

export interface RankingSession {
  id: string;
  sessionName: string;
  includeOfficial: boolean;
  includeBbc: boolean;
  includeAnthology: boolean;
  includeLove: boolean;
  includeDuplicates: boolean;
  totalSongs: number;
  completedComparisons: number;
  currentChampionId: string;
  currentChallengerId: string;
  currentStreak: number;
  championBadgeTier: number;
  remainingQueueIds: string[];
  nowhereLandVaultSongIds: string[];
  usedTriviaQuestionIds: string[];
  unlockedBadgeIds: string[];
  playerLevel: number;
  highestEraGateShown: number;
  phaseOverride: number;
  inPlayoff: boolean;
  completed: boolean;
  songScores: Record<string, SongStanding>;
  createdAt: number;
  updatedAt: number;
}

export function getSessionProgressFraction(session: RankingSession): number {
  if (session.totalSongs <= 1) return 0;
  if (session.completed) return 1;
  const processed = Math.max(
    0,
    Math.min(
      session.totalSongs,
      session.totalSongs - session.remainingQueueIds.length - (session.currentChallengerId ? 1 : 0)
    )
  );
  return Math.max(0, Math.min(1, processed / session.totalSongs));
}

export function getSessionNaturalEra(session: RankingSession): BeatlesEraMeta {
  return getEraForProgress(getSessionProgressFraction(session));
}

export function getSessionActiveEra(session: RankingSession): BeatlesEraMeta {
  if (session.phaseOverride >= 1 && session.phaseOverride <= 5) {
    return getEraByNumber(session.phaseOverride);
  }
  return getSessionNaturalEra(session);
}

export interface RankedSongEntry {
  rank: number;
  song: CatalogSong;
  standing: SongStanding;
  savedInNowhereLandVault: boolean;
}
