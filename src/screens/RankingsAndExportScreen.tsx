import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Music2,
  Pause,
  Play,
  Share2,
  Trophy,
  X,
} from 'lucide-react';
import { AudioPlaybackState } from '../audio/audioCoordinator';
import {
  exportPlaylistToYouTubeMusic,
  YouTubeApiError,
  YouTubeExportProgress,
  YouTubeExportResult,
} from '../data/youtubeApiExport';
import {
  buildShareableTracklist,
  buildYouTubeMusicSearchUrl,
} from '../data/youtubeExportHelper';
import {
  BeatlesEraMeta,
  CatalogSong,
  EXPORT_VERSION_META,
  ExportVersion,
  RankedSongEntry,
  RankingSession,
  SongMediaInfo,
} from '../model/beatlesModels';
import { EraPalette } from '../theme/eraThemes';
import { EraBackdropCanvas } from '../components/EraAtmosphereCanvas';
import {
  AlbumCoverArt,
  AntiqueBrassButton,
  AntiqueBrassSecondaryButton,
  BrassPlaqueCard,
} from '../components/VintageBrassComponents';

interface RankingsAndExportScreenProps {
  session: RankingSession;
  rankedEntries: RankedSongEntry[];
  activeEra: BeatlesEraMeta;
  palette: EraPalette;
  isNowhereLandEra6: boolean;
  nowhereLandMatchIndex: number;
  songMedia: Record<string, SongMediaInfo>;
  audioState: AudioPlaybackState;
  hasYouTubeToken: boolean;
  onAuthorizeYouTube: () => Promise<string>;
  onClearYouTubeToken: () => void;
  onTogglePreview: (song: CatalogSong) => void;
}

const TOP_COUNTS = [10, 25, 50] as const;
const EXPORT_VERSIONS: ExportVersion[] = [
  ExportVersion.LATEST_RELEASED,
  ExportVersion.REMASTERED,
  ExportVersion.MONO,
];

