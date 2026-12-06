import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Download,
  Loader2,
  Lock,
  Play,
  Share2,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AudioPlaybackState } from '../audio/audioCoordinator';
import { findSongById } from '../data/beatlesCatalogData';
import { downloadBadgeCardPng, shareBadgeCard } from '../data/youtubeExportHelper';
import {
  ALL_AUDIO_SLOTS,
  ALL_BADGES,
  AudioSlotSpec,
  BADGE_CATEGORY_TITLES,
  BadgeCategory,
  BadgeDef,
  formatAudioWindow,
} from '../domain/badgeManager';
import { MAX_VAULT_SLOTS } from '../domain/rankingEngine';
import {
  BeatlesEraMeta,
  CatalogSong,
  RankingSession,
  SongMediaInfo,
} from '../model/beatlesModels';
import { EraPalette } from '../theme/eraThemes';
import { EraBackdropCanvas } from '../components/EraAtmosphereCanvas';
import {
  AlbumCoverArt,
  AntiqueBrassSecondaryButton,
  BadgeEmblemArt,
  BrassPlaqueCard,
  NowhereLandVaultEmblem,
  VintageAudioStatusBar,
} from '../components/VintageBrassComponents';

interface VaultAndBadgesScreenProps {
  session: RankingSession;
  activeEra: BeatlesEraMeta;
  palette: EraPalette;
  isNowhereLandEra6: boolean;
  nowhereLandMatchIndex: number;
  songMedia: Record<string, SongMediaInfo>;
  audioState: AudioPlaybackState;
  onToggleSongPreview: (song: CatalogSong) => void;
  onRemoveFromVault: (songId: string) => void;
  onPlayAudioSlot: (slot: AudioSlotSpec) => void;
  onPlayBadgeAudio: (badge: BadgeDef) => void;
  onStopAudio: () => void;
}

type SubTab = 'VAULT' | 'BADGES' | 'AUDIO';

const BADGE_CATEGORY_ORDER: BadgeCategory[] = [
  BadgeCategory.FOUR_WIN_POOL,
  BadgeCategory.TEN_WIN_POOL,
  BadgeCategory.FIFTEEN_WIN_POOL,
  BadgeCategory.TWENTY_WIN_PEAK,
  BadgeCategory.STREAK_BREAKER_POOL,
  BadgeCategory.NOWHERE_LAND_VAULT_POOL,
];

