import React from 'react';
import { Disc3, Lock, RotateCcw, SkipForward, Volume2 } from 'lucide-react';
import { BadgeDef } from '../domain/badgeManager';
import { CatalogSong } from '../model/beatlesModels';
import { EraPalette } from '../theme/eraThemes';

export function EngravedBrassTitle({
  text,
  className = '',
  size = 'lg',
}: {
  text: string;
  className?: string;
  size?: 'xl' | 'lg' | 'md' | 'sm';
}) {
  const sizeClass =
    size === 'xl'
      ? 'text-4xl sm:text-5xl leading-[1.08]'
      : size === 'lg'
        ? 'text-3xl sm:text-4xl leading-[1.12]'
        : size === 'md'
          ? 'text-2xl sm:text-3xl leading-[1.15]'
          : 'text-xl sm:text-2xl leading-[1.2]';

  return (
    <div className={`relative inline-block text-center select-none ${className}`}>
      <h1
        aria-hidden="true"
        className={`font-black tracking-[0.06em] whitespace-pre-line text-[#211306] drop-shadow-[0_5px_12px_rgba(8,4,2,0.9)] ${sizeClass}`}
        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
      >
        {text}
      </h1>
      <span
        className={`absolute inset-0 font-black tracking-[0.06em] whitespace-pre-line bg-gradient-to-b from-[#FFF0BD] via-[#E3B95D] via-70% to-[#A97728] bg-clip-text text-transparent ${sizeClass}`}
        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
      >
        {text}
      </span>
    </div>
  );
}

export function AntiqueBrassButton({
  text,
  onClick,
  icon,
  disabled = false,
  shimmer = true,
  className = '',
  type = 'button',
}: {
  text: string;
  onClick?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  shimmer?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`group relative flex min-h-[50px] items-center justify-center rounded-[10px] p-[2.5px] bg-gradient-to-b from-[#4C3315] to-[#2B1A09] shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform duration-150 active:scale-[0.985] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
    >
      <div className="relative flex w-full h-full min-h-[45px] items-center justify-center overflow-hidden rounded-[8px] px-5 py-3 bg-gradient-to-b from-[#F6DF9C] via-[#DFB864] via-55% to-[#9C6D22]">
        {!disabled && shimmer && (
          <div className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF9DE]/45 to-transparent animate-brass-sheen" />
        )}
        <div className="pointer-events-none absolute inset-[4px] rounded-[5px] border border-[#3A240E]/60" />
        {/* Four corner brass rivets */}
        <span className="pointer-events-none absolute left-[9px] top-[9px] h-[5px] w-[5px] rounded-full bg-gradient-to-br from-[#F6DC92] to-[#8C5F1C] ring-1 ring-[#3A240E]/80" />
        <span className="pointer-events-none absolute right-[9px] top-[9px] h-[5px] w-[5px] rounded-full bg-gradient-to-br from-[#F6DC92] to-[#8C5F1C] ring-1 ring-[#3A240E]/80" />
        <span className="pointer-events-none absolute left-[9px] bottom-[9px] h-[5px] w-[5px] rounded-full bg-gradient-to-br from-[#F6DC92] to-[#8C5F1C] ring-1 ring-[#3A240E]/80" />
        <span className="pointer-events-none absolute right-[9px] bottom-[9px] h-[5px] w-[5px] rounded-full bg-gradient-to-br from-[#F6DC92] to-[#8C5F1C] ring-1 ring-[#3A240E]/80" />

        <span className="relative z-10 flex items-center justify-center gap-2 font-extrabold text-[15px] tracking-[0.04em] text-[#1B1209] truncate">
          {icon}
          <span className="truncate">{text}</span>
        </span>
      </div>
    </button>
  );
}

export function AntiqueBrassSecondaryButton({
  text,
  onClick,
  icon,
  disabled = false,
  darkPlate = true,
  palette,
  className = '',
}: {
  text: string;
  onClick?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  darkPlate?: boolean;
  palette?: EraPalette;
  className?: string;
}) {
  const bg = darkPlate ? 'rgba(26, 19, 13, 0.90)' : palette ? palette.surface : '#F8F6F1';
  const fg = darkPlate ? '#FFF6E4' : palette ? palette.onSurface : '#141414';
  const iconColor = darkPlate ? '#F6DC92' : palette ? palette.primary : '#8C5F1C';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-[10px] border-[1.5px] border-[#CFA046] px-4 py-2.5 text-[13px] font-bold tracking-[0.03em] shadow-sm transition hover:brightness-110 active:scale-[0.985] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      style={{ backgroundColor: bg, color: fg }}
    >
      {icon && <span style={{ color: iconColor }}>{icon}</span>}
      <span className="truncate">{text}</span>
    </button>
  );
}

export function BrassPlaqueCard({
  children,
  emphasized = false,
  palette,
  darkOverride = false,
  className = '',
}: {
  children: React.ReactNode;
  emphasized?: boolean;
  palette?: EraPalette;
  darkOverride?: boolean;
  className?: string;
}) {
  const bg = darkOverride
    ? 'rgba(26, 19, 13, 0.94)'
    : palette
      ? `${palette.surface}`
      : 'rgba(248, 246, 241, 0.96)';
  const fg = darkOverride ? '#FFF6E4' : palette ? palette.onSurface : '#141414';
  const radius = palette ? Math.max(10, palette.cardRadiusPx + 2) : 14;

  return (
    <div
      className={`transition-colors duration-300 ${className}`}
      style={{
        backgroundColor: bg,
        color: fg,
        borderRadius: `${radius}px`,
        border: emphasized ? '2px solid #CFA046' : '1.4px solid rgba(207, 160, 70, 0.62)',
        boxShadow: emphasized
          ? '0 8px 24px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(246, 220, 146, 0.28)'
          : '0 3px 12px rgba(0, 0, 0, 0.12)',
      }}
    >
      {children}
    </div>
  );
}

export function BrassOrnamentDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center h-3 w-full ${className}`}>
      <div className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#CFA046] to-transparent" />
      <span className="absolute h-2 w-2 rounded-full bg-[#F6DC92] shadow-[0_0_6px_rgba(246,220,146,0.7)]" />
    </div>
  );
}

