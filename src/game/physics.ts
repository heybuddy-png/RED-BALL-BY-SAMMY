import type { BallState, MovingPlatformState, SpikeStrip } from './types';

/**
 * Physics Constants
 * -----------------
 * Tweak these numbers to change how bouncy, fast, or floaty the red ball feels!
 */
export const PHYSICS = {
  /** Radius of the red ball in pixels */
  ballRadius: 22,
  /** Downward pull of gravity (pixels per second squared) */
  gravity: 1850,
  /** Maximum downward falling speed */
  maxFallSpeed: 1050,
  /** Maximum rolling speed left/right */
  maxSpeedX: 370,
  /** Acceleration on solid ground */
  accelGround: 2650,
  /** Deceleration/friction when no left/right key is held on ground */
  frictionGround: 2250,
  /** Acceleration while airborne */
  accelAir: 1780,
  /** Gentle air drag when releasing direction mid-jump */
  frictionAir: 420,
  /** Upward velocity when jumping */
  jumpVelocity: -700,
  /** Multiplier applied when player releases jump early (for shorter hops) */
  jumpCutMultiplier: 0.52,
  /** Upward velocity when hitting a green spring pad */
  springVelocity: -960,
  /** Grace window (seconds) to jump right after rolling off a ledge */
  coyoteTime: 0.11,
  /** Window (seconds) that remembers a jump press right before landing */
  jumpBufferTime: 0.12,
  /** Starting lives per level attempt */
  maxLives: 3,
};

/**
 * Update a moving platform's position using a smooth sine wave.
 * Also stores frame-to-frame velocity so it can carry the ball cleanly.
 */
export function updateMovingPlatform(p: MovingPlatformState, time: number, dt: number): void {
  p.prevX = p.x;
  p.prevY = p.y;

  // Sine wave mapped smoothly between 0 and 1
  const phase = p.phase ?? 0;
  const wave = 0.5 - 0.5 * Math.cos(time * p.speed * Math.PI + phase);

  p.x = p.startX + p.dx * wave;
  p.y = p.startY + p.dy * wave;

  if (dt > 0) {
    p.vx = (p.x - p.prevX) / dt;
    p.vy = (p.y - p.prevY) / dt;
  }
}

/**
 * Resolves a collision between the circular red ball and an axis-aligned rectangle.
 * Returns collision metadata so the engine can trigger ground state & landing juice.
 */
export function resolveCircleRect(
  ball: BallState,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): { hit: boolean; hitTop: boolean; impactVy: number } {
  // Find the closest point on the rectangle to the ball's center
  const closestX = Math.max(rx, Math.min(ball.x, rx + rw));
  const closestY = Math.max(ry, Math.min(ball.y, ry + rh));

  const dx = ball.x - closestX;
  const dy = ball.y - closestY;
  const distSq = dx * dx + dy * dy;
  const r = ball.radius;

  if (distSq >= r * r) {
    return { hit: false, hitTop: false, impactVy: 0 };
  }

  let nx = 0;
  let ny = 0;
  let overlap = 0;

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    nx = dx / dist;
    ny = dy / dist;
    overlap = r - dist;
  } else {
    // Fallback if center is deeply inside the rectangle: push out via shortest axis
    const leftPen = ball.x - rx;
    const rightPen = rx + rw - ball.x;
    const topPen = ball.y - ry;
    const bottomPen = ry + rh - ball.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
    if (minPen === topPen) {
      ny = -1;
      overlap = topPen + r;
    } else if (minPen === bottomPen) {
      ny = 1;
      overlap = bottomPen + r;
    } else if (minPen === leftPen) {
      nx = -1;
      overlap = leftPen + r;
    } else {
      nx = 1;
      overlap = rightPen + r;
    }
  }

  // Push ball out of the rectangle
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  // Calculate velocity along collision normal
  const velAlongNormal = ball.vx * nx + ball.vy * ny;
  const impactVy = ball.vy;
  const hitTop = ny < -0.55;

  if (velAlongNormal < 0) {
    // Tiny soft bounce when landing hard on top, otherwise clean stop
    const restitution = hitTop && impactVy > 340 ? 0.14 : 0;
    ball.vx -= (1 + restitution) * velAlongNormal * nx;
    ball.vy -= (1 + restitution) * velAlongNormal * ny;
  }

  if (hitTop) {
    ball.grounded = true;
    // Prevent tiny downward bounce jitter when gently resting
    if (Math.abs(ball.vy) < 40) {
      ball.vy = 0;
    }
  }

  return { hit: true, hitTop, impactVy };
}

/**
 * Checks if the red ball touches a spike strip.
 * Uses a slightly forgiving inner hitbox so near-misses feel fair and exciting!
 */
export function hitsSpikeStrip(ball: BallState, spike: SpikeStrip): boolean {
  const padX = 7;
  const padTip = 7;
  const dir = spike.dir ?? 'up';

  const sx = spike.x + padX;
  const sw = Math.max(4, spike.w - padX * 2);
  const sy = dir === 'up' ? spike.y + padTip : spike.y;
  const sh = Math.max(4, spike.h - padTip);

  const closestX = Math.max(sx, Math.min(ball.x, sx + sw));
  const closestY = Math.max(sy, Math.min(ball.y, sy + sh));
  const dx = ball.x - closestX;
  const dy = ball.y - closestY;

  // Use 88% of radius for fair arcade hitboxes
  const effectiveRadius = ball.radius * 0.88;
  return dx * dx + dy * dy < effectiveRadius * effectiveRadius;
}

/** Helper for simple circle-to-point distance check (used for stars & goals). */
export function distSq(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}
