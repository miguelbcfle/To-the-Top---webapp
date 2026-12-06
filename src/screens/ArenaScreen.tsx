import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  FolderOpen,
  Loader2,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { AudioPlaybackState } from '../audio/audioCoordinator';
import { findSongById } from '../data/beatlesCatalogData';
import { MAX_VAULT_SLOTS, NOWHERE_LAND_MAX_MATCHES } from '../domain/rankingEngine';
import {
  BEATLES_ERAS,
  BeatlesEraId,
  BeatlesEraMeta,
  CATALOG_GROUP_META,
  CatalogSong,
  getSessionProgressFraction,
  RankedSongEntry,
  RankingSession,
  SongMediaInfo,
} from '../model/beatlesModels';
import { EraPalette } from '../theme/eraThemes';
import { EraBackdropCanvas } from '../components/EraAtmosphereCanvas';
import {
  AlbumCoverArt,
  AntiqueBrassButton,
  BrassPlaqueCard,
  NowhereLandVaultEmblem,
} from '../components/VintageBrassComponents';

interface ArenaScreenProps {
  session: RankingSession;
  activeEra: BeatlesEraMeta;
  palette: EraPalette;
  isNowhereLandEra6: boolean;
  nowhereLandMatchIndex: number;
  champion: CatalogSong | null;
  challenger: CatalogSong | null;
  songMedia: Record<string, SongMediaInfo>;
  audioState: AudioPlaybackState;
  canUndo: boolean;
  statusBanner: string | null;
  vaultLockedSongIdsForMatchup: Set<string>;
  topEntry: RankedSongEntry | null;
  onVote: (winnerId: string) => void;
  onUndo: () => void;
  onTogglePreview: (song: CatalogSong) => void;
  onRequestVaultSave: (songId: string) => void;
  onRemoveFromVault: (songId: string) => void;
  onSetPhaseOverride: (eraNumber: number) => void;
  onOpenSetup: () => void;
  onOpenRankings: () => void;
}

