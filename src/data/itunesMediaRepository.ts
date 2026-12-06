import { CatalogGroup, CatalogSong, SongMediaInfo } from '../model/beatlesModels';

interface ITunesTrackDto {
  artistId?: number;
  artistName?: string;
  collectionName?: string;
  trackName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
}

interface ITunesSearchResponse {
  resultCount?: number;
  results?: ITunesTrackDto[];
}

const OFFICIAL_BEATLES_ARTIST_ID = 136975;

const ALLOWED_OFFICIAL_ARTISTS = new Set([
  'the beatles',
  'the beatles with billy preston',
  'the beatles & billy preston',
  'the beatles and billy preston',
  'tony sheridan & the beatles',
  'tony sheridan and the beatles',
  'the beatles with tony sheridan',
]);

const QUARRYMEN_ANTHOLOGY_TITLES = [
  'in spite of all the danger',
  'thatll be the day',
  'cayenne',
  'hallelujah i love her so',
  'youll be mine',
];

const DISALLOWED_KEYWORDS = [
  'karaoke',
  'tribute',
  'made famous',
  'originally performed',
  'in the style of',
  'lullaby',
  'rockabye',
  'string quartet',
  'vitamin string',
  'piano version',
  'acoustic cover',
  'cover version',
  'instrumental version',
  '8-bit',
  'music box',
  'soundalike',
  'backing track',
  'sing-along',
];

function stripParens(input: string): string {
  return input
    .replace(/\s*\(.*?\)/g, '')
    .replace(/\s*\[.*?]/g, '')
    .replace(/\s*-\s*(Remastered|Mono|Stereo|Mix|Take|Anthology|Live|BBC).*$/i, '')
    .trim();
}

function normalize(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordOverlapScore(a: string, b: string): number {
  const wa = new Set(a.split(' ').filter((w) => w.length > 1));
  const wb = new Set(b.split(' ').filter((w) => w.length > 1));
  if (wa.size === 0 || wb.size === 0) return 0;
  let overlap = 0;
  for (const w of wa) {
    if (wb.has(w)) overlap++;
  }
  return overlap / Math.max(wa.size, wb.size);
}

function isStrictOfficialBeatlesTrack(dto: ITunesTrackDto, allowQuarrymen: boolean): boolean {
  const artist = (dto.artistName ?? '').trim().toLowerCase();
  const isAllowedArtist =
    dto.artistId === OFFICIAL_BEATLES_ARTIST_ID ||
    ALLOWED_OFFICIAL_ARTISTS.has(artist) ||
    (allowQuarrymen && (artist === 'the quarrymen' || artist.includes('quarrymen')));

  if (!isAllowedArtist) return false;

  const combined = `${dto.trackName ?? ''} ${dto.collectionName ?? ''}`.toLowerCase();
  if (DISALLOWED_KEYWORDS.some((kw) => combined.includes(kw))) return false;
  return true;
}

function pickStrictBeatlesMatch(
  results: ITunesTrackDto[],
  cleanTitle: string,
  album: string,
  allowQuarrymen = false,
  requiredCatalogGroup?: CatalogGroup
): ITunesTrackDto | null {
  const normTarget = normalize(cleanTitle);
  const effectiveAllowQuarrymen =
    allowQuarrymen || QUARRYMEN_ANTHOLOGY_TITLES.some((t) => normTarget.includes(t));

  const officialOnly = results.filter((dto) => isStrictOfficialBeatlesTrack(dto, effectiveAllowQuarrymen));
  if (officialOnly.length === 0) return null;

  const normAlbum = normalize(stripParens(album)).slice(0, 14);
  let best: ITunesTrackDto | null = null;
  let bestScore = -Infinity;

  for (const dto of officialOnly) {
    const trackRaw = dto.trackName ?? '';
    const trackBase = normalize(stripParens(trackRaw));
    const trackFull = normalize(trackRaw);

    let titleScore: number;
    if (trackBase === normTarget) titleScore = 100;
    else if (trackBase.startsWith(normTarget) || normTarget.startsWith(trackBase)) titleScore = 80;
    else if (trackFull.includes(normTarget)) titleScore = 65;
    else if (wordOverlapScore(normTarget, trackBase) >= 0.75) titleScore = 50;
    else continue;

    const colNorm = normalize(dto.collectionName ?? '');
    const isBbcMatch = colNorm.includes('bbc') || colNorm.includes('on air') || trackFull.includes('bbc');
    const isAnthologyMatch = colNorm.includes('anthology') || trackFull.includes('anthology');
    const isLoveMatch = colNorm === 'love' || colNorm.startsWith('love ') || trackFull.includes('love version');

    if (requiredCatalogGroup === CatalogGroup.LIVE_BBC && !isBbcMatch) continue;

    let catalogBonus = 0;
    if (requiredCatalogGroup === CatalogGroup.LIVE_BBC) catalogBonus = isBbcMatch ? 120 : 0;
    else if (requiredCatalogGroup === CatalogGroup.ANTHOLOGY) catalogBonus = isAnthologyMatch ? 90 : 0;
    else if (requiredCatalogGroup === CatalogGroup.LOVE) catalogBonus = isLoveMatch ? 90 : -20;
    else if (requiredCatalogGroup === CatalogGroup.OFFICIAL_STUDIO) {
      catalogBonus = isBbcMatch || isAnthologyMatch || isLoveMatch ? -30 : 15;
    }

    const albumBonus = normAlbum.length >= 4 && colNorm.includes(normAlbum) ? 25 : 0;
    const previewBonus = dto.previewUrl ? 45 : 0;
    const exactArtistBonus =
      dto.artistId === OFFICIAL_BEATLES_ARTIST_ID || (dto.artistName ?? '').toLowerCase() === 'the beatles'
        ? 15
        : 0;

    const total = titleScore + catalogBonus + albumBonus + previewBonus + exactArtistBonus;
    if (total > bestScore) {
      bestScore = total;
      best = dto;
    }
  }

  return best;
}

let jsonpSeq = 0;

function searchITunesJsonp(term: string, limit = 25): Promise<ITunesTrackDto[]> {
  return new Promise((resolve) => {
    const callbackName = `__itunesCb_${Date.now()}_${++jsonpSeq}`;
    const script = document.createElement('script');
    let settled = false;

    const cleanup = () => {
      if (script.parentNode) script.parentNode.removeChild(script);
      delete (window as unknown as Record<string, unknown>)[callbackName];
    };

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        resolve([]);
      }
    }, 8000);

    (window as unknown as Record<string, unknown>)[callbackName] = (data: ITunesSearchResponse) => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        resolve(data?.results ?? []);
      }
    };

    script.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        cleanup();
        resolve([]);
      }
    };

    const params = new URLSearchParams({
      term,
      media: 'music',
      entity: 'song',
      limit: String(limit),
      callback: callbackName,
    });
    script.src = `https://itunes.apple.com/search?${params.toString()}`;
    document.head.appendChild(script);
  });
}

