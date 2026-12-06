import React, { useEffect, useRef } from 'react';
import { BeatlesEraId, BeatlesEraMeta } from '../model/beatlesModels';
import { EraPalette } from '../theme/eraThemes';

interface NowhereLandBrightPalette {
  bgTop: string;
  bgMid: string;
  bgBot: string;
  accentPrimary: string;
  accentSecondary: string;
  accentPop: string;
}

const NOWHERE_LAND_PALETTES: NowhereLandBrightPalette[] = [
  { bgTop: '#FFE600', bgMid: '#76FF03', bgBot: '#00C853', accentPrimary: '#FF1744', accentSecondary: '#00E5FF', accentPop: '#FFFF8D' },
  { bgTop: '#00E5FF', bgMid: '#1DE9B6', bgBot: '#76FF03', accentPrimary: '#FFEA00', accentSecondary: '#FF2E93', accentPop: '#FFFFFF' },
  { bgTop: '#FF9100', bgMid: '#FF4081', bgBot: '#FFD600', accentPrimary: '#00E5FF', accentSecondary: '#76FF03', accentPop: '#FFF59D' },
  { bgTop: '#18FFFF', bgMid: '#FFEA00', bgBot: '#00E676', accentPrimary: '#FF1744', accentSecondary: '#D500F9', accentPop: '#FFFFFF' },
  { bgTop: '#FF2E93', bgMid: '#FFAB00', bgBot: '#EEFF41', accentPrimary: '#00E5FF', accentSecondary: '#69F0AE', accentPop: '#FFFFFF' },
  { bgTop: '#00E676', bgMid: '#C6FF00', bgBot: '#00B0FF', accentPrimary: '#FFD600', accentSecondary: '#FF4081', accentPop: '#FFFF8D' },
  { bgTop: '#FF5252', bgMid: '#FFD740', bgBot: '#69F0AE', accentPrimary: '#40C4FF', accentSecondary: '#FFFF00', accentPop: '#FFFFFF' },
  { bgTop: '#D500F9', bgMid: '#00E5FF', bgBot: '#EEFF41', accentPrimary: '#FF9100', accentSecondary: '#FFEA00', accentPop: '#FFFFFF' },
  { bgTop: '#1DE9B6', bgMid: '#FFAB40', bgBot: '#FF2E93', accentPrimary: '#FFFF00', accentSecondary: '#00E5FF', accentPop: '#FFFFFF' },
  { bgTop: '#FFD600', bgMid: '#00E676', bgBot: '#00E5FF', accentPrimary: '#FF3D00', accentSecondary: '#FFEA00', accentPop: '#FFFFFF' },
];

