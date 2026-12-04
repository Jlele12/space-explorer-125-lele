// The scanner: hold E near a planet to survey it. A finished scan logs the discovery,
// pays survey credits, charts every planet of that system and, when the planet carries
// an anomaly, charts nearby systems the anomaly's signal points at.

import { CREDIT, SCAN } from './config.js';
import { scanTarget } from './galaxy.js';

/** CHART_RADIUS: how far an anomaly's signal charts hidden systems, in world units. */
const CHART_RADIUS = 3200;

export function createScanner() {
  return {
    target: null,   // { planet, system, px, py, dist } while a planet is in range
    planet: null,   // the planet a scan is running on
    progress: 0,    // 0..1
    active: false,
  };
}

/**
 * Advance the scanner one fixed step; returns { text, credits } on a finished scan or null.
 * E held (scanHeld) keeps a scan running; releasing it cancels.
 */
export function stepScanner(scanner, dt, ship, galaxy, scanHeld) {
  scanner.target = scanTarget(galaxy, ship.x, ship.y);

  if (!scanHeld) {
    if (scanner.active) scanner.active = false;
    return null;
  }
  const target = scanner.target;
  if (!target) {
    scanner.active = false;
    return null;
  }
  if (!scanner.active || scanner.planet !== target.planet) {
    scanner.active = true;
    scanner.planet = target.planet;
    scanner.progress = 0;
  }
  if (target.dist > SCAN.range * 1.15) {
    // Drifted out of range: the scan loses its lock.
    scanner.active = false;
    return 'Scan lock lost.';
  }
  scanner.progress += dt / SCAN.seconds;
  if (scanner.progress >= 1) {
    scanner.progress = 0;
    scanner.active = false;
    return finishScan(target, galaxy);
  }
  return null;
}

function finishScan(target, galaxy) {
  const { planet, system } = target;
  if (planet.discovered) return null;
  planet.discovered = true;
  system.revealed = true;

  let value = planet.value;
  let entry = `Surveyed ${planet.name} — ${planet.kindLabel}, +${value} cr.`;
  if (planet.anomaly) {
    value += CREDIT.anomalyBonus;
    entry = `Surveyed ${planet.name} — ${planet.kindLabel} with ${planet.anomaly}, +${value} cr.`;
    entry += ' ' + chartAround(galaxy, system.x, system.y, CHART_RADIUS);
  }
  return { text: entry, credits: value };
}

/** An anomalies' signal charts hidden systems nearby, so discoveries reward going further. */
function chartAround(galaxy, x, y, radius) {
  let charted = 0;
  for (const system of galaxy.systems) {
    if (!system.revealed && Math.hypot(system.x - x, system.y - y) <= radius) {
      system.revealed = true;
      charted += 1;
    }
  }
  return charted > 0
    ? `Anomaly signal charts ${charted} new ${charted === 1 ? 'system' : 'systems'}.`
    : '';
}

/** The survey log panel reads the newest last. */
export function createLog() {
  const entries = [];
  return {
    entries,
    push(text) {
      entries.push({ time: Date.now(), text });
      if (entries.length > 40) entries.shift();
    },
    recent(count) {
      return entries.slice(-count);
    },
  };
}
