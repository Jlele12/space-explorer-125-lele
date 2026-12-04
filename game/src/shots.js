// Shot staging for screenshots: ?shot=start|scan|chart|gate&seed=N stages that scene instead
// of running the loop, paints the current screen and sets window.__shotReady for the taker.
// The staged states are real game states, built by the game's own code paths.

import { SCREEN_TITLE, SCREEN_PLAY } from './render.js';

const STAGES = {
  start(stage) {
    stage.screen = SCREEN_TITLE;
  },
  scan(stage, world) {
    // Mid-flight inside the launch system, with a scan running and a log of discoveries.
    const system = world.state.galaxy.systems[0];
    const planet = system.planets[0];
    const px = system.x + Math.cos(planet.angle) * planet.orbit;
    const py = system.y + Math.sin(planet.angle) * planet.orbit;
    const ship = world.state.ship;
    ship.x = px - 120;
    ship.y = py - 40;
    ship.vx = 30;
    ship.vy = 6;
    ship.angle = 0.2;
    ship.fuel = 74;
    ship.hull = 92;
    world.state.camera.x = ship.x;
    world.state.camera.y = ship.y;
    // A couple of earlier discoveries so the log and the credits read like a run in progress.
    world.state.credits.value = 205;
    world.state.discoveries = 3;
    world.log('Surveyed Ophetra-2 — Ocean with a grove of glass trees on the night side, +195 cr.');
    world.log('Anomaly signal charts 2 new systems.');
    world.log('Surveyed Veldune-4 — Ice, +120 cr.');
    planet.discovered = true;
    system.revealed = true;
    world.state.scanner.target = { planet: system.planets[1], system, px: system.x + Math.cos(system.planets[1].angle) * system.planets[1].orbit, py: system.y + Math.sin(system.planets[1].angle) * system.planets[1].orbit, dist: 130 };
    world.state.scanner.active = true;
    world.state.scanner.planet = system.planets[1];
    world.state.scanner.progress = 0.55;
    stage.screen = SCREEN_PLAY;
  },
  chart(stage, world) {
    // Deep space between charted systems: the chart, the log and the rim call. The ship
    // coasts past a charted system so the frame shows planets, a relay and the belt.
    const systems = world.state.galaxy.systems;
    const anchor = systems.find((s) => Math.hypot(s.x, s.y) > 5000) ?? systems[3];
    for (const system of systems) {
      if (Math.hypot(system.x - anchor.x, system.y - anchor.y) < 4500) system.revealed = true;
    }
    const ship = world.state.ship;
    ship.x = anchor.x + 310;
    ship.y = anchor.y - 210;
    ship.vx = -18;
    ship.vy = 44;
    ship.angle = Math.PI / 2.4;
    ship.fuel = 46;
    ship.hull = 61;
    world.state.camera.x = ship.x;
    world.state.camera.y = ship.y;
    world.state.credits.value = 1280;
    world.state.discoveries = 9;
    world.log('Surveyed Nyxa-3 — Garden with a beacon older than the chart itself, +210 cr.');
    world.log('Anomaly signal charts 3 new systems.');
    world.log('Surveyed Corvane-5 — Gas Giant with a storm that never moves, +175 cr.');
    world.log('Solar scoop drinking starlight.');
    stage.screen = SCREEN_PLAY;
  },
  gate(stage, world) {
    // The rim: the Lumen Gate dead ahead.
    const gate = world.state.galaxy.gate;
    const ship = world.state.ship;
    ship.x = gate.x - 300;
    ship.y = gate.y + 40;
    ship.vx = 90;
    ship.vy = -8;
    ship.angle = 0;
    ship.fuel = 58;
    ship.hull = 80;
    world.state.camera.x = ship.x;
    world.state.camera.y = ship.y;
    world.state.credits.value = 2310;
    world.state.discoveries = 12;
    world.log('Surveyed Tessaly-7 — Ember with an echo of the survey ship’s own hull code, +170 cr.');
    world.log('The chart names the rim: the Lumen Gate.');
    stage.screen = SCREEN_PLAY;
  },
};

export function stageShot(name, world) {
  const stage = { screen: SCREEN_TITLE };
  (STAGES[name] ?? STAGES.start)(stage, world);
  return stage;
}