export function HelterSkelterSlideHeroPoster({ isIntroPlaying }: { isIntroPlaying: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
      ctx.clearRect(0, 0, w, h);

      const skyDrift = (elapsed % 22000) / 22000;
      const sweepPeriod = isIntroPlaying ? 6200 : 9000;
      const sweepRaw = (elapsed % (sweepPeriod * 2)) / sweepPeriod;
      const searchlightSweep = sweepRaw <= 1 ? sweepRaw : 2 - sweepRaw;
      const marqueePeriod = isIntroPlaying ? 3400 : 5600;
      const marqueePhase = (elapsed % marqueePeriod) / marqueePeriod;
      const boost = isIntroPlaying ? 1.25 : 1.0;

      // 1. Moving nocturnal sky clouds
      const clouds: Array<[number, number, number, string]> = [
        [w * (((skyDrift * 1.4) % 1.4) - 0.2), h * 0.14, w * 0.44, 'rgba(43,63,110,0.22)'],
        [w * ((((skyDrift + 0.52) * 1.4) % 1.4) - 0.2), h * 0.23, w * 0.52, 'rgba(64,86,136,0.18)'],
        [w * ((((skyDrift + 0.25) * 1.4) % 1.4) - 0.2), h * 0.09, w * 0.36, 'rgba(43,63,110,0.22)'],
      ];
      for (const [cx, cy, rad, tint] of clouds) {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, tint);
        g.addColorStop(0.55, 'rgba(23,36,66,0.08)');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Sweeping crisscrossing fairground searchlight cones
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const drawCone = (ox: number, oy: number, angleDeg: number, len: number, spreadRad: number, alpha: number) => {
        const a = (angleDeg * Math.PI) / 180;
        const lx = ox + Math.cos(a - spreadRad) * len;
        const ly = oy + Math.sin(a - spreadRad) * len;
        const rx = ox + Math.cos(a + spreadRad) * len;
        const ry = oy + Math.sin(a + spreadRad) * len;
        const mx = ox + Math.cos(a) * len;
        const my = oy + Math.sin(a) * len;
        const grad = ctx.createLinearGradient(ox, oy, mx, my);
        grad.addColorStop(0, `rgba(255,242,184,${alpha})`);
        grad.addColorStop(0.5, `rgba(246,220,146,${alpha * 0.5})`);
        grad.addColorStop(1, 'rgba(255,228,158,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(lx, ly);
        ctx.lineTo(rx, ry);
        ctx.closePath();
        ctx.fill();
      };

      drawCone(w * 0.14, h * 0.86, -74 + searchlightSweep * 48, h * 0.98, 0.11, Math.min(0.42, 0.28 * boost));
      drawCone(w * 0.86, h * 0.86, -106 - searchlightSweep * 48, h * 0.98, 0.11, Math.min(0.42, 0.28 * boost));
      drawCone(w * 0.5, h * 0.9, -90 + Math.sin(searchlightSweep * Math.PI) * 22, h * 0.92, 0.08, Math.min(0.3, 0.18 * boost));
      ctx.restore();

      // 3. Drifting twinkling constellations
      for (let i = 0; i <= 23; i++) {
        const baseX = ((i * 47) % 100) / 100;
        const sx = w * ((baseX + skyDrift * (0.18 + (i % 3) * 0.06)) % 1);
        const sy = h * (0.03 + ((i * 29) % 36) / 100);
        const twinkle = 0.32 + 0.68 * ((Math.sin(marqueePhase * Math.PI * 2 + i * 1.15) + 1) * 0.5);
        const r = (1.3 + (i % 3) * 0.8) * (0.85 + 0.3 * twinkle);

        ctx.fillStyle = `rgba(255,244,200,${0.55 * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255,255,255,${0.92 * twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Chasing warm fairground marquee sparkles swirling around the tower
      const bulbCount = 14;
      for (let i = 0; i < bulbCount; i++) {
        const t = i / bulbCount;
        const wave = (Math.sin(marqueePhase * Math.PI * 2 - i * 0.7) + 1) * 0.5;
        const sx = w * (0.5 + Math.sin(t * 2.6 * Math.PI) * (0.14 + t * 0.16));
        const sy = h * (0.2 + t * 0.48);
        const rad = 24 * (0.7 + 0.5 * wave);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
        g.addColorStop(0, `rgba(255,241,176,${Math.min(0.75, 0.45 * wave * boost)})`);
        g.addColorStop(0.5, `rgba(207,160,70,${Math.min(0.32, 0.16 * wave * boost)})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Floating golden spotlight dust motes
      for (let i = 0; i <= 11; i++) {
        const ang = marqueePhase * Math.PI * 2 + i * 0.92;
        const mx = w * (0.1 + ((i * 41) % 80) / 100) + Math.cos(ang) * 18;
        const my = h * (0.28 + ((i * 23) % 58) / 100) + Math.sin(ang) * 14;
        const a = (isIntroPlaying ? 0.44 : 0.26) * (0.4 + 0.6 * Math.max(0, Math.sin(ang)));
        ctx.fillStyle = `rgba(246,220,146,${a})`;
        ctx.beginPath();
        ctx.arc(mx, my, 2.2 + (i % 3) * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isIntroPlaying]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#100C18]">
      <img
        src="/assets/images/img_cover_fairground_slide_1796501125716.jpg"
        alt="The Top of the Slide nocturnal painted Helter Skelter fairground tower"
        className="h-full w-full object-cover animate-ken-burns"
      />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(9,11,20,0.78) 0%, rgba(9,11,20,0.32) 22%, rgba(9,11,20,0.08) 48%, rgba(13,9,8,0.45) 74%, rgba(12,8,6,0.82) 90%, rgba(8,5,4,0.94) 100%)',
        }}
      />
    </div>
  );
}

