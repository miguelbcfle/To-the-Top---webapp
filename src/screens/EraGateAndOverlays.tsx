import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  Play,
  Share2,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AudioPlaybackState } from '../audio/audioCoordinator';
import { findSongById } from '../data/beatlesCatalogData';
import { downloadBadgeCardPng, shareBadgeCard } from '../data/youtubeExportHelper';
import {
  BadgeCategory,
  BadgeEvent,
  ERA_6_NOWHERE_LAND_KEY,
  formatAudioWindow,
  NowhereLandVaultVariant,
} from '../domain/badgeManager';
import { ALL_TRIVIA_USED_MESSAGE, BeatlesTriviaQuestion } from '../domain/beatlesTriviaBank';
import { MAX_VAULT_SLOTS, NOWHERE_LAND_MAX_MATCHES } from '../domain/rankingEngine';
import { BEATLES_ERAS, BeatlesEraMeta, SongMediaInfo } from '../model/beatlesModels';
import { getEraPalette } from '../theme/eraThemes';
import { EraBackdropCanvas } from '../components/EraAtmosphereCanvas';
import {
  AlbumCoverArt,
  AntiqueBrassButton,
  AntiqueBrassSecondaryButton,
  BadgeEmblemArt,
  BrassOrnamentDivider,
  EngravedBrassTitle,
  NowhereLandVaultEmblem,
  VintageAudioStatusBar,
} from '../components/VintageBrassComponents';

export type VaultPromptStage =
  | 'FULL_VAULT_PRECHECK'
  | 'TRIVIA_QUESTION'
  | 'TRIVIA_WRONG'
  | 'CHOOSE_SLOT_REPLACEMENT';

export type OverlayItem =
  | {
      type: 'BADGE_REVEAL';
      event: BadgeEvent;
      isFromVault?: boolean;
    }
  | {
      type: 'VAULT_PROMPT';
      songId: string;
      songTitle: string;
      variant: NowhereLandVaultVariant;
      stage: VaultPromptStage;
      question: BeatlesTriviaQuestion | null;
      fromActiveMatchup: boolean;
      selectedWrongIndex?: number;
      allTriviaExhausted?: boolean;
    }
  | {
      type: 'ERA_COMPLETE';
      completedEra: BeatlesEraMeta;
      nextEra: BeatlesEraMeta | null;
      vaultedSongIds: string[];
      isEndOfEra5?: boolean;
    }
  | {
      type: 'ERA_GATE';
      era: BeatlesEraMeta;
    }
  | {
      type: 'NOWHERE_LAND_GATE';
      releasedVaultSongIds: string[];
      totalTopContenders: number;
    };

function BadgeBackdropCanvas({ category }: { category: BadgeCategory }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isBreaker = category === BadgeCategory.STREAK_BREAKER_POOL;
    const isVault = category === BadgeCategory.NOWHERE_LAND_VAULT_POOL;
    let animId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const start = performance.now();
    const render = (now: number) => {
      const elapsed = now - start;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h * 0.44;
      ctx.clearRect(0, 0, w, h);

      const spin = ((elapsed % 16000) / 16000) * Math.PI * 2;
      const rays = isBreaker ? 12 : 18;
      const radius = Math.max(w, h) * 0.85;

      for (let i = 0; i < rays; i++) {
        const a0 = spin + (i * Math.PI * 2) / rays;
        const a1 = a0 + Math.PI / (rays * 1.4);
        ctx.fillStyle = isBreaker
          ? 'rgba(214,69,80,0.12)'
          : isVault
            ? 'rgba(120,175,255,0.12)'
            : 'rgba(246,220,146,0.12)';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius);
        ctx.lineTo(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius);
        ctx.closePath();
        ctx.fill();
      }

      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.5);
      grad.addColorStop(
        0,
        isBreaker
          ? 'rgba(255,143,143,0.28)'
          : isVault
            ? 'rgba(170,208,255,0.28)'
            : 'rgba(246,220,146,0.3)'
      );
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [category]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />;
}

