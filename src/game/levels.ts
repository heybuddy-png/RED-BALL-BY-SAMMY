import type { LevelDefinition } from './types';

/**
 * Handcrafted Levels
 * ------------------
 * How to edit or add a level:
 * - Every platform has { x, y, w, h } in world pixels. Remember: Y grows DOWNWARD!
 * - Jump reach guide (so every jump stays fair and fun):
 *     * Normal max jump height: ~132 px
 *     * Normal flat gap distance: ~280 px (keep gaps around 110–190 px)
 *     * Spring pad bounce height: ~249 px
 * - Moving platforms oscillate from (x, y) to (x + dx, y + dy).
 * - Spikes use standard 32px tooth spacing (e.g., w: 64 = 2 spikes, w: 96 = 3 spikes).
 */
export const LEVELS: LevelDefinition[] = [
  // =========================================================================
  // LEVEL 1: Meadow Run (Easy) — Introduces jumps, blocks, spikes, moving platforms & springs
  // =========================================================================
  {
    id: 1,
    name: 'Meadow Run',
    difficulty: 'Easy',
    theme: 'meadow',
    worldWidth: 2700,
    worldHeight: 760,
    killY: 840,
    spawn: { x: 110, y: 450 },
    platforms: [
      { x: 0, y: 520, w: 460, h: 300, kind: 'ground' },
      { x: 580, y: 490, w: 300, h: 330, kind: 'ground' },
      // Small obstacle block on platform 2 to hop over
      { x: 695, y: 435, w: 64, h: 55, kind: 'block' },
      { x: 1005, y: 520, w: 420, h: 300, kind: 'ground' },
      { x: 1950, y: 430, w: 290, h: 390, kind: 'ground' },
      // Elevated finish terrace reached via the spring pad
      { x: 2300, y: 290, w: 400, h: 530, kind: 'ground' },
    ],
    movingPlatforms: [
      { x: 1515, y: 470, w: 140, h: 28, dx: 190, dy: 0, speed: 0.68 },
    ],
    spikes: [
      // Gentle introductory 3-spike patch in the middle of platform 3
      { x: 1165, y: 492, w: 96, h: 28, dir: 'up' },
    ],
    springs: [
      { x: 2120, y: 414, w: 72, h: 16 },
    ],
    stars: [
      { x: 727, y: 355 },
      { x: 1680, y: 380 },
      { x: 2235, y: 215 },
    ],
    checkpoints: [],
    goal: { x: 2565, y: 290 },
  },

  // =========================================================================
  // LEVEL 2: Timber Ridge (Medium) — Obstacles, vertical elevator, checkpoint & higher jumps
  // =========================================================================
  {
    id: 2,
    name: 'Timber Ridge',
    difficulty: 'Medium',
    theme: 'timber',
    worldWidth: 3280,
    worldHeight: 820,
    killY: 900,
    spawn: { x: 100, y: 490 },
    platforms: [
      { x: 0, y: 560, w: 380, h: 320, kind: 'ground' },
      { x: 520, y: 520, w: 220, h: 360, kind: 'ground' },
      { x: 890, y: 480, w: 460, h: 400, kind: 'ground' },
      // Twin obstacle pillars framing a spike pit
      { x: 1015, y: 410, w: 68, h: 70, kind: 'block' },
      { x: 1195, y: 390, w: 68, h: 90, kind: 'block' },
      // Checkpoint terrace after the vertical lift
      { x: 1690, y: 340, w: 360, h: 540, kind: 'ground' },
      // Elevated floating timber bridge
      { x: 2100, y: 245, w: 265, h: 52, kind: 'bridge' },
      // Final goal ridge
      { x: 2890, y: 420, w: 390, h: 460, kind: 'ground' },
      { x: 2960, y: 365, w: 58, h: 55, kind: 'block' },
    ],
    movingPlatforms: [
      { x: 1470, y: 470, w: 130, h: 28, dx: 0, dy: -150, speed: 0.78 },
      { x: 2440, y: 390, w: 135, h: 28, dx: 195, dy: 0, speed: 0.88 },
    ],
    spikes: [
      { x: 1091, y: 452, w: 96, h: 28, dir: 'up' },
      { x: 2195, y: 217, w: 64, h: 28, dir: 'up' },
    ],
    springs: [
      { x: 1950, y: 324, w: 72, h: 16 },
    ],
    stars: [
      { x: 1139, y: 320 },
      { x: 2227, y: 145 },
      { x: 2605, y: 285 },
    ],
    checkpoints: [
      { x: 1815, y: 340 },
    ],
    goal: { x: 3155, y: 420 },
  },

  // =========================================================================
  // LEVEL 3: Cloud Canyon (Challenging) — Paired moving platforms & ceiling spike tunnel
  // =========================================================================
  {
    id: 3,
    name: 'Cloud Canyon',
    difficulty: 'Challenging',
    theme: 'canyon',
    worldWidth: 3690,
    worldHeight: 860,
    killY: 940,
    spawn: { x: 100, y: 500 },
    platforms: [
      { x: 0, y: 570, w: 340, h: 350, kind: 'ground' },
      { x: 505, y: 505, w: 170, h: 415, kind: 'ground' },
      { x: 845, y: 445, w: 230, h: 475, kind: 'ground' },
      // Checkpoint cliff
      { x: 2010, y: 390, w: 330, h: 530, kind: 'ground' },
      // Canyon tunnel floor & overhead beam
      { x: 2405, y: 500, w: 480, h: 420, kind: 'ground' },
      { x: 2465, y: 295, w: 355, h: 48, kind: 'block' },
      // Final canyon summit
      { x: 3205, y: 260, w: 485, h: 660, kind: 'ground' },
      { x: 3300, y: 205, w: 58, h: 55, kind: 'block' },
    ],
    movingPlatforms: [
      // Counter-moving twin platforms across the wide canyon
      { x: 1180, y: 425, w: 125, h: 28, dx: 185, dy: 0, speed: 0.94, phase: 0 },
      { x: 1580, y: 375, w: 125, h: 28, dx: 185, dy: 0, speed: 0.94, phase: Math.PI },
      // Vertical lift to the summit
      { x: 2955, y: 445, w: 130, h: 28, dx: 0, dy: -195, speed: 1.02 },
    ],
    spikes: [
      { x: 928, y: 417, w: 64, h: 28, dir: 'up' },
      // Floor spikes inside the tunnel
      { x: 2525, y: 472, w: 64, h: 28, dir: 'up' },
      { x: 2705, y: 472, w: 64, h: 28, dir: 'up' },
      // Ceiling spikes hanging over the safe center gap
      { x: 2615, y: 343, w: 64, h: 24, dir: 'down' },
      // Summit guard spikes
      { x: 3370, y: 232, w: 96, h: 28, dir: 'up' },
    ],
    springs: [
      { x: 2805, y: 484, w: 68, h: 16 },
    ],
    stars: [
      { x: 960, y: 325 },
      { x: 2647, y: 432 },
      { x: 3020, y: 180 },
    ],
    checkpoints: [
      { x: 2135, y: 390 },
    ],
    goal: { x: 3565, y: 260 },
  },

  // =========================================================================
  // LEVEL 4: Crimson Citadel (Expert) — Multi-tier climb, gauntlet & twin sky elevators
  // =========================================================================
  {
    id: 4,
    name: 'Crimson Citadel',
    difficulty: 'Expert',
    theme: 'citadel',
    worldWidth: 3980,
    worldHeight: 920,
    killY: 1000,
    spawn: { x: 100, y: 605 },
    platforms: [
      { x: 0, y: 680, w: 340, h: 300, kind: 'ground' },
      { x: 480, y: 600, w: 180, h: 380, kind: 'ground' },
      // Lower citadel rampart
      { x: 960, y: 405, w: 420, h: 575, kind: 'ground' },
      { x: 1075, y: 320, w: 60, h: 85, kind: 'block' },
      // Floating spring bastion
      { x: 1530, y: 420, w: 160, h: 52, kind: 'bridge' },
      // Upper checkpoint rampart
      { x: 1750, y: 265, w: 360, h: 715, kind: 'ground' },
      // Spike gauntlet deck
      { x: 2205, y: 480, w: 535, h: 500, kind: 'ground' },
      { x: 2285, y: 410, w: 52, h: 70, kind: 'block' },
      { x: 2450, y: 410, w: 64, h: 70, kind: 'block' },
      { x: 2628, y: 410, w: 52, h: 70, kind: 'block' },
      // Final citadel summit & victory plinth
      { x: 3440, y: 265, w: 300, h: 715, kind: 'ground' },
      { x: 3740, y: 215, w: 240, h: 765, kind: 'ground' },
    ],
    movingPlatforms: [
      { x: 750, y: 580, w: 120, h: 28, dx: 0, dy: -185, speed: 1.08 },
      { x: 2835, y: 420, w: 118, h: 28, dx: 180, dy: 0, speed: 1.12, phase: 0 },
      { x: 3215, y: 470, w: 118, h: 28, dx: 0, dy: -210, speed: 1.08, phase: Math.PI / 2 },
    ],
    spikes: [
      { x: 1150, y: 377, w: 96, h: 28, dir: 'up' },
      { x: 2345, y: 452, w: 96, h: 28, dir: 'up' },
      { x: 2523, y: 452, w: 96, h: 28, dir: 'up' },
      { x: 3550, y: 237, w: 96, h: 28, dir: 'up' },
    ],
    springs: [
      { x: 1575, y: 404, w: 70, h: 16 },
    ],
    stars: [
      { x: 1198, y: 255 },
      { x: 2482, y: 325 },
      { x: 3274, y: 175 },
    ],
    checkpoints: [
      { x: 1885, y: 265 },
    ],
    goal: { x: 3860, y: 215 },
  },
];