export function VintageAudioStatusBar({
  label,
  isPlaying,
  isLoading,
  progress,
  autoplayBlocked = false,
  onSkip,
  skipText = 'Skip',
  onReplay,
  className = '',
}: {
  label: string;
  isPlaying: boolean;
  isLoading: boolean;
  progress: number;
  autoplayBlocked?: boolean;
  onSkip?: () => void;
  skipText?: string;
  onReplay?: () => void;
  className?: string;
}) {
  const barWidth = isLoading ? 14 : isPlaying ? Math.round(Math.max(0, Math.min(1, progress)) * 100) : 0;

  return (
    <div
      className={`flex flex-col justify-between w-full min-h-[58px] overflow-hidden rounded-[12px] border-[1.3px] border-[#CFA046] bg-[#1A130D]/92 shadow-md ${className}`}
    >
      <div className="flex flex-1 items-center justify-between gap-2 px-3 py-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <Volume2
            className={`h-4 w-4 shrink-0 ${
              isPlaying || isLoading ? 'text-[#F6DC92] animate-pulse' : 'text-[#CFA046]'
            }`}
          />
          <span className="truncate text-xs font-semibold text-[#FFF6E4]">
            {isLoading ? 'Loading clip...' : label}
          </span>
        </div>

        {autoplayBlocked && onReplay ? (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-[#F6DC92] bg-gradient-to-b from-[#F6DF9C] to-[#C89436] px-3 text-xs font-black text-[#1B1209] shadow-md hover:brightness-105 cursor-pointer"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>Tap for Sound</span>
          </button>
        ) : (isPlaying || isLoading) && onSkip ? (
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#CFA046] bg-[#2E2012] px-3 text-xs font-bold text-[#F6DC92] hover:bg-[#3D2B18] cursor-pointer"
          >
            <span>{skipText}</span>
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        ) : !isPlaying && !isLoading && onReplay ? (
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-[#CFA046] bg-[#2E2012] px-3 text-xs font-bold text-[#F6DC92] hover:bg-[#3D2B18] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Play</span>
          </button>
        ) : null}
      </div>

      <div className="h-[3px] w-full bg-[#8C5F1C]/25">
        <div
          className="h-full bg-[#F6DC92] transition-[width] duration-100"
          style={{ width: `${barWidth}%` }}
        />
      </div>
    </div>
  );
}

export function BadgeEmblemArt({
  badge,
  size = 140,
  locked = false,
  showAura = true,
  className = '',
}: {
  badge: BadgeDef;
  size?: number;
  locked?: boolean;
  showAura?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: size, height: size }}
    >
      {!locked && showAura && (
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(246,220,146,0.42) 0%, rgba(207,160,70,0.16) 55%, transparent 74%)',
          }}
        />
      )}
      <img
        src={badge.imagePath}
        alt={badge.badgeName}
        draggable={false}
        className="h-full w-full object-contain transition-all duration-300"
        style={{
          filter: locked ? 'grayscale(90%) brightness(0.75)' : 'none',
          opacity: locked ? 0.48 : 1,
        }}
      />
      {locked && (
        <div
          className="absolute flex items-center justify-center rounded-full border-[1.5px] border-[#CFA046]/80 bg-[#3A240E]/90 shadow-md"
          style={{
            width: Math.max(28, Math.min(52, Math.round(size * 0.28))),
            height: Math.max(28, Math.min(52, Math.round(size * 0.28))),
          }}
        >
          <Lock
            className="text-[#F6DC92]"
            style={{
              width: Math.max(15, Math.min(26, Math.round(size * 0.15))),
              height: Math.max(15, Math.min(26, Math.round(size * 0.15))),
            }}
          />
        </div>
      )}
    </div>
  );
}

export function NowhereLandVaultEmblem({ size = 44 }: { size?: number }) {
  return (
    <img
      src="/assets/images/img_badge_hide_your_love_away.png"
      alt="Nowhere Land Vault Medallion"
      draggable={false}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain"
    />
  );
}

export function AlbumCoverArt({
  song,
  artworkUrl,
  sizeClass = 'w-24 h-24',
  compact = false,
}: {
  song: CatalogSong;
  artworkUrl?: string | null;
  sizeClass?: string;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [artworkUrl, song.id]);

  if (artworkUrl && !imgFailed) {
    return (
      <img
        src={artworkUrl}
        alt={`${song.album} album cover`}
        onError={() => setImgFailed(true)}
        className={`${sizeClass} object-cover block`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex flex-col items-center justify-center p-1.5 text-center text-white select-none`}
      style={{
        background: `linear-gradient(135deg, ${song.albumAccentColor}, #141214)`,
      }}
    >
      <Disc3 className={`${compact ? 'w-4 h-4' : 'w-7 h-7'} opacity-90`} />
      {!compact && (
        <span className="mt-1 line-clamp-2 text-[10px] font-bold leading-tight opacity-95">
          {song.album}
        </span>
      )}
    </div>
  );
}
