import {
  CatalogGroup,
  EXPORT_VERSION_META,
  ExportVersion,
  RankedSongEntry,
} from '../model/beatlesModels';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

const QUARRYMEN_TITLES = [
  'in spite of all the danger',
  'thatll be the day',
  'cayenne',
  'hallelujah i love her so',
  'youll be mine',
];

const REJECT_KEYWORDS = [
  'karaoke',
  'tribute',
  'cover',
  'guitar lesson',
  'piano tutorial',
  'reaction',
  'lyrics video',
  'lyric video',
  '8-bit',
  'lullaby',
  'music box',
  'instrumental version',
  'backing track',
  'official music video',
  'music video',
  'live concert',
  'soundalike',
  'ringtone',
  'mashup by',
  'fan remix',
];

export interface YouTubeExportProgress {
  phase: 'creating_playlist' | 'matching_tracks' | 'done';
  currentIndex: number;
  totalTracks: number;
  currentSongTitle: string;
}

export interface YouTubeExportResult {
  playlistId: string;
  playlistUrl: string;
  youtubeMusicUrl: string;
  addedCount: number;
  totalRequested: number;
  skippedTitles: string[];
}

export class YouTubeApiError extends Error {
  readonly code: 'UNAUTHORIZED' | 'QUOTA_EXCEEDED' | 'NO_CHANNEL' | 'API_ERROR';

  constructor(
    code: 'UNAUTHORIZED' | 'QUOTA_EXCEEDED' | 'NO_CHANNEL' | 'API_ERROR',
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

/**
 * Pure JavaScript HTML entity decoder (safe against DOM XSS).
 */
export function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };

  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const cp = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    if (entity.startsWith('#')) {
      const cp = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    return named[entity] ?? full;
  });
}

function cleanSongTitle(title: string): string {
  return title
    .replace(
      /\s*[(\[]([^)\]]*(?:remaster|mix|mono|stereo|official|audio|deluxe|version|single|live|bbc|on air|anthology|take\s*\d+|demo|naked|anniversary|edition|from\s+|20\d\d|19\d\d)[^)\]]*)[)\]]/gi,
      ''
    )
    .replace(/\s*\[.*?]/g, '')
    .trim();
}

function normalizeText(input: string): string {
  return decodeHtmlEntities(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordOverlap(a: string, b: string): number {
  const wa = new Set(a.split(' ').filter((w) => w.length > 1));
  const wb = new Set(b.split(' ').filter((w) => w.length > 1));
  if (wa.size === 0 || wb.size === 0) return 0;
  let hits = 0;
  for (const w of wa) {
    if (wb.has(w)) hits++;
  }
  return hits / Math.max(wa.size, wb.size);
}

interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
  };
}

async function parseYouTubeError(resp: Response): Promise<YouTubeApiError> {
  let reason = '';
  let message = `YouTube API request failed (HTTP ${resp.status}).`;
  try {
    const body = (await resp.json()) as {
      error?: { message?: string; errors?: Array<{ reason?: string; message?: string }> };
    };
    reason = body.error?.errors?.[0]?.reason ?? '';
    if (body.error?.message) {
      message = decodeHtmlEntities(body.error.message);
    }
  } catch {
    // Keep default message
  }

  if (resp.status === 401) {
    return new YouTubeApiError(
      'UNAUTHORIZED',
      'Your YouTube session expired. Please authorize YouTube again.'
    );
  }
  if (resp.status === 403 && (reason === 'quotaExceeded' || message.toLowerCase().includes('quota'))) {
    return new YouTubeApiError(
      'QUOTA_EXCEEDED',
      'YouTube Data API daily quota reached. You can still copy or download your tracklist below, or try again tomorrow.'
    );
  }
  if (reason === 'channelNotFound' || message.toLowerCase().includes('channel')) {
    return new YouTubeApiError(
      'NO_CHANNEL',
      'Your Google account does not have an active YouTube channel yet. Open YouTube once to create a channel, then retry.'
    );
  }
  return new YouTubeApiError('API_ERROR', message);
}

