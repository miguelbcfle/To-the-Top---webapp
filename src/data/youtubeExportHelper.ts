import { BadgeCategory, BadgeDef } from '../domain/badgeManager';
import {
  CatalogGroup,
  EXPORT_VERSION_META,
  ExportVersion,
  RankedSongEntry,
} from '../model/beatlesModels';

const QUARRYMEN_TITLES = [
  'in spite of all the danger',
  'thatll be the day',
  'cayenne',
  'hallelujah i love her so',
  'youll be mine',
];

function cleanSongTitle(title: string): string {
  return title
    .replace(/\s*[(\[]([^)\]]*(?:remaster|mix|mono|stereo|official|audio|deluxe|version|single|live|bbc|on air|anthology|take\s*\d+|demo|naked|anniversary|edition|from\s+|20\d\d|19\d\d)[^)\]]*)[)\]]/gi, '')
    .replace(/\s*\[.*?]/g, '')
    .trim();
}

function normalizeTitle(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildYouTubeTrackQuery(entry: RankedSongEntry, version: ExportVersion): string {
  const cleanTitle = cleanSongTitle(entry.song.title);
  const normTitle = normalizeTitle(cleanTitle);
  const isQuarrymen =
    entry.song.catalogGroup === CatalogGroup.ANTHOLOGY &&
    QUARRYMEN_TITLES.some((t) => normTitle.includes(t));
  const artist = isQuarrymen ? 'The Quarrymen' : 'The Beatles';

  let catalogToken = '';
  if (entry.song.catalogGroup === CatalogGroup.LIVE_BBC) catalogToken = 'Live at the BBC';
  else if (entry.song.catalogGroup === CatalogGroup.ANTHOLOGY) catalogToken = 'Anthology';
  else if (entry.song.catalogGroup === CatalogGroup.LOVE) catalogToken = 'Love';
  else if (version === ExportVersion.REMASTERED) catalogToken = 'Remastered';
  else if (version === ExportVersion.MONO) catalogToken = 'Mono';

  return [artist, cleanTitle, catalogToken].filter(Boolean).join(' ');
}

export function buildYouTubeMusicSearchUrl(entry: RankedSongEntry, version: ExportVersion): string {
  return `https://music.youtube.com/search?q=${encodeURIComponent(buildYouTubeTrackQuery(entry, version))}`;
}

export function buildShareableTracklist(
  title: string,
  defaultVersion: ExportVersion,
  perSongVersions: Record<string, ExportVersion>,
  entries: RankedSongEntry[]
): string {
  const lines: string[] = [
    title,
    `Default Edition: ${EXPORT_VERSION_META[defaultVersion].displayName} · Ranked with The Top of the Slide`,
    '',
  ];
  for (const entry of entries) {
    const v = perSongVersions[entry.song.id] ?? defaultVersion;
    const vaultTag = entry.savedInNowhereLandVault ? ' [Nowhere Land Vault]' : '';
    lines.push(
      `${entry.rank}. ${entry.song.title} — ${entry.song.album} (${entry.song.year}) [${EXPORT_VERSION_META[v].shortLabel}]${vaultTag}`
    );
    lines.push(`   ${buildYouTubeMusicSearchUrl(entry, v)}`);
  }
  return lines.join('\n');
}

export async function renderBadgeCollectorCardBlob(
  badge: BadgeDef,
  contextHeader: string,
  songLine: string
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1120;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const isBreaker = badge.category === BadgeCategory.STREAK_BREAKER_POOL;
  const isVault = badge.category === BadgeCategory.NOWHERE_LAND_VAULT_POOL;

  const bg = isBreaker ? '#1F090E' : isVault ? '#0B1426' : '#1B130B';
  const accent = isBreaker ? '#FF8F8F' : isVault ? '#AAD0FF' : '#F6DC92';
  const accentMid = isBreaker ? '#D64550' : isVault ? '#5D89C8' : '#CFA046';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Radial glow
  const glow = ctx.createRadialGradient(450, 440, 40, 450, 440, 360);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(0.55, `${accentMid}18`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Brass double frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);
  ctx.strokeStyle = `${accentMid}99`;
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  // Header text
  ctx.fillStyle = accent;
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(contextHeader.toUpperCase(), 450, 108);

  ctx.fillStyle = '#FFF6E4';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  wrapCanvasText(ctx, songLine, 450, 154, 760, 32);

  // Draw badge artwork
  try {
    const img = await loadImage(badge.imagePath);
    const size = 470;
    ctx.drawImage(img, (canvas.width - size) / 2, 210, size, size);
  } catch {
    // Ignore image failure
  }

  // Phrase box
  ctx.fillStyle = isBreaker ? '#2E0F16' : isVault ? '#13223D' : '#291D11';
  ctx.fillRect(72, 730, 756, 210);
  ctx.strokeStyle = accentMid;
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 730, 756, 210);

  ctx.fillStyle = '#FFF6E4';
  ctx.font = 'bold 30px "Playfair Display", Georgia, serif';
  wrapCanvasText(ctx, `"${badge.phrase}"`, 450, 800, 690, 42);

  // Footer
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('THE TOP OF THE SLIDE · BEATLES CATALOG RANKER', 450, 1030);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export image'));
    }, 'image/png');
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currentY);
}

export async function downloadBadgeCardPng(
  badge: BadgeDef,
  contextHeader: string,
  songLine: string
): Promise<string> {
  const blob = await renderBadgeCollectorCardBlob(badge, contextHeader, songLine);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${badge.id}_collector_card.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'Collector card PNG downloaded!';
}

export async function shareBadgeCard(
  badge: BadgeDef,
  contextHeader: string,
  songLine: string
): Promise<string> {
  const shareText = `${contextHeader}\n${songLine}\n"${badge.phrase}" — The Top of the Slide`;
  if (navigator.share) {
    try {
      const blob = await renderBadgeCollectorCardBlob(badge, contextHeader, songLine);
      const file = new File([blob], `${badge.id}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: badge.badgeName, text: shareText, files: [file] });
        return 'Badge card shared!';
      }
      await navigator.share({ title: badge.badgeName, text: shareText });
      return 'Badge shared!';
    } catch {
      // User cancelled or file share unsupported
    }
  }
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(shareText);
    return 'Badge celebration copied to clipboard!';
  }
  return 'Ready to share!';
}
