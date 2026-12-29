import { BALL_COLORS, PROP_COLORS, THEMES, type ThemePalette } from './theme';
import type {
  BallState,
  LevelDefinition,
  MovingPlatformState,
  Particle,
  Platform,
  SpikeStrip,
  SpringPadState,
} from './types';

/**
 * Canvas 2D Renderer
 * ------------------
 * Handles drawing the entire game world with rounded shapes, soft shadows,
 * parallax sky scenery, expressive red ball animation, and particle effects.
 */
export interface RenderState {
  level: LevelDefinition;
  ball: BallState;
  movingPlatforms: MovingPlatformState[];
  springs: SpringPadState[];
  starsCollected: boolean[];
  activeCheckpoint: number; // -1 if none yet
  particles: Particle[];
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  viewWidth: number;
  viewHeight: number;
  scale: number;
  isVictoryPose: boolean;
}

/** Draw a rounded rectangle helper. */
function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { level, viewWidth, viewHeight, scale, cameraX, cameraY, shakeX, shakeY, time } = state;
  const theme = THEMES[level.theme];

  ctx.save();

  // 1. Sky backdrop (drawn in screen space so it fills every pixel cleanly)
  drawSkyAndSun(ctx, viewWidth, viewHeight, theme, time);

  // 2. Parallax clouds & rolling distant hills
  drawClouds(ctx, viewWidth, viewHeight, cameraX, theme, time);
  drawParallaxHills(ctx, viewWidth, viewHeight, cameraX, theme);

  // 3. Switch to world camera transform
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-cameraX + shakeX, -cameraY + shakeY);

  // Soft moving-platform travel tracks (behind platforms)
  for (const mp of state.movingPlatforms) {
    drawMovingTrack(ctx, mp, theme);
  }

  // Static ground platforms, bridges & obstacle blocks
  for (const p of level.platforms) {
    drawPlatform(ctx, p, theme);
  }

  // Spikes (upward & downward)
  for (const s of level.spikes) {
    drawSpikes(ctx, s, theme);
  }

  // Moving platforms
  for (const mp of state.movingPlatforms) {
    drawMovingPlatform(ctx, mp, theme, time);
  }

  // Bouncy spring pads
  for (const sp of state.springs) {
    drawSpringPad(ctx, sp);
  }

  // Checkpoints
  if (level.checkpoints) {
    level.checkpoints.forEach((cp, index) => {
      drawCheckpoint(ctx, cp.x, cp.y, index <= state.activeCheckpoint, time);
    });
  }

  // Goal flag at the finish line
  drawGoalFlag(ctx, level.goal.x, level.goal.y, time, state.isVictoryPose);

  // Collectible golden stars
  level.stars.forEach((star, i) => {
    if (!state.starsCollected[i]) {
      drawStar(ctx, star.x, star.y, 16, time + i * 0.9);
    }
  });

  // Ground contact shadow right beneath the ball when near a surface
  drawBallShadow(ctx, state);

  // Hero Red Ball character!
  if (state.ball.hurtTimer <= 0 || state.isVictoryPose) {
    drawRedBall(ctx, state.ball, time, state.isVictoryPose);
  }

  // Particles (dust, sparkles, confetti, hurt shards)
  drawParticles(ctx, state.particles);

  ctx.restore();
  ctx.restore();
}