function scoreCandidate(
  item: YouTubeSearchItem,
  entry: RankedSongEntry,
  version: ExportVersion
): number {
  const videoId = item.id?.videoId;
  if (!videoId) return -Infinity;

  const rawTitle = decodeHtmlEntities(item.snippet?.title ?? '');
  const rawDesc = decodeHtmlEntities(item.snippet?.description ?? '');
  const rawChannel = decodeHtmlEntities(item.snippet?.channelTitle ?? '');

  const normTitle = normalizeText(rawTitle);
  const normDesc = normalizeText(rawDesc);
  const normChannel = normalizeText(rawChannel);

  const cleanTarget = cleanSongTitle(entry.song.title);
  const normTarget = normalizeText(cleanTarget);
  const isQuarrymen =
    entry.song.catalogGroup === CatalogGroup.ANTHOLOGY &&
    QUARRYMEN_TITLES.some((q) => normTarget.includes(q));

  // Hard reject covers, karaoke, lessons, and music videos
  const combined = `${normTitle} ${normDesc}`;
  if (REJECT_KEYWORDS.some((kw) => combined.includes(kw))) {
    return -1000;
  }

  let score = 0;

  // 1. Official Audio-Only Topic / Provided to YouTube channel matching
  const isBeatlesTopic =
    normChannel === 'the beatles topic' ||
    normChannel === 'the beatles - topic' ||
    (normChannel.includes('beatles') && normChannel.includes('topic'));
  const isQuarrymenTopic = isQuarrymen && normChannel.includes('quarrymen');
  const isProvidedToYouTube =
    normDesc.includes('provided to youtube') || normDesc.includes('auto generated by youtube');
  const isOfficialBeatlesChannel =
    normChannel === 'the beatles' || normChannel === 'thebeatlesvevo';

  if (isBeatlesTopic || isQuarrymenTopic) {
    score += 150;
  } else if (isProvidedToYouTube && (normChannel.includes('beatles') || isQuarrymen)) {
    score += 125;
  } else if (isOfficialBeatlesChannel) {
    score += 60;
  } else if (!isProvidedToYouTube) {
    // Penalize unofficial third-party uploads heavily
    score -= 120;
  }

  // 2. Song title accuracy
  if (normTitle === normTarget) {
    score += 110;
  } else if (normTitle.startsWith(normTarget) || normTitle.includes(normTarget)) {
    score += 85;
  } else {
    const overlap = wordOverlap(normTarget, normTitle);
    if (overlap < 0.6) return -500;
    score += Math.round(overlap * 75);
  }

  // 3. Catalog group alignment
  const isBbc = normTitle.includes('bbc') || normDesc.includes('bbc') || normDesc.includes('on air');
  const isAnthology = normTitle.includes('anthology') || normDesc.includes('anthology');
  const isLove = normTitle.includes('love') || normDesc.includes('love');

  if (entry.song.catalogGroup === CatalogGroup.LIVE_BBC) {
    score += isBbc ? 65 : -40;
  } else if (entry.song.catalogGroup === CatalogGroup.ANTHOLOGY) {
    score += isAnthology ? 55 : 0;
  } else if (entry.song.catalogGroup === CatalogGroup.LOVE) {
    score += isLove ? 55 : -25;
  } else {
    if (isBbc || isAnthology) score -= 35;
  }

  // 4. Edition preference (Latest Mix / Remastered / Mono)
  if (version === ExportVersion.MONO) {
    if (normTitle.includes('mono') || normDesc.includes('mono')) score += 45;
  } else if (version === ExportVersion.REMASTERED) {
    if (normTitle.includes('remaster') || normDesc.includes('remaster')) score += 40;
  } else {
    // Latest released version (prefers Giles Martin stereo mixes or newest remaster)
    if (
      /\b(2017|2018|2019|2021|2022|2023|2024|2025)\s*mix\b/.test(normTitle) ||
      normTitle.includes('mix')
    ) {
      score += 45;
    } else if (normTitle.includes('remaster')) {
      score += 20;
    }
  }

  return score;
}

function buildMultiPassQueries(entry: RankedSongEntry, version: ExportVersion): string[] {
  const cleanTitle = cleanSongTitle(entry.song.title);
  const normTitle = normalizeText(cleanTitle);
  const isQuarrymen =
    entry.song.catalogGroup === CatalogGroup.ANTHOLOGY &&
    QUARRYMEN_TITLES.some((q) => normTitle.includes(q));
  const artist = isQuarrymen ? 'The Quarrymen' : 'The Beatles';

  let catalogTag = '';
  if (entry.song.catalogGroup === CatalogGroup.LIVE_BBC) catalogTag = 'Live at the BBC';
  else if (entry.song.catalogGroup === CatalogGroup.ANTHOLOGY) catalogTag = 'Anthology';
  else if (entry.song.catalogGroup === CatalogGroup.LOVE) catalogTag = 'Love';

  const editionSuffix = catalogTag || EXPORT_VERSION_META[version].youtubeQuerySuffix;

  const queries = [
    `${artist} "${cleanTitle}" ${editionSuffix} "Provided to YouTube"`,
    `${artist} ${cleanTitle} ${editionSuffix} Topic`,
    `${artist} ${cleanTitle} "Provided to YouTube"`,
  ];

  return Array.from(new Set(queries.map((q) => q.replace(/\s+/g, ' ').trim())));
}

