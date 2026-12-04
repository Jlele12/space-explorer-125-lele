// The survey ship: drift physics, the fuel the solar scoop feeds on, the hull the star
// burns and the debris scuffs. The ship owns no rendering; the camera, the scanner and
// the stations are read from here.

import { SHIP, STAR, STATION, DEBRIS } from './config.js';

export const EVENT_DAMAGED = 1;
export const EVENT_DESTROYED = 2;
export const EVENT_SCOOP = 4;

export function createShip(x = 0, y = 0) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    fuel: SHIP.maxFuel,
    maxFuel: SHIP.maxFuel,
    hull: SHIP.maxHull,
    maxHull: SHIP.maxHull,
    scooping: false,
  };
}

/** Advance the ship one fixed step; world data is read only. Returns EVENT_* flags. */
export function stepShip(ship, dt, dir, galaxy) {
  let events = 0;
  const len = Math.hypot(dir.x, dir.y);
  const thrusting = len > 0 && ship.fuel > 0;
  if (thrusting) {
    ship.vx += (dir.x / len) * SHIP.thrust * dt;
    ship.vy += (dir.y / len) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.burnPerSecond * dt);
  }
  ship.fuel = Math.max(0, ship.fuel - SHIP.idleBurnPerSecond * dt);
  ship.thrusting = thrusting;

  // Drift: a gentle drag keeps the ship answerable without killing the coast.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  if (Math.hypot(ship.vx, ship.vy) > 8 || thrusting) {
    // Ease the nose toward the flight direction so thrust reads as a visible swing.
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, SHIP.turnSnap * dt);
  }

  // Solar scoop and the star's burn: the closer in, the more fuel and the more damage.
  ship.scooping = false;
  for (const system of galaxy.systems) {
    const dist = Math.hypot(system.x - ship.x, system.y - ship.y);
    if (dist < STAR.burnRange) {
      ship.hull -= STAR.damagePerSecond * dt;
      events |= EVENT_DAMAGED;
    } else if (dist < STAR.scoopRange) {
      const gain = STAR.scoopPerSecond * (1 - dist / STAR.scoopRange) * dt;
      ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + gain);
      ship.scooping = true;
      events |= EVENT_SCOOP;
    }
  }

  // Docking: a station patches hull and tops fuel while you hold inside its range.
  for (const station of galaxy.stations) {
    if (Math.hypot(station.x - ship.x, station.y - ship.y) < STATION.range) {
      ship.hull = Math.min(SHIP.maxHull, ship.hull + STATION.repairPerSecond * dt);
      ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + STATION.fuelPerSecond * dt);
    }
  }

  // Debris belts scuff the hull on contact with a rock.
  for (const belt of galaxy.debris) {
    if (Math.hypot(belt.x - ship.x, belt.y - ship.y) > belt.radius + DEBRIS.radius) continue;
    for (const rock of belt.rocks) {
      const rx = belt.x + rock.dx;
      const ry = belt.y + rock.dy;
      if (Math.hypot(rx - ship.x, ry - ship.y) < rock.r + 12) {
        ship.hull -= DEBRIS.damagePerSecond * dt;
        events |= EVENT_DAMAGED;
      }
    }
  }

  if (ship.hull <= 0) {
    ship.hull = 0;
    events |= EVENT_DESTROYED;
  }
  return events;
}