export function BadgeCelebrationDialog({
  event,
  audioState,
  canSaveDefeatedToVault,
  onReplayAudio,
  onSkipAudio,
  onSaveDefeatedToVault,
  onContinue,
}: {
  event: BadgeEvent;
  audioState: AudioPlaybackState;
  canSaveDefeatedToVault: boolean;
  onReplayAudio: () => void;
  onSkipAudio: () => void;
  onSaveDefeatedToVault?: () => void;
  onContinue: () => void;
}) {
  const [actionToast, setActionToast] = useState<string | null>(null);
  const { badge } = event;
  const isBreaker = badge.category === BadgeCategory.STREAK_BREAKER_POOL;
  const isVault = badge.category === BadgeCategory.NOWHERE_LAND_VAULT_POOL;
  const isAudioForThis = audioState.activeSlotKey === badge.audioSlotKey;

  const contextHeader = isBreaker
    ? `${event.streakCount}-WIN STREAK BROKEN!`
    : isVault
      ? 'NOWHERE LAND VAULT RESCUE'
      : `${event.streakCount}-WIN STREAK MILESTONE!`;

  const songLine = isBreaker
    ? `${event.songTitle ?? 'Challenger'} dethroned ${event.defeatedSongTitle ?? 'Champion'}`
    : isVault
      ? `"${event.songTitle ?? 'Track'}" sheltered in the Vault`
      : `"${event.songTitle ?? 'Champion'}" is dominating the slide!`;

  const handleDownload = async () => {
    try {
      const msg = await downloadBadgeCardPng(badge, contextHeader, songLine);
      setActionToast(msg);
    } catch {
      setActionToast('Unable to export PNG right now.');
    }
  };

  const handleShare = async () => {
    try {
      const msg = await shareBadgeCard(badge, contextHeader, songLine);
      setActionToast(msg);
    } catch {
      setActionToast('Could not share badge.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col items-center overflow-y-auto rounded-2xl border-2 border-[#CFA046] p-5 text-center text-[#FFF6E4] shadow-[0_18px_50px_rgba(0,0,0,0.75)] animate-card-rise"
        style={{
          backgroundColor: isBreaker ? '#1F090E' : isVault ? '#0B1426' : '#1B130B',
        }}
      >
        <BadgeBackdropCanvas category={badge.category} />

        <div className="relative z-10 flex w-full flex-col items-center">
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em]"
            style={{
              borderColor: isBreaker ? '#FF8F8F' : isVault ? '#AAD0FF' : '#F6DC92',
              color: isBreaker ? '#FF8F8F' : isVault ? '#AAD0FF' : '#F6DC92',
            }}
          >
            {contextHeader}
          </span>

          <p className="mt-2 text-xs font-semibold text-[#FFF6E4]/90">{songLine}</p>

          <div className="my-4 animate-badge-spring">
            <BadgeEmblemArt badge={badge} size={196} />
          </div>

          <h2
            className="text-xl font-black text-[#F6DC92]"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            {badge.badgeName}
          </h2>

          <p className="mt-2 rounded-xl border border-[#CFA046]/45 bg-black/30 px-3.5 py-2.5 text-sm font-semibold italic text-[#FFF6E4]">
            &ldquo;{badge.phrase}&rdquo;
          </p>

          <div className="mt-4 w-full">
            <VintageAudioStatusBar
              label={`${badge.previewSongTitle} · ${formatAudioWindow(badge.sampleStartMs, badge.sampleDurationMs)}`}
              isPlaying={isAudioForThis && audioState.isPlaying}
              isLoading={isAudioForThis && audioState.isLoading}
              progress={isAudioForThis ? audioState.progress : 0}
              autoplayBlocked={isAudioForThis && audioState.autoplayBlocked}
              onSkip={onSkipAudio}
              onReplay={onReplayAudio}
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

          {actionToast && (
            <p className="mt-2 text-xs font-bold text-[#F6DC92]">{actionToast}</p>
          )}

          {canSaveDefeatedToVault && event.defeatedSongTitle && onSaveDefeatedToVault && (
            <div className="mt-3 w-full">
              <AntiqueBrassSecondaryButton
                text={`SAVE "${event.defeatedSongTitle}" TO VAULT`}
                icon={<Lock className="h-3.5 w-3.5" />}
                onClick={onSaveDefeatedToVault}
                className="w-full !border-[#AAD0FF] !bg-[#0E1E38]"
              />
            </div>
          )}

          <div className="mt-4 w-full">
            <AntiqueBrassButton text="CONTINUE" onClick={onContinue} className="w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function NowhereLandVaultDialog({
  prompt,
  vaultedSongIds,
  songMedia,
  onDismiss,
  onRemoveExistingVaultSong,
  onAnswerTrivia,
  onConfirmDirectSave,
  onReplaceVaultSong,
}: {
  prompt: Extract<OverlayItem, { type: 'VAULT_PROMPT' }>;
  vaultedSongIds: string[];
  songMedia: Record<string, SongMediaInfo>;
  onDismiss: () => void;
  onRemoveExistingVaultSong: (songId: string) => void;
  onAnswerTrivia: (selectedIndex: number) => void;
  onConfirmDirectSave: () => void;
  onReplaceVaultSong: (replaceSongId: string) => void;
}) {
  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border-2 border-[#CFA046] bg-[#0D1628] p-5 text-[#FFF6E4] shadow-[0_18px_50px_rgba(0,0,0,0.8)] animate-card-rise">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close vault dialog"
          className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFA046]/50 bg-white/5 text-[#F6DC92] hover:bg-white/15 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-8">
          <NowhereLandVaultEmblem size={46} />
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#AAD0FF]">
              Nowhere Land Vault · {vaultedSongIds.length}/{MAX_VAULT_SLOTS}
            </div>
            <h2
              className="truncate text-lg font-black text-[#F6DC92]"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              {prompt.variant.promptTitle}
            </h2>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-[#CFA046]/45 bg-[#152440] px-3.5 py-2.5 text-xs">
          <span className="font-bold text-[#AAD0FF]">Target Track: </span>
          <span className="font-extrabold text-white">{prompt.songTitle}</span>
        </div>

        {prompt.stage === 'FULL_VAULT_PRECHECK' && (
          <div className="mt-4">
            <p className="text-sm text-[#FFF6E4]/90">
              Your Nowhere Land Vault is full (4/4). Release one sheltered song back into the ranking queue to make room before unlocking the trivia lock:
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {vaultedSongIds.map((id) => {
                const s = findSongById(id);
                if (!s) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#CFA046]/55 bg-[#131F36] p-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="shrink-0 overflow-hidden rounded-md">
                        <AlbumCoverArt
                          song={s}
                          artworkUrl={songMedia[s.id]?.artworkUrl}
                          sizeClass="w-10 h-10"
                          compact
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{s.title}</div>
                        <div className="truncate text-xs text-[#AAD0FF]/80">
                          {s.album} ({s.year})
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveExistingVaultSong(id)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#9E1C22] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#B8252C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Release
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-4">
              <AntiqueBrassSecondaryButton text="Cancel" onClick={onDismiss} className="w-full" />
            </div>
          </div>
        )}

        {prompt.stage === 'TRIVIA_QUESTION' && prompt.question && (
          <div className="mt-4">
            <p className="text-xs text-[#FFF6E4]/85">{prompt.variant.phrase}</p>

            <div className="mt-3 rounded-xl border border-[#AAD0FF]/45 bg-[#121F38] p-4">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-widest text-[#AAD0FF]">
                <span>Beatles Trivia Lock (Silent)</span>
                <span>{prompt.question.eraLabel}</span>
              </div>
              <p className="mt-2 text-sm sm:text-base font-bold leading-snug text-white">
                {prompt.question.question}
              </p>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {prompt.question.options.map((option, idx) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => onAnswerTrivia(idx)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#CFA046]/60 bg-[#1A2844] px-3.5 py-3 text-left text-sm font-bold text-[#FFF6E4] transition hover:border-[#F6DC92] hover:bg-[#24375C] cursor-pointer"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#CFA046] text-xs font-black text-[#1B1209]">
                    {letters[idx]}
                  </span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {prompt.stage === 'TRIVIA_WRONG' && prompt.question && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex items-start gap-2.5 rounded-xl border border-[#FF8F8F]/60 bg-[#3B1018] p-3.5">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF8F8F]" />
              <div>
                <div className="text-sm font-extrabold text-[#FFB3B3]">
                  Vault Stays Sealed for This Matchup
                </div>
                <p className="mt-1 text-xs text-[#FFF6E4]/90">
                  Correct answer:{' '}
                  <strong className="text-[#F6DC92]">
                    {prompt.question.options[prompt.question.correctIndex]}
                  </strong>
                </p>
                <p className="mt-1.5 text-xs italic text-[#FFF6E4]/80">
                  {prompt.question.funFact}
                </p>
              </div>
            </div>

            <AntiqueBrassButton text="BACK TO DUEL" onClick={onDismiss} className="w-full" />
          </div>
        )}

        {prompt.stage === 'CHOOSE_SLOT_REPLACEMENT' && (
          <div className="mt-4 flex flex-col gap-3">
            {prompt.allTriviaExhausted ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#F6DC92]/70 bg-[#251E10] p-3.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#F6DC92]" />
                <p className="text-sm font-bold text-[#FFF6E4]">{ALL_TRIVIA_USED_MESSAGE}</p>
              </div>
            ) : (
              <p className="text-sm text-[#FFF6E4]/90">
                Choose a vaulted track to swap out for <strong>{prompt.songTitle}</strong>:
              </p>
            )}

            {vaultedSongIds.length < MAX_VAULT_SLOTS ? (
              <AntiqueBrassButton
                text={`SAVE "${prompt.songTitle}" TO VAULT`}
                icon={<Lock className="h-4 w-4" />}
                onClick={onConfirmDirectSave}
                className="w-full"
              />
            ) : (
              <div className="flex flex-col gap-2">
                {vaultedSongIds.map((id) => {
                  const s = findSongById(id);
                  if (!s) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onReplaceVaultSong(id)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#CFA046]/65 bg-[#152440] p-3 text-left hover:bg-[#1E3359] cursor-pointer"
                    >
                      <span className="truncate text-sm font-bold">{s.title}</span>
                      <span className="shrink-0 rounded-md bg-[#CFA046] px-2.5 py-1 text-xs font-extrabold text-[#1B1209]">
                        Swap Out
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function EraTransitionStageScreen({
  overlay,
  audioState,
  onReplayAudio,
  onSkipAudio,
  onOpenVaultIntoNextEra,
  onContinue,
}: {
  overlay: Extract<OverlayItem, { type: 'ERA_COMPLETE' | 'ERA_GATE' | 'NOWHERE_LAND_GATE' }>;
  audioState: AudioPlaybackState;
  onReplayAudio: () => void;
  onSkipAudio: () => void;
  onOpenVaultIntoNextEra: () => void;
  onContinue: () => void;
}) {
  if (overlay.type === 'NOWHERE_LAND_GATE') {
    const era5 = BEATLES_ERAS[4];
    const palette = getEraPalette(era5, true, 0);
    const isAudioActive = audioState.activeSlotKey === ERA_6_NOWHERE_LAND_KEY;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
        <EraBackdropCanvas era={era5} palette={palette} fullGateHero isNowhereLandEra6 nowhereLandMatchIndex={0} />

        <div className="relative z-10 flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-[#FFE600] bg-[#0B1218]/92 p-6 text-center text-[#FFFDE7] shadow-[0_20px_60px_rgba(0,0,0,0.85)] animate-card-rise">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE600] px-3.5 py-1 text-xs font-black uppercase tracking-[0.16em] text-[#080E12]">
            <Sparkles className="h-3.5 w-3.5" />
            SURPRISE HIDDEN ERA 6
          </span>

          <h1
            className="mt-3 text-3xl sm:text-4xl font-black text-[#FFE600]"
            style={{ fontFamily: '"Shrikhand", "Playfair Display", serif' }}
          >
            NOWHERE LAND
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-bold text-[#76FF03]">
            Yellow Submarine Top 10 Finale · {NOWHERE_LAND_MAX_MATCHES} Pure Head-to-Head Matches
          </p>

          <div className="mt-4 w-full">
            <VintageAudioStatusBar
              label="Nowhere Man · 0:00–0:10 Surprise Finale Gate"
              isPlaying={isAudioActive && audioState.isPlaying}
              isLoading={isAudioActive && audioState.isLoading}
              progress={isAudioActive ? audioState.progress : 0}
              autoplayBlocked={isAudioActive && audioState.autoplayBlocked}
              onSkip={onSkipAudio}
              onReplay={onReplayAudio}
            />
          </div>

          <div className="mt-4 w-full rounded-xl border border-[#00E5FF]/55 bg-[#121F29] p-3.5 text-left text-xs">
            <div className="font-extrabold uppercase tracking-wider text-[#00E5FF]">
              Finale Rules ({overlay.totalTopContenders} Top Contenders)
            </div>
            <p className="mt-1 text-[#FFFDE7]/90">
              Your highest-ranked songs collide one final time to settle the ultimate Top 10.
              No Vault, no streaks, no badges — pure Beatles head-to-head!
            </p>
            {overlay.releasedVaultSongIds.length > 0 && (
              <div className="mt-2.5 border-t border-white/10 pt-2">
                <div className="text-[11px] font-bold text-[#FFE600]">
                  Released from Nowhere Land Vault into the Finale:
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {overlay.releasedVaultSongIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-md bg-[#FFE600]/20 px-2 py-0.5 text-[11px] font-bold text-[#FFE600]"
                    >
                      {findSongById(id)?.title ?? id}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 w-full">
            <AntiqueBrassButton
              text="ENTER NOWHERE LAND"
              icon={<Play className="h-4 w-4 fill-current" />}
              onClick={onContinue}
              className="w-full"
            />
          </div>
        </div>
      </div>
    );
  }

  if (overlay.type === 'ERA_COMPLETE') {
    const era = overlay.completedEra;
    const palette = getEraPalette(era);
    const hasVaultSongs = overlay.vaultedSongIds.length > 0 && !overlay.isEndOfEra5;

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
        <EraBackdropCanvas era={era} palette={palette} fullGateHero />

        <div className="relative z-10 flex w-full max-w-lg flex-col items-center rounded-2xl border-2 border-[#CFA046] bg-[#16100A]/92 p-6 text-center text-[#FFF6E4] shadow-[0_20px_60px_rgba(0,0,0,0.8)] animate-card-rise">
          <span className="rounded-full border border-[#CFA046] px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#F6DC92]">
            ERA {era.number} COMPLETE
          </span>

          <div className="mt-3">
            <EngravedBrassTitle text={era.title.toUpperCase()} size="md" />
          </div>
          <p className="mt-1 text-xs font-semibold text-[#FFF6E4]/80">
            {era.years} · {era.subtitle}
          </p>

          <div className="my-4 w-44">
            <BrassOrnamentDivider />
          </div>

          {hasVaultSongs && overlay.nextEra && (
            <div className="mb-4 w-full rounded-xl border border-[#AAD0FF]/55 bg-[#0D1A30] p-4 text-left">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#AAD0FF]">
                <NowhereLandVaultEmblem size={26} />
                <span>Nowhere Land Vault ({overlay.vaultedSongIds.length} Sheltered)</span>
              </div>
              <p className="mt-1.5 text-xs text-[#FFF6E4]/85">
                Release your vaulted favorites into Era {overlay.nextEra.number} ({overlay.nextEra.title}) right now, or keep them sealed for later:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {overlay.vaultedSongIds.map((id) => (
                  <span
                    key={id}
                    className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold text-[#F6DC92]"
                  >
                    {findSongById(id)?.title ?? id}
                  </span>
                ))}
              </div>
              <div className="mt-3">
                <AntiqueBrassSecondaryButton
                  text={`OPEN VAULT INTO ERA ${overlay.nextEra.number}`}
                  icon={<Lock className="h-3.5 w-3.5" />}
                  onClick={onOpenVaultIntoNextEra}
                  className="w-full !border-[#AAD0FF]"
                />
              </div>
            </div>
          )}

          <AntiqueBrassButton
            text={
              overlay.isEndOfEra5
                ? 'THE END?...'
                : overlay.nextEra
                  ? `ADVANCE TO ERA ${overlay.nextEra.number}`
                  : 'CONTINUE'
            }
            onClick={onContinue}
            className="w-full"
          />
        </div>
      </div>
    );
  }

  // ERA_GATE
  const era = overlay.era;
  const palette = getEraPalette(era);
  const isAudioActive = audioState.activeSlotKey === era.audioSlotKey;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4">
      <EraBackdropCanvas era={era} palette={palette} fullGateHero />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center rounded-2xl border-2 border-[#CFA046] bg-[#16100A]/90 p-6 text-center text-[#FFF6E4] shadow-[0_20px_60px_rgba(0,0,0,0.85)] animate-card-rise">
        <span className="rounded-full border border-[#CFA046] bg-[#26190C] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#F6DC92]">
          ENTERING ERA {era.number} · {era.years}
        </span>

        <div className="mt-3">
          <EngravedBrassTitle text={era.title.toUpperCase()} size="lg" />
        </div>

        <p className="mt-1.5 text-sm font-medium text-[#FFF6E4]/88">{era.subtitle}</p>

        <div className="mt-4 w-full overflow-hidden rounded-xl border border-[#CFA046]/80 shadow-lg">
          <img
            src={era.posterImage}
            alt={era.title}
            className="h-44 sm:h-52 w-full object-cover"
          />
        </div>

        <div className="mt-4 w-full">
          <VintageAudioStatusBar
            label={`${era.gateSongTitle} · ${era.gateSongSubtitle}`}
            isPlaying={isAudioActive && audioState.isPlaying}
            isLoading={isAudioActive && audioState.isLoading}
            progress={isAudioActive ? audioState.progress : 0}
            autoplayBlocked={isAudioActive && audioState.autoplayBlocked}
            onSkip={onSkipAudio}
            onReplay={onReplayAudio}
          />
        </div>

        <div className="mt-5 w-full">
          <AntiqueBrassButton
            text={`START ERA ${era.number}`}
            icon={<Play className="h-4 w-4 fill-current" />}
            onClick={onContinue}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