async function searchBestBeatlesVideoId(
  accessToken: string,
  entry: RankedSongEntry,
  version: ExportVersion
): Promise<string | null> {
  const queries = buildMultiPassQueries(entry, version);
  let bestId: string | null = null;
  let bestScore = -Infinity;

  for (const q of queries) {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10', // Music category
      maxResults: '8',
      q,
    });

    const resp = await fetch(`${YOUTUBE_API_BASE}/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!resp.ok) {
      throw await parseYouTubeError(resp);
    }

    const data = (await resp.json()) as { items?: YouTubeSearchItem[] };
    for (const item of data.items ?? []) {
      const score = scoreCandidate(item, entry, version);
      if (score > bestScore && item.id?.videoId) {
        bestScore = score;
        bestId = item.id.videoId;
      }
    }

    // Early exit when we found a strong official audio Topic track
    if (bestId && bestScore >= 190) {
      return bestId;
    }
  }

  return bestScore >= 40 ? bestId : null;
}

export async function exportPlaylistToYouTubeMusic(params: {
  accessToken: string;
  playlistTitle: string;
  description: string;
  privacyStatus?: 'private' | 'unlisted';
  defaultVersion: ExportVersion;
  perSongVersions: Record<string, ExportVersion>;
  entries: RankedSongEntry[];
  onProgress?: (progress: YouTubeExportProgress) => void;
}): Promise<YouTubeExportResult> {
  const {
    accessToken,
    playlistTitle,
    description,
    privacyStatus = 'private',
    defaultVersion,
    perSongVersions,
    entries,
    onProgress,
  } = params;

  onProgress?.({
    phase: 'creating_playlist',
    currentIndex: 0,
    totalTracks: entries.length,
    currentSongTitle: 'Creating YouTube Music playlist...',
  });

  // 1. Create the playlist
  const createResp = await fetch(`${YOUTUBE_API_BASE}/playlists?part=snippet,status`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      snippet: {
        title: playlistTitle.trim().slice(0, 140) || 'The Top of the Slide',
        description: description.slice(0, 4000),
      },
      status: {
        privacyStatus,
      },
    }),
  });

  if (!createResp.ok) {
    throw await parseYouTubeError(createResp);
  }

  const created = (await createResp.json()) as { id?: string };
  const playlistId = created.id;
  if (!playlistId) {
    throw new YouTubeApiError('API_ERROR', 'YouTube did not return a playlist ID.');
  }

  // 2. Match & insert each Beatles audio track
  let addedCount = 0;
  const skippedTitles: string[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const version = perSongVersions[entry.song.id] ?? defaultVersion;

    onProgress?.({
      phase: 'matching_tracks',
      currentIndex: i + 1,
      totalTracks: entries.length,
      currentSongTitle: entry.song.title,
    });

    const videoId = await searchBestBeatlesVideoId(accessToken, entry, version);
    if (!videoId) {
      skippedTitles.push(entry.song.title);
      continue;
    }

    const insertResp = await fetch(`${YOUTUBE_API_BASE}/playlistItems?part=snippet`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        snippet: {
          playlistId,
          resourceId: {
            kind: 'youtube#video',
            videoId,
          },
        },
      }),
    });

    if (!insertResp.ok) {
      const apiErr = await parseYouTubeError(insertResp);
      if (apiErr.code === 'QUOTA_EXCEEDED' || apiErr.code === 'UNAUTHORIZED') {
        throw apiErr;
      }
      skippedTitles.push(entry.song.title);
      continue;
    }

    addedCount++;
  }

  onProgress?.({
    phase: 'done',
    currentIndex: entries.length,
    totalTracks: entries.length,
    currentSongTitle: 'Export complete',
  });

  return {
    playlistId,
    playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    youtubeMusicUrl: `https://music.youtube.com/playlist?list=${playlistId}`,
    addedCount,
    totalRequested: entries.length,
    skippedTitles,
  };
}