async function searchITunes(term: string, limit = 25): Promise<ITunesTrackDto[]> {
  const params = new URLSearchParams({
    term,
    limit: String(limit),
  });

  // 1. Prefer same-origin server-side cached proxy (CORS-free, rate-limit safe)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7500);
    const resp = await fetch(`/api/itunes-search?${params.toString()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (resp.ok) {
      const json = (await resp.json()) as ITunesSearchResponse;
      if (Array.isArray(json.results)) {
        return json.results;
      }
    }
  } catch {
    // Fall back to direct browser fetch / JSONP when proxy unavailable
  }

  const directParams = new URLSearchParams({
    term,
    media: 'music',
    entity: 'song',
    limit: String(limit),
  });
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    const resp = await fetch(`https://itunes.apple.com/search?${directParams.toString()}`, {
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (resp.ok) {
      const json = (await resp.json()) as ITunesSearchResponse;
      return json.results ?? [];
    }
  } catch {
    // Fall back to JSONP if browser CORS restricts direct fetch
  }
  return searchITunesJsonp(term, limit);
}

class ITunesMediaRepository {
  private cache = new Map<string, SongMediaInfo>();
  private inFlight = new Map<string, Promise<SongMediaInfo>>();
  private officialPreviewCache = new Map<string, string>();

  getCached(songId: string): SongMediaInfo | undefined {
    return this.cache.get(songId);
  }

  async fetchMediaForSong(song: CatalogSong, forceRefresh = false): Promise<SongMediaInfo> {
    if (!forceRefresh) {
      const existing = this.cache.get(song.id);
      if (existing && existing.previewUrl) return existing;
      const pending = this.inFlight.get(song.id);
      if (pending) return pending;
    }

    const promise = this.doFetchMediaForSong(song);
    this.inFlight.set(song.id, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(song.id);
    }
  }

