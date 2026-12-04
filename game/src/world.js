// The simulation's state owner: galaxy, ship, scanner, log, credits, discoveries. The loop
// calls step() in fixed steps and reads state for rendering; reset() rebuilds from a seed.

import { createRandom } from './random.js';
import { createGalaxy } from './galaxy.js';
import { createShip, stepShip, EVENT_DAMAGED, EVENT_DESTROYED, EVENT_SCOOP } from './ship.js';
import { createScanner, createLog, stepScanner } from './scan.js';
import { CREDIT, GATE } from './config.js';

export const EVENT_HULL_HIT = 1;
export const EVENT_DESTROY = 2;
export const EVENT_DISCOVERY = 4;
export const EVENT_GATE = 8;

export function createWorld(seed) {
  let world = null;

  function reset(newSeed) {
    const rng = createRandom(newSeed);
    const galaxy = createGalaxy(rng);
    world = {
      seed: newSeed,
      rng,
      galaxy,
      ship: createShip(0, 0),
      scanner: createScanner(),
      log: createLog(),
      credits: { value: 0 },
      discoveries: 0,
      time: 0,
      finished: null, // 'dead' | 'gate'
      nearest: null,
      camera: { x: 0, y: 0 },
    };
    log(`Survey launched at ${galaxy.systems[0].name}. Follow the rim to find the Lumen Gate.`);
    return world;
  }

  function log(text) {
    world.log.push(text);
  }

  /** One fixed step. dir is the thrust intent; scanHeld true while E is down. */
  function step(dt, dir, scanHeld) {
    world.time += dt;
    let events = 0;
    const shipEvents = stepShip(world.ship, dt, dir, world.galaxy);
    if (shipEvents & EVENT_DAMAGED) events |= EVENT_HULL_HIT;
    if (shipEvents & EVENT_SCOOP && Math.random() < dt * 2) log('Solar scoop drinking starlight.');
    if (shipEvents & EVENT_DESTROYED) {
      events |= EVENT_DESTROY;
      if (!world.finished) {
        world.finished = 'dead';
        log('Hull breach. The survey ends in silence.');
      }
    }

    const result = stepScanner(world.scanner, dt, world.ship, world.galaxy, scanHeld);
    if (result) {
      world.credits.value += result.credits;
      world.discoveries += 1;
      log(result.text);
      events |= EVENT_DISCOVERY;
    }

    const gate = world.galaxy.gate;
    if (!world.finished && Math.hypot(gate.x - world.ship.x, gate.y - world.ship.y) < GATE.radius) {
      if (world.discoveries >= GATE.requiredDiscoveries) {
        world.finished = 'gate';
        world.credits.value += CREDIT.gateBonus;
        log(`The Lumen Gate answers with ${world.discoveries} discoveries logged. +${CREDIT.gateBonus} cr.`);
        events |= EVENT_GATE;
      }
    }

    world.nearest = nearestSystem(world);
    world.camera.x = world.ship.x;
    world.camera.y = world.ship.y;
    return events;
  }

  function nearestSystem(worldState) {
    let best = null;
    let bestDist = Infinity;
    for (const system of worldState.galaxy.systems) {
      const dist = Math.hypot(system.x - worldState.ship.x, system.y - worldState.ship.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = system;
      }
    }
    return best;
  }

  const initial = reset(seed);
  return {
    state: initial,
    reset,
    step,
    log,
    get seed() {
      return world.seed;
    },
  };
}