function drawSkyAndSun(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemePalette,
  time: number
): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.58, theme.skyMid);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft glowing sun positioned gracefully in the upper right sky
  const sunX = w * 0.8;
  const sunY = h * 0.2;
  const pulse = 1 + Math.sin(time * 0.9) * 0.035;

  const halo = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 160 * pulse);
  halo.addColorStop(0, theme.sunGlow);
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 160 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cameraX: number,
  theme: ThemePalette,
  time: number
): void {
  ctx.fillStyle = theme.cloudColor;
  const cloudSeeds = [
    { x: 120, y: 0.14, s: 1.05, speed: 9 },
    { x: 460, y: 0.24, s: 0.85, speed: 12 },
    { x: 820, y: 0.12, s: 1.18, speed: 7 },
    { x: 1180, y: 0.21, s: 0.92, speed: 10 },
    { x: 1560, y: 0.16, s: 1.1, speed: 8 },
  ];
  const span = w + 420;

  for (const c of cloudSeeds) {
    const rawX = c.x - cameraX * 0.08 + time * c.speed;
    const cx = ((rawX % span) + span) % span - 180;
    const cy = h * c.y;
    const s = c.s;

    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy - 12 * s, 32 * s, 0, Math.PI * 2);
    ctx.arc(cx + 62 * s, cy - 4 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 84 * s, cy + 8 * s, 18 * s, 0, Math.PI * 2);
    ctx.arc(cx - 22 * s, cy + 10 * s, 17 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParallaxHills(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cameraX: number,
  theme: ThemePalette
): void {
  const drawLayer = (
    color: string,
    parallax: number,
    baseY: number,
    amp: number,
    wavelength: number,
    offset: number
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const step = 32;
    for (let x = 0; x <= w + step; x += step) {
      const wx = x + cameraX * parallax + offset;
      const y =
        baseY -
        Math.sin(wx / wavelength) * amp -
        Math.sin(wx / (wavelength * 0.48)) * (amp * 0.28);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  };

  drawLayer(theme.hillFar, 0.12, h * 0.72, 48, 220, 0);
  drawLayer(theme.hillMid, 0.22, h * 0.8, 38, 170, 290);
  drawLayer(theme.hillNear, 0.34, h * 0.88, 28, 130, 560);
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  theme: ThemePalette
): void {
  const kind = p.kind ?? 'ground';
  const radius = kind === 'block' ? 14 : 18;

  // Soft drop shadow for polished depth
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;

  if (kind === 'block') {
    roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
    ctx.fillStyle = theme.blockFill;
    ctx.fill();
  } else if (kind === 'bridge') {
    roundRectPath(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.fillStyle = theme.groundFill;
    ctx.fill();
  } else {
    roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
    const bodyGrad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + Math.min(p.h, 240));
    bodyGrad.addColorStop(0, theme.groundFill);
    bodyGrad.addColorStop(1, theme.groundDark);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
  }
  ctx.restore();

  // Clip inner details neatly to platform shape
  ctx.save();
  roundRectPath(ctx, p.x, p.y, p.w, p.h, kind === 'bridge' ? 14 : radius);
  ctx.clip();

  if (kind === 'block') {
    // Beveled inner highlight & crisp border for obstacle blocks
    ctx.strokeStyle = theme.blockHighlight;
    ctx.lineWidth = 4;
    roundRectPath(ctx, p.x + 4, p.y + 4, p.w - 8, p.h - 8, radius - 4);
    ctx.stroke();

    // Subtle stone/wood rivets in corners
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    const inset = 13;
    if (p.w >= 48 && p.h >= 40) {
      for (const rx of [p.x + inset, p.x + p.w - inset]) {
        for (const ry of [p.y + inset, p.y + p.h - inset]) {
          ctx.beginPath();
          ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.strokeStyle = theme.blockBorder;
    ctx.lineWidth = 3;
    roundRectPath(ctx, p.x + 1, p.y + 1, p.w - 2, p.h - 2, radius - 1);
    ctx.stroke();
  } else {
    // Subtle decorative earth pebbles for visual texture
    ctx.fillStyle = theme.groundHighlight;
    ctx.globalAlpha = 0.22;
    const cols = Math.floor(p.w / 70);
    for (let c = 0; c < cols; c++) {
      const px = p.x + 30 + c * 70;
      const py = p.y + 52 + ((c * 37) % 40);
      roundRectPath(ctx, px, py, 26, 12, 6);
      ctx.fill();
      if (p.h > 130) {
        roundRectPath(ctx, px + 14, py + 44, 18, 9, 5);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Lush rounded grass cap along the top edge
    const grassH = kind === 'bridge' ? 16 : 22;
    ctx.fillStyle = theme.grassLip;
    ctx.fillRect(p.x, p.y, p.w, grassH + 5);

    ctx.fillStyle = theme.grassTop;
    ctx.fillRect(p.x, p.y, p.w, grassH);

    // Subtle scalloped grass blades hanging down
    ctx.fillStyle = theme.grassTop;
    const scallopStep = 28;
    for (let gx = p.x + 14; gx < p.x + p.w - 10; gx += scallopStep) {
      ctx.beginPath();
      ctx.arc(gx, p.y + grassH, 9, 0, Math.PI);
      ctx.fill();
    }

    // Soft top rim highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(p.x + 10, p.y + 3, Math.max(0, p.w - 20), 4);
  }

  ctx.restore();

  // Gentle outer contour for crisp figure-ground contrast
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 2;
  roundRectPath(ctx, p.x, p.y, p.w, p.h, kind === 'bridge' ? 14 : radius);
  ctx.stroke();
}

function drawMovingTrack(
  ctx: CanvasRenderingContext2D,
  mp: MovingPlatformState,
  theme: ThemePalette
): void {
  const x1 = mp.startX + mp.w / 2;
  const y1 = mp.startY + mp.h / 2;
  const x2 = x1 + mp.dx;
  const y2 = y1 + mp.dy;

  ctx.save();
  ctx.strokeStyle = theme.trackColor;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 10]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Small endcap dots showing exact travel endpoints
  ctx.setLineDash([]);
  ctx.fillStyle = theme.trackColor;
  ctx.beginPath();
  ctx.arc(x1, y1, 5, 0, Math.PI * 2);
  ctx.arc(x2, y2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMovingPlatform(
  ctx: CanvasRenderingContext2D,
  mp: MovingPlatformState,
  theme: ThemePalette,
  time: number
): void {
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;

  roundRectPath(ctx, mp.x, mp.y, mp.w, mp.h, 11);
  ctx.fillStyle = theme.movingFill;
  ctx.fill();
  ctx.restore();

  // Inner top sheen
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRectPath(ctx, mp.x + 6, mp.y + 4, mp.w - 12, 6, 3);
  ctx.fill();

  // Glowing accent indicator lights along the center
  const pulse = 0.72 + Math.sin(time * 5) * 0.28;
  ctx.fillStyle = theme.movingAccent;
  ctx.globalAlpha = pulse;
  const centerY = mp.y + mp.h / 2 + 1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.arc(mp.x + mp.w / 2 + i * 18, centerY, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crisp trim border
  ctx.strokeStyle = theme.movingTrim;
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, mp.x, mp.y, mp.w, mp.h, 11);
  ctx.stroke();
}

function drawSpikes(
  ctx: CanvasRenderingContext2D,
  spike: SpikeStrip,
  theme: ThemePalette
): void {
  const dir = spike.dir ?? 'up';
  const count = Math.max(1, Math.round(spike.w / 32));
  const toothW = spike.w / count;

  // Warning base plate
  ctx.fillStyle = theme.spikeBase;
  const baseH = 6;
  const baseY = dir === 'up' ? spike.y + spike.h - baseH : spike.y;
  roundRectPath(ctx, spike.x - 1, baseY, spike.w + 2, baseH, 3);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const tx = spike.x + i * toothW;
    const tipX = tx + toothW / 2;
    const tipY = dir === 'up' ? spike.y : spike.y + spike.h;
    const rootY = dir === 'up' ? spike.y + spike.h - baseH + 1 : spike.y + baseH - 1;

    // Left sunlit metallic facet
    ctx.fillStyle = theme.spikeFill;
    ctx.beginPath();
    ctx.moveTo(tx + 2, rootY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX, rootY);
    ctx.closePath();
    ctx.fill();

    // Right shaded metallic facet
    ctx.fillStyle = theme.spikeShade;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tx + toothW - 2, rootY);
    ctx.lineTo(tipX, rootY);
    ctx.closePath();
    ctx.fill();

    // Crisp outline
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + 2, rootY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tx + toothW - 2, rootY);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawSpringPad(ctx: CanvasRenderingContext2D, sp: SpringPadState): void {
  const stretch = Math.sin(sp.compress * Math.PI) * 14;
  const topY = sp.y - stretch;

  // Metallic coil underneath
  ctx.strokeStyle = PROP_COLORS.springCoil;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sp.x + 14, sp.y + sp.h);
  ctx.lineTo(sp.x + sp.w - 14, topY + 10);
  ctx.moveTo(sp.x + sp.w - 14, sp.y + sp.h);
  ctx.lineTo(sp.x + 14, topY + 10);
  ctx.stroke();

  // Bright emerald bouncy cap
  ctx.save();
  ctx.shadowColor = 'rgba(16, 185, 129, 0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  roundRectPath(ctx, sp.x, topY, sp.w, 12, 6);
  ctx.fillStyle = PROP_COLORS.springPad;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = PROP_COLORS.springPadTop;
  roundRectPath(ctx, sp.x + 6, topY + 2, sp.w - 12, 4, 2);
  ctx.fill();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  t: number
): void {
  const bob = Math.sin(t * 3.1) * 5.5;
  const rot = Math.sin(t * 2.2) * 0.16;
  const sy = y + bob;

  ctx.save();
  ctx.translate(x, sy);

  // Soft warm glow
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.9);
  glow.addColorStop(0, PROP_COLORS.starGlow);
  glow.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.48;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  ctx.fillStyle = PROP_COLORS.starFill;
  ctx.fill();
  ctx.strokeStyle = PROP_COLORS.starStroke;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Tiny inner shine
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(-4, -5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  time: number
): void {
  const poleH = 66;
  // Wooden pole
  ctx.fillStyle = PROP_COLORS.poleWood;
  roundRectPath(ctx, x - 3.5, y - poleH, 7, poleH, 3);
  ctx.fill();

  // Pennant flag
  const wave = active ? Math.sin(time * 7) * 4 : Math.sin(time * 2) * 1.5;
  ctx.fillStyle = active ? PROP_COLORS.checkpointActive : PROP_COLORS.checkpointIdle;
  ctx.beginPath();
  ctx.moveTo(x + 3, y - poleH + 6);
  ctx.lineTo(x + 38, y - poleH + 18 + wave);
  ctx.lineTo(x + 3, y - poleH + 34);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Golden finial cap
  ctx.fillStyle = active ? '#FACC15' : '#CBD5E1';
  ctx.beginPath();
  ctx.arc(x, y - poleH, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoalFlag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  celebrating: boolean
): void {
  const poleH = 112;

  // Ground pedestal base
  roundRectPath(ctx, x - 18, y - 10, 36, 12, 5);
  ctx.fillStyle = '#475569';
  ctx.fill();

  // Tall walnut pole
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 3;
  roundRectPath(ctx, x - 4.5, y - poleH, 9, poleH - 6, 4);
  ctx.fillStyle = PROP_COLORS.poleWood;
  ctx.fill();
  ctx.restore();

  // Checkered waving banner
  const flagW = 66;
  const flagH = 42;
  const cols = 4;
  const rows = 3;
  const cellW = flagW / cols;
  const cellH = flagH / rows;
  const speed = celebrating ? 11 : 5;
  const amp = celebrating ? 6.5 : 4;

  ctx.save();
  ctx.translate(x + 4, y - poleH + 8);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const fx = c * cellW;
      const w0 = Math.sin(time * speed - c * 0.7) * amp * (c / cols);
      const w1 = Math.sin(time * speed - (c + 1) * 0.7) * amp * ((c + 1) / cols);
      ctx.fillStyle = (r + c) % 2 === 0 ? PROP_COLORS.flagDark : PROP_COLORS.flagLight;
      ctx.beginPath();
      ctx.moveTo(fx, r * cellH + w0);
      ctx.lineTo(fx + cellW + 0.5, r * cellH + w1);
      ctx.lineTo(fx + cellW + 0.5, (r + 1) * cellH + w1);
      ctx.lineTo(fx, (r + 1) * cellH + w0);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  // Glowing golden sphere finial at the top
  const glow = ctx.createRadialGradient(x, y - poleH, 2, x, y - poleH, 22);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - poleH, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PROP_COLORS.poleCap;
  ctx.beginPath();
  ctx.arc(x, y - poleH, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBallShadow(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { ball, level, movingPlatforms } = state;
  let closestY: number | null = null;

  for (const p of level.platforms) {
    if (ball.x >= p.x - ball.radius * 0.6 && ball.x <= p.x + p.w + ball.radius * 0.6) {
      if (p.y >= ball.y && (closestY === null || p.y < closestY)) {
        closestY = p.y;
      }
    }
  }
  for (const mp of movingPlatforms) {
    if (ball.x >= mp.x - ball.radius * 0.5 && ball.x <= mp.x + mp.w + ball.radius * 0.5) {
      if (mp.y >= ball.y && (closestY === null || mp.y < closestY)) {
        closestY = mp.y;
      }
    }
  }

  if (closestY === null) return;
  const dist = closestY - (ball.y + ball.radius);
  if (dist < -6 || dist > 180) return;

  const factor = Math.max(0.18, 1 - dist / 180);
  ctx.fillStyle = `rgba(15, 23, 42, ${0.28 * factor})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, closestY + 2, ball.radius * 0.92 * factor, 6 * factor, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRedBall(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  time: number,
  isVictoryPose: boolean
): void {
  // Subtle blink during spawn invulnerability
  if (ball.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    return;
  }

  const r = ball.radius;
  ctx.save();
  ctx.translate(ball.x, ball.y);

  // Squash & stretch anchored gracefully at the bottom of the ball
  ctx.translate(0, r * (1 - ball.scaleY));
  ctx.scale(ball.scaleX, ball.scaleY);

  // Rotating glossy red sphere body
  ctx.save();
  ctx.rotate(ball.angle);

  // Main radial gradient giving juicy 3D rounded sheen
  const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.12, 0, 0, r * 1.12);
  bodyGrad.addColorStop(0, '#FF6868');
  bodyGrad.addColorStop(0.38, BALL_COLORS.core);
  bodyGrad.addColorStop(0.84, BALL_COLORS.shadow);
  bodyGrad.addColorStop(1, '#780E0E');

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Clip inner rolling stripe markings so rotation is clearly visible!
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = BALL_COLORS.stripe;
  ctx.fillRect(-r, -5, r * 2, 10);
  ctx.restore();

  ctx.restore();

  // Crisp glossy specular reflection (stays at upper-left like a fixed studio light)
  ctx.fillStyle = BALL_COLORS.gloss;
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.28, r * 0.16, -0.65, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(-r * 0.1, -r * 0.56, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Clean outer cartoon outline
  ctx.strokeStyle = BALL_COLORS.outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Expressive eyes that follow the movement direction!
  const lookOffsetX = ball.lookDir * 4.5;
  const lookOffsetY = Math.max(-3.5, Math.min(3.5, ball.vy * 0.005));
  const isBlinking = ball.blinkTimer < 0.12 && !isVictoryPose;
  const eyeY = -3 + lookOffsetY * 0.6;
  const leftEyeX = -6 + lookOffsetX;
  const rightEyeX = 6 + lookOffsetX;

  if (isVictoryPose) {
    // Happy squinted winning eyes!
    ctx.strokeStyle = BALL_COLORS.outline;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 2, 4.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (isBlinking) {
    ctx.strokeStyle = BALL_COLORS.outline;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.beginPath();
      ctx.moveTo(ex - 4, eyeY);
      ctx.lineTo(ex + 4, eyeY);
      ctx.stroke();
    }
  } else {
    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = BALL_COLORS.eyeWhite;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 4.6, 5.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = BALL_COLORS.outline;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = BALL_COLORS.eyePupil;
      ctx.beginPath();
      ctx.arc(ex + ball.lookDir * 1.6, eyeY + lookOffsetY * 0.45, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Tiny eye catchlight
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + ball.lookDir * 0.8 - 0.6, eyeY - 1.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cheerful smile
  ctx.strokeStyle = BALL_COLORS.mouth;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isVictoryPose) {
    ctx.arc(lookOffsetX, eyeY + 7.5, 6.2, 0.15, Math.PI - 0.15);
  } else {
    ctx.arc(lookOffsetX, eyeY + 6.8, 5, 0.25, Math.PI - 0.25);
  }
  ctx.stroke();

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const pt of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;

    if (pt.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'rect') {
      ctx.fillRect(-pt.size, -pt.size * 0.55, pt.size * 2, pt.size * 1.1);
    } else {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? pt.size : pt.size * 0.45;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}
