import { LEVELS } from './levels';
import {
  distSq,
  hitsSpikeStrip,
  PHYSICS,
  resolveCircleRect,
  updateMovingPlatform,
} from './physics';
import { renderGame } from './renderer';
import { sound } from './sound';
import { loadSaveData, persistSaveData } from './storage';
import { BALL_COLORS, PROP_COLORS } from './theme';
import type {
  BallState,
  GameSnapshot,
  LevelDefinition,
  MovingPlatformState,
  Particle,
  SaveData,
  ScreenState,
  SpringPadState,
} from './types';

/**
 * GameEngine
 * ----------
 * Owns the requestAnimationFrame loop, keyboard/touch input, physics updates,
 * audio triggers, camera tracking, and canvas rendering.
 * Pushes lightweight snapshots to React only when HUD/UI values change.
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: (snapshot: GameSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private worldTime = 0;
  private snapshotTimer = 0;

  private screen: ScreenState = 'start';
  private levelIndex = 0;
  private level: LevelDefinition = LEVELS[0];
  private saveData: SaveData;

  private ball!: BallState;
  private movingPlatforms: MovingPlatformState[] = [];
  private springs: SpringPadState[] = [];
  private starsCollected: boolean[] = [];
  private activeCheckpoint = -1;
  private particles: Particle[] = [];

  private lives = PHYSICS.maxLives;
  private deaths = 0;
  private elapsedSeconds = 0;
  private isNewBestTime = false;
  private hurtRespawnTimer = 0;
  private dustCooldown = 0;

  private cameraX = 0;
  private cameraY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private viewWidth = 1280;
  private viewHeight = 720;
  private scale = 1;

  // Active keyboard / touch inputs
  private keys = {
    left: false,
    right: false,
    jumpHeld: false,
  };
  private touchInput = {
    left: false,
    right: false,
  };

  constructor(canvas: HTMLCanvasElement, onSnapshot: (snapshot: GameSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;

    this.saveData = loadSaveData();
    sound.setMuted(this.saveData.muted);

    this.loadLevel(0, false);
    this.handleResize();
    this.attachEvents();
    this.emitSnapshot();
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      // Clamp dt so tab-switching never causes huge physics leaps
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.draw();

      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
  }

  // -------------------------------------------------------------------------
  // Public UI Actions
  // -------------------------------------------------------------------------

  public openStart(): void {
    sound.unlock();
    sound.playClick();
    this.screen = 'start';
    this.loadLevel(0, false);
    this.emitSnapshot();
  }

  public openLevelSelect(): void {
    sound.unlock();
    sound.playClick();
    this.screen = 'levels';
    this.emitSnapshot();
  }

  public startLevel(index: number): void {
    sound.unlock();
    sound.playClick();
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.loadLevel(safeIndex, true);
    this.screen = 'playing';
    this.emitSnapshot();
  }

  public restartLevel(): void {
    sound.unlock();
    sound.playClick();
    this.loadLevel(this.levelIndex, true);
    this.screen = 'playing';
    this.emitSnapshot();
  }

  public nextLevel(): void {
    sound.unlock();
    sound.playClick();
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, true);
      this.screen = 'playing';
    } else {
      this.screen = 'levels';
    }
    this.emitSnapshot();
  }

  public togglePause(): void {
    sound.unlock();
    if (this.screen === 'playing') {
      sound.playClick();
      this.screen = 'paused';
      this.clearHeldInputs();
      this.emitSnapshot();
    } else if (this.screen === 'paused') {
      sound.playClick();
      this.screen = 'playing';
      this.emitSnapshot();
    }
  }

  public toggleMute(): void {
    sound.unlock();
    const nextMuted = !this.saveData.muted;
    this.saveData = { ...this.saveData, muted: nextMuted };
    sound.setMuted(nextMuted);
    persistSaveData(this.saveData);
    if (!nextMuted) sound.playClick();
    this.emitSnapshot();
  }

  public setTouchMove(dir: 'left' | 'right', active: boolean): void {
    sound.unlock();
    this.touchInput[dir] = active;
  }

  public triggerTouchJump(active: boolean): void {
    sound.unlock();
    if (active && !this.keys.jumpHeld) {
      this.queueJump();
    } else if (!active && this.keys.jumpHeld) {
      this.releaseJump();
    }
    this.keys.jumpHeld = active;
  }

  // -------------------------------------------------------------------------
  // Level Setup & Respawning
  // -------------------------------------------------------------------------

  private loadLevel(index: number, resetStats: boolean): void {
    this.levelIndex = index;
    this.level = LEVELS[index];

    this.movingPlatforms = this.level.movingPlatforms.map((mp) => ({
      ...mp,
      startX: mp.x,
      startY: mp.y,
      prevX: mp.x,
      prevY: mp.y,
      vx: 0,
      vy: 0,
    }));

    this.springs = (this.level.springs ?? []).map((sp) => ({
      ...sp,
      compress: 0,
    }));

    this.starsCollected = this.level.stars.map(() => false);
    this.activeCheckpoint = -1;
    this.particles = [];
    this.hurtRespawnTimer = 0;
    this.shakeTimer = 0;
    this.clearHeldInputs();

    if (resetStats) {
      this.lives = PHYSICS.maxLives;
      this.deaths = 0;
      this.elapsedSeconds = 0;
      this.isNewBestTime = false;
    }

    this.spawnBall(this.level.spawn.x, this.level.spawn.y, false);
    this.snapCameraToBall();
  }

  private spawnBall(x: number, y: number, invulnerable: boolean): void {
    this.ball = {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: PHYSICS.ballRadius,
      angle: 0,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      scaleX: 1,
      scaleY: 1,
      lookDir: 1,
      blinkTimer: 2.2,
      hurtTimer: 0,
      invulnTimer: invulnerable ? 1.15 : 0,
      ridingPlatformIndex: -1,
    };
  }

  private getCurrentSpawn(): { x: number; y: number } {
    if (
      this.activeCheckpoint >= 0 &&
      this.level.checkpoints &&
      this.level.checkpoints[this.activeCheckpoint]
    ) {
      const cp = this.level.checkpoints[this.activeCheckpoint];
      return { x: cp.x, y: cp.y - PHYSICS.ballRadius - 12 };
    }
    return this.level.spawn;
  }

  // -------------------------------------------------------------------------
  // Main Loop Update
  // -------------------------------------------------------------------------

  private update(dt: number): void {
    // Freeze world animation only while paused
    if (this.screen === 'paused') return;

    this.worldTime += dt;

    // Move platforms continuously so menu backdrop feels alive
    for (const mp of this.movingPlatforms) {
      updateMovingPlatform(mp, this.worldTime, dt);
    }

    // Update spring pad bounce-back animations
    for (const sp of this.springs) {
      if (sp.compress > 0) {
        sp.compress = Math.max(0, sp.compress - dt * 3.8);
      }
    }

    // Update particles on every non-paused screen (keeps victory confetti fluttering!)
    this.updateParticles(dt);

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Idle cheerful bouncing preview on Start / Level Select screens
    if (this.screen === 'start' || this.screen === 'levels') {
      this.updateTitlePreview(dt);
      return;
    }

    if (this.screen === 'victory') {
      const restY = this.level.goal.y - this.ball.radius;
      const happyHop = Math.abs(Math.sin(this.worldTime * 5.2)) * 26;
      this.ball.x += (this.level.goal.x - this.ball.x) * Math.min(1, dt * 6);
      this.ball.y = restY - happyHop;
      this.ball.scaleX = happyHop < 4 ? 1.12 : 0.96;
      this.ball.scaleY = happyHop < 4 ? 0.88 : 1.05;
      this.updateBallVisuals(dt);
      this.updateCamera(dt);
      return;
    }

    if (this.screen !== 'playing') return;

    this.elapsedSeconds += dt;

    // Handle brief hurt/respawn pause after hitting spikes or falling
    if (this.hurtRespawnTimer > 0) {
      this.hurtRespawnTimer -= dt;
      if (this.hurtRespawnTimer <= 0) {
        if (this.lives <= 0) {
          this.screen = 'gameover';
          sound.playGameOver();
          this.emitSnapshot();
        } else {
          const sp = this.getCurrentSpawn();
          this.spawnBall(sp.x, sp.y, true);
          this.emitSnapshot();
        }
      }
      this.updateCamera(dt);
      return;
    }

    // Step physics in two small substeps for rock-solid collision accuracy
    const substeps = 2;
    const subDt = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      this.stepPhysics(subDt);
    }

    this.updateBallVisuals(dt);
    this.checkCollectiblesAndHazards();
    this.updateCamera(dt);

    // Update React HUD timer gently (~10x/sec instead of 60x/sec)
    this.snapshotTimer += dt;
    if (this.snapshotTimer >= 0.1) {
      this.snapshotTimer = 0;
      this.emitSnapshot();
    }
  }

  private updateTitlePreview(dt: number): void {
    const firstPlatform = this.level.platforms[0];
    const restY = firstPlatform.y - this.ball.radius;
    const bounce = Math.abs(Math.sin(this.worldTime * 3.1)) * 28;
    this.ball.x = this.level.spawn.x + Math.sin(this.worldTime * 0.7) * 40;
    this.ball.y = restY - bounce;
    this.ball.angle = Math.sin(this.worldTime * 0.7) * 1.4;
    this.ball.lookDir = Math.cos(this.worldTime * 0.7) >= 0 ? 1 : -1;
    this.ball.scaleX = bounce < 4 ? 1.12 : 0.96;
    this.ball.scaleY = bounce < 4 ? 0.88 : 1.04;
    this.updateBallVisuals(dt);

    // Gentle scenic camera drift across Level 1
    const viewW = this.viewWidth / this.scale;
    const targetX = Math.max(0, (Math.sin(this.worldTime * 0.22) * 0.5 + 0.5) * 420 - viewW * 0.05);
    this.cameraX += (targetX - this.cameraX) * Math.min(1, dt * 1.8);
    this.cameraY = firstPlatform.y - (this.viewHeight / this.scale) * 0.72;
  }

  private stepPhysics(dt: number): void {
    const b = this.ball;
    const moveLeft = this.keys.left || this.touchInput.left;
    const moveRight = this.keys.right || this.touchInput.right;
    const inputDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);

    // Carry ball smoothly if standing on a moving platform
    if (b.ridingPlatformIndex >= 0) {
      const mp = this.movingPlatforms[b.ridingPlatformIndex];
      if (mp) {
        b.x += mp.vx * dt;
        b.y += mp.vy * dt;
      }
    }

    // Horizontal acceleration & friction
    const accel = b.grounded ? PHYSICS.accelGround : PHYSICS.accelAir;
    const friction = b.grounded ? PHYSICS.frictionGround : PHYSICS.frictionAir;

    if (inputDir !== 0) {
      b.vx += inputDir * accel * dt;
      b.vx = Math.max(-PHYSICS.maxSpeedX, Math.min(PHYSICS.maxSpeedX, b.vx));
      b.lookDir = inputDir;
    } else if (Math.abs(b.vx) <= friction * dt) {
      b.vx = 0;
    } else {
      b.vx -= Math.sign(b.vx) * friction * dt;
    }

    // Timers for responsive platforming (coyote time + jump buffering)
    if (b.grounded) {
      b.coyoteTimer = PHYSICS.coyoteTime;
    } else {
      b.coyoteTimer = Math.max(0, b.coyoteTimer - dt);
    }

    if (b.jumpBufferTimer > 0) {
      b.jumpBufferTimer = Math.max(0, b.jumpBufferTimer - dt);
      if (b.coyoteTimer > 0) {
        this.performJump();
      }
    }

    // Gravity
    b.vy = Math.min(PHYSICS.maxFallSpeed, b.vy + PHYSICS.gravity * dt);

    // Integrate position
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Keep ball inside left & right world edges
    if (b.x < b.radius) {
      b.x = b.radius;
      if (b.vx < 0) b.vx = 0;
    } else if (b.x > this.level.worldWidth - b.radius) {
      b.x = this.level.worldWidth - b.radius;
      if (b.vx > 0) b.vx = 0;
    }

    // Reset grounded flag and check collisions
    const wasGrounded = b.grounded;
    b.grounded = false;
    b.ridingPlatformIndex = -1;
    let landedImpact = 0;

    for (const p of this.level.platforms) {
      const res = resolveCircleRect(b, p.x, p.y, p.w, p.h);
      if (res.hit && res.hitTop && res.impactVy > landedImpact) {
        landedImpact = res.impactVy;
      }
    }

    this.movingPlatforms.forEach((mp, index) => {
      const res = resolveCircleRect(b, mp.x, mp.y, mp.w, mp.h);
      if (res.hit && res.hitTop) {
        b.ridingPlatformIndex = index;
        if (res.impactVy > landedImpact) {
          landedImpact = res.impactVy;
        }
      }
    });

    // Landing squash, dust puff & soft sound effect
    if (!wasGrounded && b.grounded && landedImpact > 140) {
      const intensity = Math.min(1, (landedImpact - 120) / 560);
      b.scaleX = 1 + intensity * 0.24;
      b.scaleY = 1 - intensity * 0.22;
      sound.playLand(intensity);
      this.spawnDust(b.x, b.y + b.radius, Math.round(4 + intensity * 5));
    }

    // Natural rolling rotation proportional to ground movement
    b.angle += (b.vx * dt) / b.radius;

    // Subtle rolling dust trail at high speed
    this.dustCooldown -= dt;
    if (b.grounded && Math.abs(b.vx) > 220 && this.dustCooldown <= 0) {
      this.dustCooldown = 0.085;
      this.spawnDust(b.x - Math.sign(b.vx) * 10, b.y + b.radius - 2, 1);
    }
  }

  private performJump(): void {
    const b = this.ball;
    b.vy = PHYSICS.jumpVelocity;
    b.grounded = false;
    b.coyoteTimer = 0;
    b.jumpBufferTimer = 0;
    b.ridingPlatformIndex = -1;
    // Playful upward stretch!
    b.scaleX = 0.84;
    b.scaleY = 1.18;
    sound.playJump();
    this.spawnDust(b.x, b.y + b.radius, 5);
  }

  private queueJump(): void {
    if (this.screen !== 'playing' || this.hurtRespawnTimer > 0) return;
    this.ball.jumpBufferTimer = PHYSICS.jumpBufferTime;
  }

  private releaseJump(): void {
    if (this.ball.vy < -180) {
      this.ball.vy *= PHYSICS.jumpCutMultiplier;
    }
  }

  private updateBallVisuals(dt: number): void {
    const b = this.ball;
    // Springy return to circular 1:1 proportions
    const recover = Math.min(1, dt * 13);
    b.scaleX += (1 - b.scaleX) * recover;
    b.scaleY += (1 - b.scaleY) * recover;

    // Periodic blinking eyes
    b.blinkTimer -= dt;
    if (b.blinkTimer <= 0) {
      b.blinkTimer = 2.6 + Math.random() * 2.4;
    }

    if (b.invulnTimer > 0) {
      b.invulnTimer = Math.max(0, b.invulnTimer - dt);
    }
  }

  private checkCollectiblesAndHazards(): void {
    const b = this.ball;

    // 1. Fell into a pit
    if (b.y - b.radius > this.level.killY) {
      this.handleHurt();
      return;
    }

    // 2. Touched a spike strip
    if (b.invulnTimer <= 0) {
      for (const spike of this.level.spikes) {
        if (hitsSpikeStrip(b, spike)) {
          this.handleHurt();
          return;
        }
      }
    }

    // 3. Bounced on a spring pad
    for (const sp of this.springs) {
      const hitX = b.x + b.radius * 0.7 > sp.x && b.x - b.radius * 0.7 < sp.x + sp.w;
      const hitY = b.y + b.radius >= sp.y && b.y - b.radius <= sp.y + sp.h + 12;
      if (hitX && hitY && b.vy >= -120) {
        b.y = sp.y - b.radius - 2;
        b.vy = sp.power ?? PHYSICS.springVelocity;
        b.grounded = false;
        b.scaleX = 0.78;
        b.scaleY = 1.26;
        sp.compress = 1;
        sound.playSpring();
        this.spawnSparkles(sp.x + sp.w / 2, sp.y, '#34D399', 9);
      }
    }

    // 4. Collected a gold star
    this.level.stars.forEach((star, i) => {
      if (this.starsCollected[i]) return;
      if (distSq(b.x, b.y, star.x, star.y) < (b.radius + 20) * (b.radius + 20)) {
        this.starsCollected[i] = true;
        sound.playStar();
        this.spawnSparkles(star.x, star.y, PROP_COLORS.starFill, 14);
        this.emitSnapshot();
      }
    });

    // 5. Activated a checkpoint flag
    if (this.level.checkpoints) {
      this.level.checkpoints.forEach((cp, index) => {
        if (index <= this.activeCheckpoint) return;
        const nearX = Math.abs(b.x - cp.x) < 42;
        const nearY = b.y + b.radius >= cp.y - 80 && b.y - b.radius <= cp.y + 12;
        if (nearX && nearY) {
          this.activeCheckpoint = index;
          sound.playCheckpoint();
          this.spawnSparkles(cp.x, cp.y - 50, PROP_COLORS.checkpointActive, 14);
          this.emitSnapshot();
        }
      });
    }

    // 6. Reached the finish Goal Flag!
    const g = this.level.goal;
    const goalNearX = Math.abs(b.x - g.x) < 46;
    const goalNearY = b.y + b.radius >= g.y - 115 && b.y - b.radius <= g.y + 18;
    if (goalNearX && goalNearY) {
      this.handleVictory();
    }
  }

  private handleHurt(): void {
    if (this.hurtRespawnTimer > 0) return;

    this.lives = Math.max(0, this.lives - 1);
    this.deaths += 1;
    this.ball.hurtTimer = 1;
    this.hurtRespawnTimer = 0.72;
    this.shakeTimer = 0.25;
    this.shakeIntensity = 9;
    this.clearHeldInputs();

    sound.playHurt();
    this.spawnHurtBurst(this.ball.x, Math.min(this.ball.y, this.level.killY - 40));
    this.emitSnapshot();
  }

  private handleVictory(): void {
    this.screen = 'victory';
    this.clearHeldInputs();
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.scaleX = 1.08;
    this.ball.scaleY = 0.94;
    sound.playWin();

    // Burst joyful confetti around the goal flag
    this.spawnConfetti(this.level.goal.x, this.level.goal.y - 75, 42);

    // Save record & unlock next level in localStorage
    const collected = this.starsCollected.filter(Boolean).length;
    const prev = this.saveData.records[this.level.id];
    const prevBestTime = prev?.bestTime ?? null;
    this.isNewBestTime = prevBestTime === null || this.elapsedSeconds < prevBestTime;

    const updatedRecord = {
      completed: true,
      bestStars: Math.max(prev?.bestStars ?? 0, collected),
      bestTime:
        prevBestTime === null
          ? this.elapsedSeconds
          : Math.min(prevBestTime, this.elapsedSeconds),
    };

    this.saveData = {
      ...this.saveData,
      unlockedLevel: Math.max(
        this.saveData.unlockedLevel,
        Math.min(LEVELS.length, this.level.id + 1)
      ),
      records: {
        ...this.saveData.records,
        [this.level.id]: updatedRecord,
      },
    };
    persistSaveData(this.saveData);
    this.emitSnapshot();
  }

  // -------------------------------------------------------------------------
  // Particles
  // -------------------------------------------------------------------------

  private spawnDust(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 90,
        vy: -25 - Math.random() * 60,
        size: 4 + Math.random() * 4,
        color: 'rgba(255, 255, 255, 0.85)',
        alpha: 0.78,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.22,
        gravity: 60,
        shape: 'circle',
        rotation: 0,
        vr: 0,
      });
    }
  }

  private spawnSparkles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 90 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 5 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#FFFFFF' : color,
        alpha: 1,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.28,
        gravity: 280,
        shape: 'star',
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnHurtBurst(x: number, y: number): void {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 120,
        size: 4.5 + Math.random() * 5,
        color: i % 3 === 0 ? '#FF8787' : BALL_COLORS.core,
        alpha: 1,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.25,
        gravity: 680,
        shape: 'circle',
        rotation: 0,
        vr: 0,
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = ['#E83232', '#FACC15', '#22C55E', '#38BDF8', '#FFFFFF', '#FB923C'];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 160 + Math.random() * 260;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 90,
        size: 5 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 1.4 + Math.random() * 0.8,
        gravity: 390,
        shape: i % 4 === 0 ? 'star' : 'rect',
        rotation: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 11,
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  // -------------------------------------------------------------------------
  // Camera & Drawing
  // -------------------------------------------------------------------------

  private snapCameraToBall(): void {
    const vw = this.viewWidth / this.scale;
    const vh = this.viewHeight / this.scale;
    this.cameraX = Math.max(0, Math.min(this.level.worldWidth - vw, this.ball.x - vw * 0.35));
    this.cameraY = Math.max(0, Math.min(this.level.worldHeight - vh, this.ball.y - vh * 0.58));
  }

  private updateCamera(dt: number): void {
    const vw = this.viewWidth / this.scale;
    const vh = this.viewHeight / this.scale;
    // Slight look-ahead toward where the ball is rolling
    const lookAheadX = this.ball.vx * 0.22;
    const rawTargetX = this.ball.x + lookAheadX - vw * 0.38;
    const rawTargetY = this.ball.y - vh * 0.56;

    const maxX = Math.max(0, this.level.worldWidth - vw);
    const maxY = Math.max(0, this.level.worldHeight - vh);
    const targetX = Math.max(0, Math.min(maxX, rawTargetX));
    const targetY = Math.max(-40, Math.min(maxY, rawTargetY));

    const smooth = Math.min(1, dt * 6.5);
    this.cameraX += (targetX - this.cameraX) * smooth;
    this.cameraY += (targetY - this.cameraY) * smooth;
  }

  private draw(): void {
    const shakeMag = this.shakeTimer > 0 ? this.shakeIntensity * (this.shakeTimer / 0.25) : 0;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * shakeMag * 2 : 0;

    renderGame(this.ctx, {
      level: this.level,
      ball: this.ball,
      movingPlatforms: this.movingPlatforms,
      springs: this.springs,
      starsCollected: this.starsCollected,
      activeCheckpoint: this.activeCheckpoint,
      particles: this.particles,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      time: this.worldTime,
      viewWidth: this.viewWidth,
      viewHeight: this.viewHeight,
      scale: this.scale,
      isVictoryPose: this.screen === 'victory',
    });
  }

  // -------------------------------------------------------------------------
  // Events & Resize
  // -------------------------------------------------------------------------

  private attachEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewWidth = window.innerWidth;
    this.viewHeight = window.innerHeight;

    this.canvas.width = Math.round(this.viewWidth * dpr);
    this.canvas.height = Math.round(this.viewHeight * dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Keep roughly ~680 virtual vertical units visible across desktop & laptop screens
    const targetH = this.viewWidth < 700 ? 640 : 680;
    this.scale = Math.max(0.62, Math.min(1.25, this.viewHeight / targetH));
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    sound.unlock();

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.keys.left = true;
      e.preventDefault();
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.keys.right = true;
      e.preventDefault();
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (!this.keys.jumpHeld) {
        this.queueJump();
      }
      this.keys.jumpHeld = true;
      e.preventDefault();
    } else if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.screen === 'playing' || this.screen === 'paused') {
        this.togglePause();
        e.preventDefault();
      }
    } else if (e.code === 'KeyR' && this.screen === 'playing') {
      this.restartLevel();
      e.preventDefault();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.keys.left = false;
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.keys.right = false;
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      this.keys.jumpHeld = false;
      this.releaseJump();
    }
  };

  private handleBlur = (): void => {
    this.clearHeldInputs();
  };

  private clearHeldInputs(): void {
    this.keys.left = false;
    this.keys.right = false;
    this.keys.jumpHeld = false;
    this.touchInput.left = false;
    this.touchInput.right = false;
  }

  private emitSnapshot(): void {
    const progressPercent = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          ((this.ball.x - this.level.spawn.x) / (this.level.goal.x - this.level.spawn.x)) * 100
        )
      )
    );

    this.onSnapshot({
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelId: this.level.id,
      levelName: this.level.name,
      levelDifficulty: this.level.difficulty,
      totalLevels: LEVELS.length,
      lives: this.lives,
      maxLives: PHYSICS.maxLives,
      starsCollected: this.starsCollected.filter(Boolean).length,
      totalStars: this.level.stars.length,
      elapsedSeconds: this.elapsedSeconds,
      deaths: this.deaths,
      muted: this.saveData.muted,
      isFinalLevel: this.levelIndex === LEVELS.length - 1,
      isNewBestTime: this.isNewBestTime,
      checkpointReached: this.activeCheckpoint >= 0,
      progressPercent,
      saveData: this.saveData,
    });
  }
}