function MedallionInspectDialog({
  badge,
  audioState,
  onReplay,
  onSkip,
  onClose,
}: {
  badge: BadgeDef;
  audioState: AudioPlaybackState;
  onReplay: () => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const isAudioForThis = audioState.activeSlotKey === badge.audioSlotKey;

  useEffect(() => {
    onReplay();
    return () => {
      onSkip();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badge.id]);

  const handleDownload = async () => {
    try {
      const msg = await downloadBadgeCardPng(
        badge,
        BADGE_CATEGORY_TITLES[badge.category],
        badge.badgeName
      );
      setToast(msg);
    } catch {
      setToast('Unable to export PNG.');
    }
  };

  const handleShare = async () => {
    try {
      const msg = await shareBadgeCard(
        badge,
        BADGE_CATEGORY_TITLES[badge.category],
        badge.badgeName
      );
      setToast(msg);
    } catch {
      setToast('Could not share badge.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92dvh] w-full max-w-md flex-col items-center overflow-y-auto rounded-2xl border-2 border-[#CFA046] bg-[#1B130B] p-5 text-center text-[#FFF6E4] shadow-2xl animate-card-rise">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close medallion viewer"
          className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFA046]/60 bg-white/5 text-[#F6DC92] hover:bg-white/15 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="rounded-full border border-[#CFA046]/70 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F6DC92]">
          {BADGE_CATEGORY_TITLES[badge.category]}
        </span>

        <div className="my-4 animate-badge-spring">
          <BadgeEmblemArt badge={badge} size={206} />
        </div>

        <h2
          className="text-xl font-black text-[#F6DC92]"
          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
        >
          {badge.badgeName}
        </h2>
        <p className="mt-1 text-xs text-[#FFF6E4]/80">{badge.triggerSummary}</p>

        <p className="mt-3 rounded-xl border border-[#CFA046]/45 bg-black/30 px-3.5 py-2.5 text-sm font-semibold italic text-[#FFF6E4]">
          &ldquo;{badge.phrase}&rdquo;
        </p>

        <div className="mt-4 w-full">
          <VintageAudioStatusBar
            label={`${badge.previewSongTitle} · ${formatAudioWindow(badge.sampleStartMs, badge.sampleDurationMs)}`}
            isPlaying={isAudioForThis && audioState.isPlaying}
            isLoading={isAudioForThis && audioState.isLoading}
            progress={isAudioForThis ? audioState.progress : 0}
            autoplayBlocked={isAudioForThis && audioState.autoplayBlocked}
            onSkip={onSkip}
            onReplay={onReplay}
          />
        </div>

        <div className="mt-3 flex w-full gap-2">
          <AntiqueBrassSecondaryButton
            text="Save Card PNG"
            icon={<Download className="h-3.5 w-3.5" />}
            onClick={handleDownload}
            className="flex-1"
          />
          <AntiqueBrassSecondaryButton
            text="Share"
            icon={<Share2 className="h-3.5 w-3.5" />}
            onClick={handleShare}
            className="flex-1"
          />
        </div>

        {toast && <p className="mt-2 text-xs font-bold text-[#F6DC92]">{toast}</p>}
      </div>
    </div>
  );
}

export function VaultAndBadgesScreen({
  session,
  activeEra,
  palette,
  isNowhereLandEra6,
  nowhereLandMatchIndex,
  songMedia,
  audioState,
  onToggleSongPreview,
  onRemoveFromVault,
  onPlayAudioSlot,
  onPlayBadgeAudio,
  onStopAudio,
}: VaultAndBadgesScreenProps) {
  const [subTab, setSubTab] = useState<SubTab>('BADGES');
  const [inspectingBadge, setInspectingBadge] = useState<BadgeDef | null>(null);

  const unlockedSet = useMemo(
    () => new Set(session.unlockedBadgeIds),
    [session.unlockedBadgeIds]
  );

  const audioGroups = useMemo(() => {
    const map = new Map<string, AudioSlotSpec[]>();
    for (const slot of ALL_AUDIO_SLOTS) {
      const list = map.get(slot.group) ?? [];
      list.push(slot);
      map.set(slot.group, list);
    }
    return Array.from(map.entries());
  }, []);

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
        {/* Header & 3 Sub-Tabs */}
        <BrassPlaqueCard palette={palette} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <NowhereLandVaultEmblem size={38} />
              <div>
                <h1
                  className="text-xl sm:text-2xl font-black"
                  style={{ fontFamily: palette.displayFont }}
                >
                  Vault, Brass Badges &amp; Audio
                </h1>
                <p className="text-xs" style={{ color: palette.onSurfaceVariant }}>
                  Collect all 22 engraved Beatles brass medallions &amp; audition 28 official clips
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-1.5 rounded-xl border border-[#CFA046]/65 bg-black/15 p-1">
            <button
              type="button"
              onClick={() => setSubTab('VAULT')}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                subTab === 'VAULT'
                  ? 'bg-[#8C5F1C] text-[#FFF6E4] shadow'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Vault ({session.nowhereLandVaultSongIds.length}/{MAX_VAULT_SLOTS})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('BADGES')}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                subTab === 'BADGES'
                  ? 'bg-[#8C5F1C] text-[#FFF6E4] shadow'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>Badges ({unlockedSet.size}/{ALL_BADGES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('AUDIO')}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition cursor-pointer ${
                subTab === 'AUDIO'
                  ? 'bg-[#8C5F1C] text-[#FFF6E4] shadow'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Audio ({ALL_AUDIO_SLOTS.length})</span>
            </button>
          </div>
        </BrassPlaqueCard>

        {/* TAB 1: NOWHERE LAND VAULT */}
        {subTab === 'VAULT' && (
          <div className="flex flex-col gap-3">
            <BrassPlaqueCard palette={palette} className="p-4">
              <div className="text-sm font-black">
                {isNowhereLandEra6
                  ? 'Vault Sealed During Nowhere Land Finale'
                  : session.completed
                    ? 'Run Completed'
                    : `Nowhere Land Vault (${session.nowhereLandVaultSongIds.length}/${MAX_VAULT_SLOTS} Slots Used)`}
              </div>
              <p className="mt-1 text-xs" style={{ color: palette.onSurfaceVariant }}>
                {isNowhereLandEra6
                  ? 'All vaulted tracks have been released into the Surprise Hidden Era 6 Top 10 Finale.'
                  : 'Save songs during duels by passing the Beatles Trivia Lock. Release any sheltered song back into the queue anytime.'}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Array.from({ length: MAX_VAULT_SLOTS }).map((_, idx) => {
                  const songId = session.nowhereLandVaultSongIds[idx];
                  const song = songId ? findSongById(songId) : undefined;
                  if (!song) {
                    return (
                      <div
                        key={`vault-empty-${idx}`}
                        className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CFA046]/55 p-6 text-center opacity-75"
                      >
                        <Lock className="h-5 w-5 text-[#CFA046]" />
                        <span className="mt-1.5 text-xs font-extrabold uppercase tracking-wider">
                          Vault Slot {idx + 1} Open
                        </span>
                      </div>
                    );
                  }

                  const m = songMedia[song.id];
                  const isPlayingThis =
                    audioState.activeSongId === song.id && audioState.isPlaying;
                  const isLoadingThis =
                    audioState.activeSongId === song.id && audioState.isLoading;

                  return (
                    <div
                      key={song.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#CFA046]/80 bg-[#1A130D]/92 p-3 text-[#FFF6E4]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="shrink-0 overflow-hidden rounded-lg border border-[#CFA046]/60">
                          <AlbumCoverArt
                            song={song}
                            artworkUrl={m?.artworkUrl}
                            sizeClass="w-12 h-12"
                            compact
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-black">{song.title}</div>
                          <div className="truncate text-xs text-[#F6DC92]/80">
                            {song.album} ({song.year})
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleSongPreview(song)}
                          aria-label={`Preview ${song.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFA046] bg-[#2C1E10] text-[#F6DC92] hover:brightness-110 cursor-pointer"
                        >
                          {isLoadingThis ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isPlayingThis ? (
                            <Square className="h-3 w-3 fill-current" />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current" />
                          )}
                        </button>
                        {!isNowhereLandEra6 && !session.completed && (
                          <button
                            type="button"
                            onClick={() => onRemoveFromVault(song.id)}
                            aria-label={`Release ${song.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#9E1C22] text-white hover:bg-[#B8252C] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </BrassPlaqueCard>
          </div>
        )}

        {/* TAB 2: 22 COLLECTOR BRASS MEDALLIONS */}
        {subTab === 'BADGES' && (
          <div className="flex flex-col gap-4">
            {BADGE_CATEGORY_ORDER.map((category) => {
              const badges = ALL_BADGES.filter((b) => b.category === category);
              const unlockedInCat = badges.filter((b) => unlockedSet.has(b.id)).length;
              return (
                <BrassPlaqueCard key={category} palette={palette} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      className="text-base font-black"
                      style={{ fontFamily: palette.displayFont }}
                    >
                      {BADGE_CATEGORY_TITLES[category]}
                    </h2>
                    <span className="rounded-md bg-[#1A130D] px-2 py-0.5 text-[11px] font-bold text-[#F6DC92]">
                      {unlockedInCat}/{badges.length} Unlocked
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {badges.map((badge) => {
                      const unlocked = unlockedSet.has(badge.id);
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => unlocked && setInspectingBadge(badge)}
                          className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                            unlocked
                              ? 'border-[#CFA046] bg-[#1A130D]/92 text-[#FFF6E4] shadow-md hover:scale-[1.02] cursor-pointer'
                              : 'border-[#CFA046]/30 bg-black/20 opacity-85 cursor-default'
                          }`}
                        >
                          <BadgeEmblemArt badge={badge} size={108} locked={!unlocked} />
                          <div
                            className="mt-2 text-xs font-black leading-snug"
                            style={{ color: unlocked ? '#F6DC92' : palette.onSurface }}
                          >
                            {unlocked ? badge.badgeName : 'Locked Medallion'}
                          </div>
                          <p
                            className="mt-1 text-[10px] leading-snug"
                            style={{
                              color: unlocked
                                ? 'rgba(255,246,228,0.82)'
                                : palette.onSurfaceVariant,
                            }}
                          >
                            {unlocked
                              ? `${badge.previewSongTitle} · Tap to inspect`
                              : 'To view you must unlock it, go back to the top of the slide and try again!'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </BrassPlaqueCard>
              );
            })}
          </div>
        )}

        {/* TAB 3: 28-SLOT OFFICIAL BEATLES AUDIO REGISTRY */}
        {subTab === 'AUDIO' && (
          <div className="flex flex-col gap-4">
            {audioGroups.map(([groupName, slots]) => (
              <BrassPlaqueCard key={groupName} palette={palette} className="p-4">
                <h2
                  className="text-base font-black"
                  style={{ fontFamily: palette.displayFont }}
                >
                  {groupName} ({slots.length})
                </h2>

                <div className="mt-3 flex flex-col gap-2">
                  {slots.map((slot) => {
                    const isActive = audioState.activeSlotKey === slot.slotKey;
                    const isPlaying = isActive && audioState.isPlaying;
                    const isLoading = isActive && audioState.isLoading;

                    return (
                      <div
                        key={slot.slotKey}
                        className="overflow-hidden rounded-xl border border-[#CFA046]/55 bg-[#1A130D]/90 text-[#FFF6E4]"
                      >
                        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs sm:text-sm font-bold text-[#F6DC92]">
                              {slot.label}
                            </div>
                            <div className="truncate text-[11px] text-[#FFF6E4]/75">
                              {slot.songHint}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              isPlaying || isLoading ? onStopAudio() : onPlayAudioSlot(slot)
                            }
                            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#CFA046] bg-[#2D1F11] px-3 text-xs font-bold text-[#F6DC92] hover:bg-[#3E2C19] cursor-pointer"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Loading</span>
                              </>
                            ) : isPlaying ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>Stop</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5 fill-current" />
                                <span>Play</span>
                              </>
                            )}
                          </button>
                        </div>

                        {isActive && (
                          <div className="h-[3px] w-full bg-[#8C5F1C]/25">
                            <div
                              className="h-full bg-[#F6DC92] transition-[width] duration-100"
                              style={{
                                width: `${isLoading ? 18 : Math.round(audioState.progress * 100)}%`,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </BrassPlaqueCard>
            ))}
          </div>
        )}
      </div>

      {inspectingBadge && (
        <MedallionInspectDialog
          badge={inspectingBadge}
          audioState={audioState}
          onReplay={() => onPlayBadgeAudio(inspectingBadge)}
          onSkip={onStopAudio}
          onClose={() => {
            onStopAudio();
            setInspectingBadge(null);
          }}
        />
      )}
    </div>
  );
}
