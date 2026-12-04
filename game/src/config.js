// Every tuning number and colour of the deep survey in one place. The playfield is a fixed
// 1280x720 logical canvas the renderer scales to the window; the galaxy is far larger and the
// camera follows the ship through it.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** World extent: the survey chart spans [-HALF, HALF) on both axes. */
export const WORLD = { half: 12000 };

/** The survey ship: thrust, drift and the things that keep it alive. */
export const SHIP = {
  thrust: 300,
  reverse: 140,
  drag: 0.35,            // speed lost per second (fraction of velocity)
  turnSnap: 14,          // how fast the nose follows the flight direction
  maxFuel: 140,
  maxHull: 100,
  burnPerSecond: 5.5,    // fuel spent while thrusting
  idleBurnPerSecond: 0.15,
};

/** Solar scoop: inside this radius of a star the scoop refuels; inside the burn radius it cooks. */
export const STAR = {
  scoopRange: 480,
  scoopPerSecond: 9,
  burnRange: 220,
  damagePerSecond: 14,
};

/** Planetary survey: range, time and what a scan pays. */
export const SCAN = {
  range: 190,
  seconds: 1.6,
  radius: 26,            // planets are drawn at this base radius (type scales it)
};

/** Deep-space stations: docked inside this range they patch hull and top fuel. */
export const STATION = { range: 150, repairPerSecond: 18, fuelPerSecond: 12 };

/** Debris belts: a slow drift of rocks that scuff the hull. */
export const DEBRIS = { damagePerSecond: 7, radius: 340 };

/** The Lumen Gate: the far beacon that ends a survey run. */
export const GATE = { radius: 90, requiredDiscoveries: 10 };

export const CREDIT = { planetBase: 60, anomalyBonus: 90, gateBonus: 400 };

/** How many star systems the generator lays down, and the gate's distance band. */
export const GALAXY = { systems: 26, minSpacing: 1400, anomalyShare: 0.3 };

export const MINIMAP = { size: 190, margin: 14 };

export const PALETTE = {
  backdrop: '#05060d',
  deep: '#0a0d18',
  nebula1: 'rgba(94,79,162,0.10)',
  nebula2: 'rgba(35,102,116,0.10)',
  star: '#ffffff',
  ship: '#7fd8ff',
  flame: '#ffb347',
  hudPanel: 'rgba(10,14,24,0.82)',
  hudLine: '#2b3550',
  text: '#e8edf6',
  muted: '#7f8aa3',
  good: '#69d97e',
  warn: '#f2c94c',
  bad: '#e5534b',
  scan: '#8be9fd',
  gate: '#c9a6ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best survey total is kept between visits (this browser only). */
export const BEST_KEY = 'driftline.best.credits';