function NowhereLandYellowSubmarineBackdrop({
  fullGateHero,
  matchIndex,
}: {
  fullGateHero: boolean;
  matchIndex: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const idx = Math.max(0, Math.min(NOWHERE_LAND_PALETTES.length - 1, matchIndex));
  const palette = NOWHERE_LAND_PALETTES[idx];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const vivid = fullGateHero ? 1.0 : 0.9;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = now - start;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const twoPi = Math.PI * 2;
      const wavePhase = (elapsed % 9000) / 9000;
      const driftPhase = (elapsed % 14000) / 14000;
      const wobbleRaw = (elapsed % 11600) / 5800;
      const wobblePhase = wobbleRaw <= 1 ? wobbleRaw : 2 - wobbleRaw;

      // 1. Vivid psychedelic vertical gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, palette.bgTop);
      bgGrad.addColorStop(0.5, palette.bgMid);
      bgGrad.addColorStop(1, palette.bgBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Pulsing radial aura blobs
      const bx = Math.sin(wavePhase * twoPi) * w * 0.14;
      const by = Math.cos(wavePhase * twoPi) * h * 0.08;
      const blob1 = ctx.createRadialGradient(w * 0.2 + bx, h * 0.22 + by, 0, w * 0.2 + bx, h * 0.22 + by, w * 0.6);
      blob1.addColorStop(0, `${palette.accentPrimary}66`);
      blob1.addColorStop(1, 'transparent');
      ctx.fillStyle = blob1;
      ctx.fillRect(0, 0, w, h);

      const blob2 = ctx.createRadialGradient(w * 0.82 - bx, h * 0.74 - by, 0, w * 0.82 - bx, h * 0.74 - by, w * 0.64);
      blob2.addColorStop(0, `${palette.accentSecondary}60`);
      blob2.addColorStop(1, 'transparent');
      ctx.fillStyle = blob2;
      ctx.fillRect(0, 0, w, h);

      // 3. Undulating 1968 op-art ribbons
      for (let r = 0; r < 5; r++) {
        const baseY = h * (0.14 + r * 0.19);
        const amp = 22 + (r % 3) * 14;
        const freq = 2.0 + (r % 2) * 1.1;
        ctx.strokeStyle =
          r % 3 === 0 ? `${palette.accentPop}58` : r % 3 === 1 ? `${palette.accentPrimary}4D` : `${palette.accentSecondary}4D`;
        ctx.lineWidth = 7 + (r % 2) * 4;
        ctx.beginPath();
        const steps = 32;
        for (let s = 0; s <= steps; s++) {
          const x = (w * s) / steps;
          const y = baseY + Math.sin((s / steps) * freq * twoPi + wavePhase * twoPi + r * 1.1) * amp;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // 4. Spinning pop-art sunbursts
      const drawSunburst = (cx: number, cy: number, radius: number, spin: number, color: string) => {
        ctx.fillStyle = color;
        const rays = 14;
        for (let i = 0; i < rays; i++) {
          const a0 = spin + (i * twoPi) / rays;
          const a1 = a0 + twoPi / (rays * 2.4);
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius);
          ctx.lineTo(cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius);
          ctx.closePath();
          ctx.fill();
        }
      };
      drawSunburst(w * 0.9, h * 0.12, Math.max(w, h) * 0.34, driftPhase * twoPi, `${palette.accentPop}3D`);
      drawSunburst(w * 0.1, h * 0.88, Math.max(w, h) * 0.36, -driftPhase * twoPi, `${palette.accentPrimary}38`);

      // 5. Floating Sea of Holes portals
      const holes: Array<[number, number, number]> = [
        [0.16, 0.28, 30],
        [0.84, 0.34, 40],
        [0.24, 0.68, 36],
        [0.78, 0.8, 28],
        [0.52, 0.14, 22],
      ];
      holes.forEach(([fx, fy, baseRad], i) => {
        const hx = w * fx + Math.cos(driftPhase * twoPi + i * 1.4) * 24;
        const hy = h * fy + Math.sin(wavePhase * twoPi + i * 1.2) * 20;
        const rad = baseRad * (0.88 + 0.22 * wobblePhase);

        ctx.strokeStyle = `${palette.accentSecondary}99`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(hx, hy, rad * 1.36, 0, twoPi);
        ctx.stroke();

        ctx.strokeStyle = `${palette.accentPop}B8`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(hx, hy, rad * 1.1, 0, twoPi);
        ctx.stroke();

        ctx.fillStyle = `rgba(10,15,20,${0.84 * vivid})`;
        ctx.beginPath();
        ctx.arc(hx, hy, rad * 0.9, 0, twoPi);
        ctx.fill();

        ctx.fillStyle = `${palette.accentPop}BF`;
        ctx.beginPath();
        ctx.arc(hx - rad * 0.3, hy - rad * 0.28, rad * 0.22, 0, twoPi);
        ctx.fill();
      });

      // 6. Rising translucent bubbles
      for (let b = 0; b <= 13; b++) {
        const bxPos = w * (0.06 + ((b * 43) % 88) / 100) + Math.sin(wavePhase * twoPi + b) * 14;
        const byPos = h * (1.05 - ((driftPhase + b * 0.085) % 1.15));
        const br = 6 + (b % 4) * 5;
        ctx.fillStyle = b % 2 === 0 ? `${palette.accentPop}3D` : `${palette.accentSecondary}3D`;
        ctx.beginPath();
        ctx.arc(bxPos, byPos, br, 0, twoPi);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [fullGateHero, palette]);

  return <canvas ref={canvasRef} className="fixed inset-0 h-full w-full pointer-events-none" />;
}

export function EraBackdropCanvas({
  era,
  palette,
  fullGateHero = false,
  isNowhereLandEra6 = false,
  nowhereLandMatchIndex = 0,
}: {
  era: BeatlesEraMeta;
  palette: EraPalette;
  fullGateHero?: boolean;
  isNowhereLandEra6?: boolean;
  nowhereLandMatchIndex?: number;
}) {
  if (isNowhereLandEra6) {
    return (
      <NowhereLandYellowSubmarineBackdrop
        fullGateHero={fullGateHero}
        matchIndex={nowhereLandMatchIndex}
      />
    );
  }

  const isWhiteAlbum = era.id === BeatlesEraId.ERA_4_WHITE_ALBUM;
  const isAbbeyRoad = era.id === BeatlesEraId.ERA_5_ABBEY_ROAD;

  const scrimGradient = fullGateHero
    ? isWhiteAlbum
      ? 'linear-gradient(to bottom, rgba(247,245,240,0.82) 0%, rgba(247,245,240,0.38) 35%, rgba(247,245,240,0.40) 65%, rgba(247,245,240,0.92) 100%)'
      : 'linear-gradient(to bottom, rgba(13,9,8,0.78) 0%, rgba(13,9,8,0.28) 35%, rgba(13,9,8,0.28) 65%, rgba(12,8,6,0.92) 100%)'
    : isAbbeyRoad
      ? 'linear-gradient(to bottom, rgba(26,36,27,0.48) 0%, rgba(43,34,20,0.56) 50%, rgba(22,28,24,0.68) 100%)'
      : isWhiteAlbum
        ? 'linear-gradient(to bottom, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.90) 50%, rgba(255,255,255,0.95) 100%)'
        : `linear-gradient(to bottom, ${palette.background}C8 0%, ${palette.background}D8 50%, ${palette.background}E6 100%)`;

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none" style={{ backgroundColor: palette.background }}>
      <img
        src={era.posterImage}
        alt={`${era.title} painted Beatles era scene`}
        className={`h-full w-full object-cover transition-opacity duration-500 ${fullGateHero ? 'animate-ken-burns' : 'scale-[1.02]'}`}
      />
      <div className="absolute inset-0 transition-all duration-500" style={{ background: scrimGradient }} />
    </div>
  );
}