export function RankingsAndExportScreen({
  session,
  rankedEntries,
  activeEra,
  palette,
  isNowhereLandEra6,
  nowhereLandMatchIndex,
  songMedia,
  audioState,
  hasYouTubeToken,
  onAuthorizeYouTube,
  onClearYouTubeToken,
  onTogglePreview,
}: RankingsAndExportScreenProps) {
  const [topN, setTopN] = useState<number>(10);
  const [masterVersion, setMasterVersion] = useState<ExportVersion>(ExportVersion.LATEST_RELEASED);
  const [perSongVersions, setPerSongVersions] = useState<Record<string, ExportVersion>>({});
  const [playlistTitle, setPlaylistTitle] = useState<string>(
    `${session.sessionName} · Top 10`
  );
  const [privacyStatus, setPrivacyStatus] = useState<'private' | 'unlisted'>('private');
  const [titleEditedManually, setTitleEditedManually] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Real YouTube Music Data API v3 export state
  const [showConfirmExport, setShowConfirmExport] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<YouTubeExportProgress | null>(null);
  const [exportResult, setExportResult] = useState<YouTubeExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const visibleEntries = useMemo(
    () => rankedEntries.slice(0, topN),
    [rankedEntries, topN]
  );

  const effectiveTitle = titleEditedManually
    ? playlistTitle
    : `${session.sessionName} · Top ${topN}`;

  const showToast = (msg: string) => {
    setExportToast(msg);
    window.setTimeout(() => {
      setExportToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleConfirmYouTubeExport = async () => {
    setShowConfirmExport(false);
    setExportError(null);
    setExportResult(null);
    setExporting(true);
    setExportProgress({
      phase: 'creating_playlist',
      currentIndex: 0,
      totalTracks: visibleEntries.length,
      currentSongTitle: 'Authorizing with Google...',
    });

    try {
      const token = await onAuthorizeYouTube();
      const result = await exportPlaylistToYouTubeMusic({
        accessToken: token,
        playlistTitle: effectiveTitle,
        description: `Ranked with The Top of the Slide · Default Edition: ${EXPORT_VERSION_META[masterVersion].displayName} (${visibleEntries.length} tracks)`,
        privacyStatus,
        defaultVersion: masterVersion,
        perSongVersions,
        entries: visibleEntries,
        onProgress: (p) => setExportProgress(p),
      });
      setExportResult(result);
    } catch (err) {
      if (err instanceof YouTubeApiError) {
        if (err.code === 'UNAUTHORIZED') {
          onClearYouTubeToken();
        }
        setExportError(err.message);
      } else {
        setExportError(
          err instanceof Error
            ? err.message
            : 'Could not create YouTube Music playlist. Please try again.'
        );
      }
    } finally {
      setExporting(false);
    }
  };

  const handleCopyTracklist = async () => {
    const text = buildShareableTracklist(
      effectiveTitle,
      masterVersion,
      perSongVersions,
      visibleEntries
    );
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        showToast(`Copied Top ${visibleEntries.length} YouTube Music tracklist!`);
        return;
      }
    } catch {
      // Fallback below
    }
    showToast('Clipboard unavailable in this browser.');
  };

  const handleDownloadTxt = () => {
    const text = buildShareableTracklist(
      effectiveTitle,
      masterVersion,
      perSongVersions,
      visibleEntries
    );
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${effectiveTitle.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Tracklist .txt downloaded!');
  };

  const handleShareList = async () => {
    const text = buildShareableTracklist(
      effectiveTitle,
      masterVersion,
      perSongVersions,
      visibleEntries
    );
    if (navigator.share) {
      try {
        await navigator.share({ title: effectiveTitle, text });
        showToast('Tracklist shared!');
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyTracklist();
  };

  return (
    <div
      className="relative min-h-[calc(100dvh-64px)] w-full pb-28 lg:pb-12 pt-safe"
      style={{ color: palette.onBackground, fontFamily: palette.bodyFont }}
    >
      <EraBackdropCanvas
        era={activeEra}
        palette={palette}
        isNowhereLandEra6={isNowhereLandEra6}
        nowhereLandMatchIndex={nowhereLandMatchIndex}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-4 px-3.5 pt-4 sm:px-6 sm:pt-5">
        {/* Top Header + Segmented Top N */}
        <BrassPlaqueCard palette={palette} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#CFA046]" />
                <h1
                  className="text-xl sm:text-2xl font-black"
                  style={{ fontFamily: palette.displayFont }}
                >
                  Beatles Standings &amp; Export
                </h1>
              </div>
              <p className="mt-0.5 text-xs" style={{ color: palette.onSurfaceVariant }}>
                {session.completed
                  ? 'Final locked standings'
                  : `Live ELO standings · ${session.completedComparisons} votes cast`}
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-[#CFA046]/70 bg-black/15 p-1">
              {TOP_COUNTS.map((count) => {
                const selected = topN === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTopN(count)}
                    className={`min-h-[42px] rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      selected
                        ? 'bg-[#8C5F1C] text-[#FFF6E4] shadow'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    Top {count}
                  </button>
                );
              })}
            </div>
          </div>
        </BrassPlaqueCard>

        {/* Export to YouTube Music Card */}
        <BrassPlaqueCard palette={palette} emphasized className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Music2 className="h-5 w-5 text-[#CFA046]" />
              <h2
                className="text-base sm:text-lg font-black"
                style={{ fontFamily: palette.displayFont }}
              >
                Export to YouTube Music
              </h2>
            </div>
            <span className="rounded-md bg-[#1A130D] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F6DC92]">
              Official Audio-Only Topic Matching
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="playlist-name-input"
                className="block text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.onSurfaceVariant }}
              >
                Playlist Title
              </label>
              <input
                id="playlist-name-input"
                type="text"
                value={effectiveTitle}
                onChange={(e) => {
                  setTitleEditedManually(true);
                  setPlaylistTitle(e.target.value);
                }}
                className="mt-1 min-h-[44px] w-full rounded-lg border border-[#CFA046]/70 bg-white/95 px-3 py-2 text-xs font-bold text-[#141414] outline-none focus:border-[#8C5F1C]"
              />
            </div>

            <div>
              <span
                className="block text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: palette.onSurfaceVariant }}
              >
                Master Beatles Edition
              </span>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {EXPORT_VERSIONS.map((v) => {
                  const selected = masterVersion === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setMasterVersion(v);
                        setPerSongVersions({});
                      }}
                      className={`min-h-[44px] rounded-lg border px-2 py-2 text-[11px] font-extrabold transition cursor-pointer ${
                        selected
                          ? 'border-[#F6DC92] bg-[#8C5F1C] text-[#FFF6E4]'
                          : 'border-[#CFA046]/50 opacity-85 hover:opacity-100'
                      }`}
                    >
                      {EXPORT_VERSION_META[v].shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px]" style={{ color: palette.onSurfaceVariant }}>
                {EXPORT_VERSION_META[masterVersion].description}
              </p>
            </div>
          </div>

          {/* Privacy selector */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold" style={{ color: palette.onSurfaceVariant }}>
              Playlist Visibility:
            </span>
            {(['private', 'unlisted'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPrivacyStatus(p)}
                className={`min-h-[38px] rounded-lg border px-3 text-xs font-bold capitalize transition cursor-pointer ${
                  privacyStatus === p
                    ? 'border-[#F6DC92] bg-[#8C5F1C] text-[#FFF6E4]'
                    : 'border-[#CFA046]/50 opacity-80 hover:opacity-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Primary Real YouTube Music Playlist Creation CTA */}
          <div className="mt-4 flex flex-col gap-2.5">
            <AntiqueBrassButton
              text={
                exporting
                  ? `Exporting ${exportProgress?.currentIndex ?? 0}/${exportProgress?.totalTracks ?? visibleEntries.length}...`
                  : hasYouTubeToken
                    ? `CREATE YOUTUBE MUSIC PLAYLIST (TOP ${visibleEntries.length})`
                    : `SIGN IN & EXPORT TO YOUTUBE MUSIC (TOP ${visibleEntries.length})`
              }
              icon={
                exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Music2 className="h-4 w-4" />
                )
              }
              disabled={exporting || visibleEntries.length === 0}
              onClick={() => setShowConfirmExport(true)}
              className="w-full"
            />

            <div className="flex flex-wrap gap-2">
              <AntiqueBrassSecondaryButton
                text="Copy Tracklist"
                icon={<Copy className="h-3.5 w-3.5" />}
                onClick={handleCopyTracklist}
                className="flex-1 min-w-[130px]"
              />
              <AntiqueBrassSecondaryButton
                text="Download .txt"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={handleDownloadTxt}
                className="flex-1 min-w-[130px]"
              />
              <AntiqueBrassSecondaryButton
                text="Share"
                icon={<Share2 className="h-3.5 w-3.5" />}
                onClick={handleShareList}
                className="flex-1 min-w-[110px]"
              />
            </div>
          </div>

          {/* Live Export Progress */}
          {exporting && exportProgress && (
            <div className="mt-3 rounded-xl border border-[#CFA046] bg-[#1A130D]/95 p-3.5 text-[#FFF6E4]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="truncate text-[#F6DC92]">{exportProgress.currentSongTitle}</span>
                <span className="shrink-0 ml-2">
                  {exportProgress.currentIndex}/{exportProgress.totalTracks}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8C5F1C] via-[#CFA046] to-[#F6DC92] transition-all duration-200"
                  style={{
                    width: `${Math.max(
                      6,
                      Math.round(
                        (exportProgress.currentIndex / Math.max(1, exportProgress.totalTracks)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Export Error */}
          {exportError && (
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-[#FF8F8F]/70 bg-[#3B1018] p-3.5 text-xs text-[#FFE5E5]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8F8F]" />
              <p className="font-semibold">{exportError}</p>
            </div>
          )}

          {/* Export Success Result Card */}
          {exportResult && (
            <div className="mt-3 rounded-xl border-2 border-[#CFA046] bg-[#142519] p-4 text-[#FFF6E4]">
              <div className="flex items-center gap-2 text-sm font-black text-[#8FF5A8]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Playlist Created! {exportResult.addedCount} of {exportResult.totalRequested} Official Tracks Matched
                </span>
              </div>
              {exportResult.skippedTitles.length > 0 && (
                <p className="mt-1.5 text-xs text-[#FFF6E4]/80">
                  Skipped ({exportResult.skippedTitles.length}):{' '}
                  {exportResult.skippedTitles.join(', ')}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={exportResult.youtubeMusicUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#F6DF9C] to-[#C89436] px-4 text-xs font-black text-[#1B1209] shadow hover:brightness-105"
                >
                  <span>Open in YouTube Music</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={exportResult.playlistUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CFA046] bg-[#1A130D] px-4 text-xs font-bold text-[#F6DC92] hover:brightness-110"
                >
                  <span>Open on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          )}

          {exportToast && (
            <div className="mt-2.5 flex items-center justify-center gap-1.5 rounded-lg bg-[#1A130D] px-3 py-2 text-xs font-bold text-[#F6DC92]">
              <Check className="h-3.5 w-3.5" />
              <span>{exportToast}</span>
            </div>
          )}
        </BrassPlaqueCard>

        {/* Ranked Song Rows */}
        <div className="flex flex-col gap-2.5">
          {visibleEntries.map((entry) => {
            const songVersion = perSongVersions[entry.song.id] ?? masterVersion;
            const media = songMedia[entry.song.id];
            const isPlayingThis =
              audioState.activeSongId === entry.song.id && audioState.isPlaying;
            const isLoadingThis =
              audioState.activeSongId === entry.song.id && audioState.isLoading;

            const rankStyle =
              entry.rank === 1
                ? 'bg-[#F6DC92] text-[#1B1209] border-[#8C5F1C]'
                : entry.rank === 2
                  ? 'bg-[#E2E5E9] text-[#1B1209] border-[#7B848E]'
                  : entry.rank === 3
                    ? 'bg-[#D9A066] text-[#1B1209] border-[#7A4A1D]'
                    : 'bg-[#1A130D]/90 text-[#F6DC92] border-[#CFA046]/60';

            return (
              <BrassPlaqueCard
                key={entry.song.id}
                palette={palette}
                emphasized={entry.rank <= 3}
                className="p-3"
              >
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-xs font-black ${rankStyle}`}
                    >
                      #{entry.rank}
                    </div>

                    <div className="shrink-0 overflow-hidden rounded-lg border border-[#CFA046]/60">
                      <AlbumCoverArt
                        song={entry.song}
                        artworkUrl={media?.artworkUrl}
                        sizeClass="w-12 h-12"
                        compact
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="truncate text-sm font-black"
                          style={{ fontFamily: palette.displayFont }}
                        >
                          {entry.song.title}
                        </span>
                        {entry.standing.hallOfChampions && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#1A130D] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#F6DC92]">
                            <Trophy className="h-2.5 w-2.5" />
                            Hall
                          </span>
                        )}
                        {entry.savedInNowhereLandVault && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-[#0E1E38] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[#AAD0FF]">
                            <Lock className="h-2.5 w-2.5" />
                            Vault
                          </span>
                        )}
                      </div>
                      <div
                        className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] font-semibold"
                        style={{ color: palette.onSurfaceVariant }}
                      >
                        <span className="truncate">{entry.song.album}</span>
                        <span>({entry.song.year})</span>
                        <span>•</span>
                        <span>{entry.standing.rating} pts</span>
                        <span>•</span>
                        <span>
                          {entry.standing.wins}W–{entry.standing.losses}L
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Per-song Edition + Sample + YouTube Music Link */}
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <div className="inline-flex rounded-lg border border-[#CFA046]/45 p-0.5">
                      {EXPORT_VERSIONS.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() =>
                            setPerSongVersions((prev) => ({
                              ...prev,
                              [entry.song.id]: v,
                            }))
                          }
                          className={`min-h-[36px] rounded-md px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
                            songVersion === v
                              ? 'bg-[#8C5F1C] text-[#FFF6E4]'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                        >
                          {EXPORT_VERSION_META[v].shortLabel}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePreview(entry.song)}
                      aria-label={`Play 30s preview of ${entry.song.title}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#CFA046]/70 bg-[#1A130D]/90 text-[#F6DC92] hover:brightness-110 cursor-pointer"
                    >
                      {isLoadingThis ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : isPlayingThis ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </button>

                    <a
                      href={buildYouTubeMusicSearchUrl(entry, songVersion)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1 rounded-lg border border-[#CFA046]/80 bg-[#8C5F1C] px-3 text-[11px] font-bold text-[#FFF6E4] hover:brightness-110"
                    >
                      <span>YT Music</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </BrassPlaqueCard>
            );
          })}
        </div>
      </div>

      {/* Explicit Confirmation Modal before creating a YouTube Music Playlist */}
      {showConfirmExport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border-2 border-[#CFA046] bg-[#1A130D] p-5 text-[#FFF6E4] shadow-2xl animate-card-rise">
            <button
              type="button"
              onClick={() => setShowConfirmExport(false)}
              aria-label="Cancel playlist export"
              className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#F6DC92] hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 pr-8">
              <Music2 className="h-6 w-6 text-[#F6DC92]" />
              <h3
                className="text-lg font-black text-[#F6DC92]"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                Create YouTube Music Playlist?
              </h3>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#FFF6E4]/88">
              This will create a new <strong className="text-[#F6DC92]">{privacyStatus}</strong> playlist named{' '}
              <strong className="text-white">&ldquo;{effectiveTitle}&rdquo;</strong> on your YouTube account and add up to{' '}
              <strong className="text-[#F6DC92]">{visibleEntries.length}</strong> official audio-only Beatles tracks ({EXPORT_VERSION_META[masterVersion].displayName}).
            </p>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <AntiqueBrassSecondaryButton
                text="Cancel"
                onClick={() => setShowConfirmExport(false)}
                className="flex-1"
              />
              <AntiqueBrassButton
                text="Create Playlist"
                icon={<Music2 className="h-4 w-4" />}
                onClick={() => {
                  void handleConfirmYouTubeExport();
                }}
                className="flex-1"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