function SongDuelCard({
  song,
  roleLabel,
  isChampion,
  streak,
  isHallOfChampions,
  isNowhereLandEra6,
  media,
  audioState,
  palette,
  vaultCount,
  isVaultLockedForMatchup,
  isSelectedPulse,
  onTogglePreview,
  onVaultClick,
  onVoteClick,
}: {
  song: CatalogSong;
  roleLabel: string;
  isChampion: boolean;
  streak: number;
  isHallOfChampions: boolean;
  isNowhereLandEra6: boolean;
  media?: SongMediaInfo;
  audioState: AudioPlaybackState;
  palette: EraPalette;
  vaultCount: number;
  isVaultLockedForMatchup: boolean;
  isSelectedPulse: boolean;
  onTogglePreview: () => void;
  onVaultClick: () => void;
  onVoteClick: () => void;
}) {
  const isPlayingThis = audioState.activeSongId === song.id && audioState.isPlaying;
  const isLoadingThis = audioState.activeSongId === song.id && audioState.isLoading;
  const playProgress = audioState.activeSongId === song.id ? audioState.progress : 0;

  return (
    <BrassPlaqueCard
      palette={palette}
      emphasized={isChampion || isSelectedPulse}
      className={`flex flex-col justify-between p-4 sm:p-5 transition-all duration-200 ${
        isSelectedPulse ? 'scale-[1.015] ring-2 ring-[#F6DC92]' : ''
      }`}
    >
      <div>
        {/* Top role + streak row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em]"
            style={{
              backgroundColor: isChampion ? palette.primary : palette.surfaceVariant,
              color: isChampion ? palette.onPrimary : palette.onSurfaceVariant,
            }}
          >
            {isChampion && <Crown className="h-3 w-3" />}
            {roleLabel}
          </span>

          {/* Strictly NO streak flames or Hall of Champions badges in Era 6 Nowhere Land */}
          {!isNowhereLandEra6 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {isChampion && streak >= 2 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#C43434] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  <Flame className="h-3 w-3" />
                  {streak} Win Streak
                </span>
              )}
              {isHallOfChampions && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#CFA046] bg-[#1A130D] px-2 py-0.5 text-[10px] font-bold text-[#F6DC92]">
                  <Trophy className="h-3 w-3" />
                  Hall
                </span>
              )}
            </div>
          )}
        </div>

        {/* Cover art + song details */}
        <div className="mt-3.5 flex items-start gap-3.5">
          <div className="shrink-0 overflow-hidden rounded-xl border-2 border-[#CFA046]/80 shadow-md">
            <AlbumCoverArt
              song={song}
              artworkUrl={media?.artworkUrl}
              sizeClass="w-24 h-24 sm:w-28 sm:h-28"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              className="text-lg sm:text-xl font-black leading-snug break-words"
              style={{ fontFamily: palette.displayFont, color: palette.onSurface }}
            >
              {song.title}
            </h2>
            <p
              className="mt-1 text-xs sm:text-sm font-semibold leading-snug"
              style={{ color: palette.onSurfaceVariant }}
            >
              {song.album}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span
                className="rounded-md px-2 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: palette.surfaceVariant,
                  color: palette.onSurface,
                }}
              >
                {song.year}
              </span>
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                style={{
                  backgroundColor: palette.primaryContainer,
                  color: palette.onPrimaryContainer,
                }}
              >
                {CATALOG_GROUP_META[song.catalogGroup].displayName}
              </span>
            </div>
          </div>
        </div>

        {/* Preview & Vault buttons */}
        <div className="mt-4 flex items-center gap-2">
          <div className="flex-1 overflow-hidden rounded-xl border border-[#CFA046]/70">
            <button
              type="button"
              onClick={onTogglePreview}
              className="flex min-h-[45px] w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold tracking-wide transition hover:brightness-110 cursor-pointer"
              style={{
                backgroundColor: isPlayingThis ? '#8C5F1C' : palette.surfaceVariant,
                color: isPlayingThis ? '#FFF6E4' : palette.onSurface,
              }}
            >
              {isLoadingThis ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading 30s...</span>
                </>
              ) : isPlayingThis ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>Pause Sample</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Sample 30s</span>
                </>
              )}
            </button>
            <div className="h-[3px] w-full bg-[#8C5F1C]/20">
              <div
                className="h-full bg-[#CFA046] transition-[width] duration-100"
                style={{
                  width: `${isPlayingThis ? Math.round(playProgress * 100) : isLoadingThis ? 18 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Vault button strictly hidden in Era 6 Nowhere Land */}
          {!isNowhereLandEra6 && (
            <button
              type="button"
              disabled={isVaultLockedForMatchup}
              onClick={onVaultClick}
              className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl border border-[#CFA046] bg-[#1A130D]/92 px-3.5 text-xs font-bold text-[#F6DC92] transition hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              title={
                isVaultLockedForMatchup
                  ? 'Vault sealed for this song during this matchup'
                  : 'Save to Nowhere Land Vault'
              }
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{isVaultLockedForMatchup ? 'Sealed' : `Vault ${vaultCount}/${MAX_VAULT_SLOTS}`}</span>
            </button>
          )}
        </div>
      </div>

      {/* Primary riveted brass vote CTA */}
      <div className="mt-4">
        <AntiqueBrassButton
          text="I PREFER THIS SONG"
          onClick={onVoteClick}
          className="w-full"
        />
      </div>
    </BrassPlaqueCard>
  );
}

export function ArenaScreen({
  session,
  activeEra,
  palette,
  isNowhereLandEra6,
  nowhereLandMatchIndex,
  champion,
  challenger,
  songMedia,
  audioState,
  canUndo,
  statusBanner,
  vaultLockedSongIdsForMatchup,
  topEntry,
  onVote,
  onUndo,
  onTogglePreview,
  onRequestVaultSave,
  onRemoveFromVault,
  onSetPhaseOverride,
  onOpenSetup,
  onOpenRankings,
}: ArenaScreenProps) {
  const [vaultExpanded, setVaultExpanded] = useState(false);
  const [pulsingWinnerId, setPulsingWinnerId] = useState<string | null>(null);

  const progressFraction = getSessionProgressFraction(session);
  const progressPct = session.completed ? 100 : Math.round(progressFraction * 100);

  const era6CurrentMatch = Math.min(NOWHERE_LAND_MAX_MATCHES, nowhereLandMatchIndex + 1);
  const era6TotalMatches = Math.min(
    NOWHERE_LAND_MAX_MATCHES,
    Math.max(1, session.remainingQueueIds.length + (champion && challenger ? 1 : 0) + nowhereLandMatchIndex)
  );
  const era6ProgressPct = session.completed
    ? 100
    : Math.round((nowhereLandMatchIndex / Math.max(1, era6TotalMatches)) * 100);

  const handleVote = (winnerId: string) => {
    setPulsingWinnerId(winnerId);
    window.setTimeout(() => {
      setPulsingWinnerId(null);
      onVote(winnerId);
    }, 150);
  };

  const isWhiteAlbum = !isNowhereLandEra6 && activeEra.id === BeatlesEraId.ERA_4_WHITE_ALBUM;
  const serialNumber = `No. ${String(100000 + session.completedComparisons).padStart(7, '0')}`;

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

      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-3.5 px-3.5 pt-4 sm:px-6 sm:pt-5">
        {/* Top Era Header */}
        <BrassPlaqueCard palette={palette} className="p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.12em]"
                  style={{
                    backgroundColor: isNowhereLandEra6 ? '#FFE600' : palette.primary,
                    color: isNowhereLandEra6 ? '#080E12' : palette.onPrimary,
                  }}
                >
                  {isNowhereLandEra6 ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      ERA 6 · NOWHERE LAND
                    </>
                  ) : (
                    `PHASE ${activeEra.number} · ${activeEra.title.toUpperCase()}`
                  )}
                </span>

                {isWhiteAlbum && (
                  <span className="font-mono text-xs font-bold tracking-widest text-[#555555]">
                    {serialNumber}
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-semibold">
                <span style={{ color: palette.onSurface }}>{session.sessionName}</span>
                <span style={{ color: palette.onSurfaceVariant }}>•</span>
                <span style={{ color: palette.onSurfaceVariant }}>
                  {isNowhereLandEra6
                    ? `Match ${era6CurrentMatch} of ${era6TotalMatches} · Top 10 Finale`
                    : `${activeEra.years} · ${activeEra.subtitle}`}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {canUndo && !session.completed && (
                <button
                  type="button"
                  onClick={onUndo}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CFA046] bg-[#1A130D]/90 px-3 text-xs font-bold text-[#F6DC92] hover:brightness-110 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Undo</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSetup}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CFA046]/80 px-3 text-xs font-bold transition hover:brightness-105 cursor-pointer"
                style={{
                  backgroundColor: palette.surfaceVariant,
                  color: palette.onSurface,
                }}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Runs</span>
              </button>
            </div>
          </div>

          {/* Progress Rail */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
              <span style={{ color: palette.onSurfaceVariant }}>
                {isNowhereLandEra6
                  ? `Nowhere Land Finale · ${era6ProgressPct}%`
                  : `Slide Progress · ${progressPct}%`}
              </span>
              <span style={{ color: palette.onSurfaceVariant }}>
                {isNowhereLandEra6
                  ? `Pure Head-to-Head · No Vault · No Streaks`
                  : `Votes: ${session.completedComparisons} · Queue: ${session.remainingQueueIds.length}`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/15">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(3, isNowhereLandEra6 ? era6ProgressPct : progressPct)}%`,
                  background: isNowhereLandEra6
                    ? 'linear-gradient(90deg, #FFE600, #76FF03, #00E5FF)'
                    : 'linear-gradient(90deg, #8C5F1C, #CFA046, #F6DC92)',
                }}
              />
            </div>
          </div>

          {/* Era Cosmetic Override Switcher — Strictly hidden in Era 6 */}
          {!isNowhereLandEra6 && !session.completed && (
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => onSetPhaseOverride(0)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  session.phaseOverride === 0
                    ? 'bg-[#8C5F1C] text-[#FFF6E4]'
                    : 'border border-[#CFA046]/45 opacity-80 hover:opacity-100'
                }`}
              >
                Auto Era
              </button>
              {BEATLES_ERAS.map((era) => {
                const selected = session.phaseOverride === era.number;
                return (
                  <button
                    key={era.id}
                    type="button"
                    onClick={() => onSetPhaseOverride(era.number)}
                    className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                      selected
                        ? 'bg-[#8C5F1C] text-[#FFF6E4]'
                        : 'border border-[#CFA046]/45 opacity-80 hover:opacity-100'
                    }`}
                  >
                    Era {era.number}
                  </button>
                );
              })}
            </div>
          )}
        </BrassPlaqueCard>

        {/* Collapsible Inline Nowhere Land Vault Dock — Strictly hidden in Era 6 */}
        {!isNowhereLandEra6 && !session.completed && (
          <BrassPlaqueCard palette={palette} className="overflow-hidden">
            <button
              type="button"
              onClick={() => setVaultExpanded((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <NowhereLandVaultEmblem size={30} />
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider">
                    Nowhere Land Vault ({session.nowhereLandVaultSongIds.length}/{MAX_VAULT_SLOTS})
                  </div>
                  <div className="text-[11px]" style={{ color: palette.onSurfaceVariant }}>
                    Shelter up to 4 favorites to revisit in a future era
                  </div>
                </div>
              </div>
              {vaultExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" />
              )}
            </button>

            {vaultExpanded && (
              <div className="grid grid-cols-2 gap-2 border-t border-[#CFA046]/35 p-3 sm:grid-cols-4">
                {Array.from({ length: MAX_VAULT_SLOTS }).map((_, slotIdx) => {
                  const songId = session.nowhereLandVaultSongIds[slotIdx];
                  const song = songId ? findSongById(songId) : undefined;
                  if (!song) {
                    return (
                      <div
                        key={`empty-${slotIdx}`}
                        className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#CFA046]/45 px-2 py-3 text-center opacity-70"
                      >
                        <Lock className="h-4 w-4 text-[#CFA046]" />
                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wider">
                          Slot {slotIdx + 1} Open
                        </span>
                      </div>
                    );
                  }

                  const m = songMedia[song.id];
                  return (
                    <div
                      key={song.id}
                      className="flex items-center gap-2 rounded-lg border border-[#CFA046]/70 bg-[#1A130D]/90 p-2 text-[#FFF6E4]"
                    >
                      <div className="shrink-0 overflow-hidden rounded-md">
                        <AlbumCoverArt song={song} artworkUrl={m?.artworkUrl} sizeClass="w-10 h-10" compact />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold">{song.title}</div>
                        <div className="truncate text-[10px] text-[#F6DC92]/80">{song.year}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveFromVault(song.id)}
                        aria-label={`Release ${song.title} from vault`}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-[#F6DC92] hover:bg-[#9E1C22] hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </BrassPlaqueCard>
        )}

        {/* Status Banner */}
        {statusBanner && !isNowhereLandEra6 && (
          <div className="rounded-xl border border-[#CFA046] bg-[#1A130D]/92 px-4 py-2.5 text-center text-xs font-bold text-[#F6DC92] shadow-md">
            {statusBanner}
          </div>
        )}

        {/* Completed Hero OR Active Head-to-Head Duel */}
        {session.completed ? (
          <BrassPlaqueCard palette={palette} emphasized className="p-6 text-center">
            <div className="mx-auto flex max-w-md flex-col items-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#CFA046] bg-[#1A130D] px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest text-[#F6DC92]">
                <Trophy className="h-3.5 w-3.5" />
                <span>Slide Complete · Final Standings Locked</span>
              </div>

              <h2
                className="mt-4 text-3xl font-black"
                style={{ fontFamily: palette.displayFont }}
              >
                Your #1 Beatles Track
              </h2>

              {topEntry && (
                <div className="mt-4 flex flex-col items-center">
                  <div className="overflow-hidden rounded-2xl border-2 border-[#CFA046] shadow-xl">
                    <AlbumCoverArt
                      song={topEntry.song}
                      artworkUrl={songMedia[topEntry.song.id]?.artworkUrl}
                      sizeClass="w-36 h-36"
                    />
                  </div>
                  <h3
                    className="mt-3 text-2xl font-black"
                    style={{ fontFamily: palette.displayFont }}
                  >
                    {topEntry.song.title}
                  </h3>
                  <p className="text-sm font-semibold" style={{ color: palette.onSurfaceVariant }}>
                    {topEntry.song.album} ({topEntry.song.year}) · {topEntry.standing.rating} pts
                  </p>
                </div>
              )}

              <div className="mt-5 flex flex-wrap justify-center gap-3 text-xs font-bold">
                <span className="rounded-lg border border-[#CFA046]/60 px-3 py-1.5">
                  {session.completedComparisons} Total Votes
                </span>
                <span className="rounded-lg border border-[#CFA046]/60 px-3 py-1.5">
                  {session.unlockedBadgeIds.length}/22 Brass Badges
                </span>
              </div>

              <div className="mt-6 w-full">
                <AntiqueBrassButton
                  text="VIEW FINAL RANKINGS & EXPORT"
                  icon={<Trophy className="h-4 w-4" />}
                  onClick={onOpenRankings}
                  className="w-full"
                />
              </div>
            </div>
          </BrassPlaqueCard>
        ) : champion && challenger ? (
          <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_auto_1fr] md:gap-4">
            <SongDuelCard
              song={champion}
              roleLabel={isNowhereLandEra6 ? 'FINALE CONTENDER A' : 'REIGNING CHAMPION'}
              isChampion
              streak={session.currentStreak}
              isHallOfChampions={Boolean(session.songScores[champion.id]?.hallOfChampions)}
              isNowhereLandEra6={isNowhereLandEra6}
              media={songMedia[champion.id]}
              audioState={audioState}
              palette={palette}
              vaultCount={session.nowhereLandVaultSongIds.length}
              isVaultLockedForMatchup={vaultLockedSongIdsForMatchup.has(champion.id)}
              isSelectedPulse={pulsingWinnerId === champion.id}
              onTogglePreview={() => onTogglePreview(champion)}
              onVaultClick={() => onRequestVaultSave(champion.id)}
              onVoteClick={() => handleVote(champion.id)}
            />

            {/* Brass VS Medallion */}
            <div className="flex items-center justify-center py-0.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#F6DC92] bg-gradient-to-b from-[#3A240E] to-[#1A130D] text-sm font-black tracking-widest text-[#F6DC92] shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
                VS
              </div>
            </div>

            <SongDuelCard
              song={challenger}
              roleLabel={isNowhereLandEra6 ? 'FINALE CONTENDER B' : 'CHALLENGER'}
              isChampion={false}
              streak={0}
              isHallOfChampions={Boolean(session.songScores[challenger.id]?.hallOfChampions)}
              isNowhereLandEra6={isNowhereLandEra6}
              media={songMedia[challenger.id]}
              audioState={audioState}
              palette={palette}
              vaultCount={session.nowhereLandVaultSongIds.length}
              isVaultLockedForMatchup={vaultLockedSongIdsForMatchup.has(challenger.id)}
              isSelectedPulse={pulsingWinnerId === challenger.id}
              onTogglePreview={() => onTogglePreview(challenger)}
              onVaultClick={() => onRequestVaultSave(challenger.id)}
              onVoteClick={() => handleVote(challenger.id)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