  private async doFetchMediaForSong(song: CatalogSong): Promise<SongMediaInfo> {
    try {
      const cleanTitle = stripParens(song.title);
      const normClean = normalize(cleanTitle);
      const allowQuarrymen =
        song.catalogGroup === CatalogGroup.ANTHOLOGY ||
        QUARRYMEN_ANTHOLOGY_TITLES.some((t) => normClean.includes(t));

      const normalizedAlbum =
        song.catalogGroup === CatalogGroup.LIVE_BBC
          ? song.album.toLowerCase().includes('volume 2') || song.album.toLowerCase().includes('on air')
            ? 'On Air Live at the BBC'
            : 'Live at the BBC'
          : song.catalogGroup === CatalogGroup.ANTHOLOGY
            ? 'Anthology'
            : song.catalogGroup === CatalogGroup.LOVE
              ? 'Love'
              : stripParens(song.album);

      const candidateQueries: string[] = [];
      if (song.catalogGroup === CatalogGroup.LIVE_BBC) {
        candidateQueries.push(
          `The Beatles ${cleanTitle} Live at the BBC`,
          `The Beatles ${cleanTitle} On Air BBC`,
          `The Beatles ${cleanTitle} BBC`
        );
      } else if (song.catalogGroup === CatalogGroup.ANTHOLOGY) {
        candidateQueries.push(`The Beatles ${cleanTitle} Anthology`);
        if (allowQuarrymen) {
          candidateQueries.push(
            `The Quarrymen ${cleanTitle}`,
            `The Beatles ${cleanTitle} Anthology 1`,
            `${cleanTitle} Anthology 1`
          );
        }
        candidateQueries.push(`The Beatles ${cleanTitle}`);
      } else if (song.catalogGroup === CatalogGroup.LOVE) {
        candidateQueries.push(`The Beatles ${cleanTitle} Love`, `The Beatles ${cleanTitle}`);
      } else {
        if (normalizedAlbum) {
          candidateQueries.push(`The Beatles ${cleanTitle} ${normalizedAlbum}`);
        }
        candidateQueries.push(`The Beatles ${cleanTitle}`);
      }

      const uniqueQueries = Array.from(new Set(candidateQueries));
      let bestOverall: ITunesTrackDto | null = null;

      for (const query of uniqueQueries) {
        const results = await searchITunes(query, 25);
        const match = pickStrictBeatlesMatch(
          results,
          cleanTitle,
          normalizedAlbum,
          allowQuarrymen,
          song.catalogGroup
        );
        if (match) {
          if (match.previewUrl) {
            bestOverall = match;
            break;
          } else if (!bestOverall) {
            bestOverall = match;
          }
        }
      }

      const hiResArt = bestOverall?.artworkUrl100
        ?.replace('100x100bb', '600x600bb')
        ?.replace('100x100', '600x600') ?? null;

      const info: SongMediaInfo = {
        songId: song.id,
        artworkUrl: hiResArt,
        previewUrl: bestOverall?.previewUrl ?? null,
        fetched: true,
      };
      this.cache.set(song.id, info);
      return info;
    } catch {
      const fallback: SongMediaInfo = {
        songId: song.id,
        artworkUrl: null,
        previewUrl: null,
        fetched: true,
      };
      this.cache.set(song.id, fallback);
      return fallback;
    }
  }

  async fetchOfficialBeatlesPreview(
    songTitle: string,
    preferredSearchQuery?: string,
    allowQuarrymen = false
  ): Promise<string | null> {
    const cleanTitle = stripParens(songTitle);
    const effectiveQuarrymen =
      allowQuarrymen || QUARRYMEN_ANTHOLOGY_TITLES.some((t) => normalize(cleanTitle).includes(t));
    const cacheKey = `${songTitle.toLowerCase()}|${(preferredSearchQuery ?? '').toLowerCase()}|${effectiveQuarrymen}`;

    const cached = this.officialPreviewCache.get(cacheKey);
    if (cached) return cached;

    try {
      let match: ITunesTrackDto | null = null;

      if (preferredSearchQuery) {
        const res = await searchITunes(preferredSearchQuery, 25);
        match = pickStrictBeatlesMatch(
          res.filter((r) => Boolean(r.previewUrl)),
          cleanTitle,
          preferredSearchQuery,
          effectiveQuarrymen
        );
      }

      if (!match) {
        const res = await searchITunes(`The Beatles ${cleanTitle}`, 25);
        match = pickStrictBeatlesMatch(
          res.filter((r) => Boolean(r.previewUrl)),
          cleanTitle,
          '',
          effectiveQuarrymen
        );
      }

      if (!match) {
        const res = await searchITunes(`The Beatles ${cleanTitle} Anthology`, 25);
        match = pickStrictBeatlesMatch(
          res.filter((r) => Boolean(r.previewUrl)),
          cleanTitle,
          'Anthology',
          effectiveQuarrymen
        );
      }

      if (!match && effectiveQuarrymen) {
        const res = await searchITunes(`The Quarrymen ${cleanTitle}`, 25);
        match = pickStrictBeatlesMatch(
          res.filter((r) => Boolean(r.previewUrl)),
          cleanTitle,
          'Anthology',
          true
        );
      }

      const url = match?.previewUrl ?? null;
      if (url) {
        this.officialPreviewCache.set(cacheKey, url);
      }
      return url;
    } catch {
      return null;
    }
  }
}

export const itunesMediaRepository = new ITunesMediaRepository();
