// The survey chart: a seeded field of star systems, each with a sun, two to five planets,
// maybe an anomaly, plus a few deep-space stations and the Lumen Gate at the far rim.
// Everything is plain data the renderers and the scan read; nothing here touches the canvas.

import { WORLD, GALAXY, GATE, SCAN } from './config.js';
import { anomalyText, gateName, planetKindLabel, planetName, stationName, systemName } from './names.js';

export const PLANET_RADIUS = {
  rocky: 14,
  ocean: 18,
  ice: 16,
  gas: 28,
  ember: 15,
  garden: 19,
};

export const PLANET_VALUE = {
  rocky: 60,
  ocean: 75,
  ice: 70,
  gas: 85,
  ember: 80,
  garden: 120,
};

const PLANET_KINDS = Object.keys(PLANET_RADIUS);

export function createGalaxy(rng) {
  const systems = laySystems(rng);
  const stations = layStations(rng, systems);
  const gate = layGate(rng);
  return { systems, stations, gate, debris: layDebris(rng, systems) };
}

function laySystems(rng) {
  const systems = [];
  let attempts = 0;
  // The launch system sits a short hop from the origin, so the first planets are reachable
  // on the opening tank of fuel.
  const firstAngle = rng.range(0, Math.PI * 2);
  systems.push(makeSystem(rng, Math.cos(firstAngle) * 1900, Math.sin(firstAngle) * 1900, 0));
  while (systems.length < GALAXY.systems && attempts < 4000) {
    attempts += 1;
    const x = rng.range(-WORLD.half, WORLD.half);
    const y = rng.range(-WORLD.half, WORLD.half);
    if (Math.hypot(x, y) < 900) continue; // keep the launch point clear
    if (systems.some((s) => Math.hypot(s.x - x, s.y - y) < GALAXY.minSpacing)) continue;
    systems.push(makeSystem(rng, x, y, systems.length));
  }
  return systems;
}

function makeSystem(rng, x, y, index) {
  const name = systemName(rng);
  const tint = rng.pick(['#ffd27f', '#ffb27f', '#cfe6ff', '#ffe9b0', '#ffc4d1']);
  const planets = [];
  const count = rng.int(2, 5);
  for (let i = 0; i < count; i += 1) {
    const kind = rng.pick(PLANET_KINDS);
    const planet = {
      name: planetName(rng),
      kind,
      kindLabel: planetKindLabel(kind),
      orbit: 260 + i * rng.range(110, 170),
      angle: rng.range(0, Math.PI * 2),
      radius: PLANET_RADIUS[kind],
      value: PLANET_VALUE[kind],
      anomaly: rng.chance(GALAXY.anomalyShare) ? anomalyText(rng) : null,
      discovered: false,
      hue: rng.int(0, 359),
    };
    planets.push(planet);
  }
  return {
    id: index,
    name,
    x,
    y,
    sunRadius: rng.range(26, 44),
    tint,
    planets,
    revealed: index === 0, // the launch system starts charted
  };
}

function layStations(rng, systems) {
  const stations = [];
  const count = Math.max(3, Math.floor(systems.length / 8));
  for (let i = 0; i < count; i += 1) {
    const host = systems[(i + 1) * Math.max(1, Math.floor(systems.length / count)) - 1] ?? systems[0];
    const angle = rng.range(0, Math.PI * 2);
    stations.push({
      name: stationName(rng),
      x: host.x + Math.cos(angle) * rng.range(200, 320),
      y: host.y + Math.sin(angle) * rng.range(200, 320),
    });
  }
  return stations;
}

function layDebris(rng, systems) {
  const belts = [];
  for (let i = 0; i < 5; i += 1) {
    const host = rng.pick(systems);
    belts.push({
      x: host.x + rng.range(-800, 800),
      y: host.y + rng.range(-800, 800),
      radius: 340,
      rocks: Array.from({ length: 14 }, () => ({
        dx: rng.range(-340, 340),
        dy: rng.range(-340, 340),
        r: rng.range(5, 14),
        spin: rng.range(0, Math.PI * 2),
      })),
    });
  }
  return belts;
}

function layGate(rng) {
  // The gate sits far from the launch point, near the rim, so the run rewards going further.
  const angle = rng.range(0, Math.PI * 2);
  return {
    name: gateName(),
    x: Math.cos(angle) * WORLD.half * 0.82,
    y: Math.sin(angle) * WORLD.half * 0.82,
    radius: GATE.radius,
  };
}

/** Charted systems within `radius` of a point — what the scanner and the minimap read. */
export function nearbySystems(galaxy, x, y, radius) {
  return galaxy.systems.filter((s) => Math.hypot(s.x - x, s.y - y) <= radius);
}

/** The planet currently inside scan range, or null. Nearest wins. */
export function scanTarget(galaxy, x, y) {
  let best = null;
  let bestDist = SCAN.range;
  for (const system of galaxy.systems) {
    for (const planet of system.planets) {
      const px = system.x + Math.cos(planet.angle) * planet.orbit;
      const py = system.y + Math.sin(planet.angle) * planet.orbit;
      const dist = Math.hypot(px - x, py - y);
      if (dist <= bestDist) {
        bestDist = dist;
        best = { planet, system, px, py, dist };
      }
    }
  }
  return best;
}
