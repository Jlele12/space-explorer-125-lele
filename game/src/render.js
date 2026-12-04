// The renderer: a parallax starfield, nebula washes, star systems with orbiting planets,
// stations, debris, the Lumen Gate and the survey ship, all in one camera transform, then
// the HUD and the minimap on top. Also draws the title, paused and ended screens.

import { FIELD, FONT, PALETTE, STAR, SCAN } from './config.js';
import { drawHud } from './hud.js';
import { drawMinimap } from './minimap.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.scale(dpr, dpr);

  const stars = makeStarfield();

  /** Resize keeps the 1280x720 logical canvas fitted inside the window. */
  function fit() {
    const scaleX = window.innerWidth / FIELD.width;
    const scaleY = window.innerHeight / FIELD.height;
    const scale = Math.min(scaleX, scaleY);
    canvas.style.width = `${FIELD.width * scale}px`;
    canvas.style.height = `${FIELD.height * scale}px`;
  }
  window.addEventListener('resize', fit);
  fit();

  function draw(state, screen, best) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawBackdrop(state);
    if (screen !== SCREEN_TITLE) drawWorld(state);
    drawOverlays(state, screen, best);
  }

  /** The camera transform: the world is drawn translated by minus the camera. */
  function withCamera(state, fn) {
    ctx.save();
    ctx.translate(FIELD.width / 2 - state.camera.x, FIELD.height / 2 - state.camera.y);
    fn();
    ctx.restore();
  }

  function drawBackdrop(state) {
    // Two parallax star layers keyed off the camera, and two soft nebula washes.
    ctx.fillStyle = PALETTE.deep;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const { x: cx, y: cy } = state.camera;
    for (const layer of stars.layers) {
      const px = -((cx * layer.depth) % FIELD.width);
      const py = -((cy * layer.depth) % FIELD.height);
      ctx.fillStyle = layer.color;
      for (const star of layer.points) {
        let sx = star.x + px;
        let sy = star.y + py;
        if (sx < 0) sx += FIELD.width;
        if (sy < 0) sy += FIELD.height;
        if (sx > FIELD.width) sx -= FIELD.width;
        if (sy > FIELD.height) sy -= FIELD.height;
        ctx.fillRect(sx, sy, star.s, star.s);
      }
    }
    const wash = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    };
    wash(FIELD.width * 0.3 - cx * 0.05, FIELD.height * 0.3 - cy * 0.05, 420, PALETTE.nebula1);
    wash(FIELD.width * 0.75 - cx * 0.08, FIELD.height * 0.65 - cy * 0.08, 520, PALETTE.nebula2);
  }

  function drawWorld(state) {
    withCamera(state, () => {
      drawDebris(state);
      drawSystems(state);
      drawStations(state);
      drawGate(state);
      drawShip(state);
    });
  }

  function drawSystems(state) {
    const { camera } = state;
    for (const system of state.galaxy.systems) {
      // Cull what is far off screen.
      if (Math.abs(system.x - camera.x) > FIELD.width + 800) continue;
      if (Math.abs(system.y - camera.y) > FIELD.height + 800) continue;
      const dim = system.revealed ? 1 : 0.35;
      ctx.save();
      ctx.globalAlpha = dim;
      // Sun with a soft corona.
      const glow = ctx.createRadialGradient(system.x, system.y, system.sunRadius * 0.4, system.x, system.y, system.sunRadius * 4);
      glow.addColorStop(0, system.tint);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(system.x, system.y, system.sunRadius * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = system.tint;
      ctx.beginPath();
      ctx.arc(system.x, system.y, system.sunRadius, 0, Math.PI * 2);
      ctx.fill();

      // Orbits and planets.
      for (const planet of system.planets) {
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.arc(system.x, system.y, planet.orbit, 0, Math.PI * 2);
        ctx.stroke();
        const px = system.x + Math.cos(planet.angle) * planet.orbit;
        const py = system.y + Math.sin(planet.angle) * planet.orbit;
        drawPlanet(px, py, planet);
        if (planet.discovered) {
          ctx.strokeStyle = PALETTE.good;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, planet.radius + 7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // System name over charted systems.
      if (system.revealed) {
        ctx.font = `12px ${FONT}`;
        ctx.fillStyle = 'rgba(232,237,246,0.7)';
        ctx.textAlign = 'center';
        ctx.fillText(system.name, system.x, system.y - system.sunRadius - 14);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    }
  }

  function drawPlanet(px, py, planet) {
    const colors = {
      rocky: '#a58a6f',
      ocean: '#3f8fb0',
      ice: '#bfe3ef',
      gas: '#c79b6e',
      ember: '#d4644a',
      garden: '#69b06a',
    };
    ctx.fillStyle = colors[planet.kind] ?? '#888';
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // A terminator: shade the far side so planets read as spheres.
    const shade = ctx.createRadialGradient(px - planet.radius * 0.5, py - planet.radius * 0.5, planet.radius * 0.2, px, py, planet.radius);
    shade.addColorStop(0, 'rgba(255,255,255,0.18)');
    shade.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    if (planet.kind === 'gas') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(px, py + i * planet.radius * 0.4, planet.radius * 0.9, planet.radius * 0.22, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (planet.kind === 'garden') {
      ctx.strokeStyle = 'rgba(120,220,140,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(px, py, planet.radius * 1.7, planet.radius * 0.5, -0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawStations(state) {
    for (const station of state.galaxy.stations) {
      ctx.strokeStyle = PALETTE.muted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(station.x - 14, station.y - 14, 28, 28);
      ctx.moveTo(station.x - 22, station.y);
      ctx.lineTo(station.x + 22, station.y);
      ctx.moveTo(station.x, station.y - 22);
      ctx.lineTo(station.x, station.y + 22);
      ctx.stroke();
      ctx.font = `11px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.fillText(station.name, station.x, station.y + 34);
      ctx.textAlign = 'left';
    }
  }

  function drawDebris(state) {
    ctx.fillStyle = '#3a4152';
    for (const belt of state.galaxy.debris) {
      if (Math.abs(belt.x - state.camera.x) > FIELD.width + 900) continue;
      for (const rock of belt.rocks) {
        ctx.save();
        ctx.translate(belt.x + rock.dx, belt.y + rock.dy);
        ctx.rotate(rock.spin);
        ctx.fillRect(-rock.r, -rock.r * 0.7, rock.r * 2, rock.r * 1.4);
        ctx.restore();
      }
    }
  }

  function drawGate(state) {
    const gate = state.galaxy.gate;
    const pulse = 1 + Math.sin(state.time * 2) * 0.08;
    const glow = ctx.createRadialGradient(gate.x, gate.y, gate.radius * 0.3, gate.x, gate.y, gate.radius * 2.4);
    glow.addColorStop(0, 'rgba(201,166,255,0.45)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gate;
    ctx.lineWidth = 3;
    for (let ring = 0; ring < 3; ring += 1) {
      const r = gate.radius * pulse * (1 - ring * 0.24);
      ctx.beginPath();
      ctx.arc(gate.x, gate.y, r, state.time * (0.6 + ring * 0.3), state.time * (0.6 + ring * 0.3) + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = PALETTE.gate;
    ctx.textAlign = 'center';
    ctx.fillText(gate.name, gate.x, gate.y - gate.radius - 12);
    ctx.textAlign = 'left';
  }

  function drawShip(state) {
    const { ship, scanner } = state;
    // Scan beam while locked.
    if (scanner.target) {
      ctx.strokeStyle = 'rgba(139,233,253,0.6)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ship.x, ship.y);
      ctx.lineTo(scanner.target.px, scanner.target.py);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Engine flame while thrusting.
    if (ship.thrusting) {
      const flick = 14 + Math.random() * 8;
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-10, -4);
      ctx.lineTo(-10 - flick, 0);
      ctx.lineTo(-10, 4);
      ctx.closePath();
      ctx.fill();
    }
    // The hull: a slim survey wedge with a bright keel and wing lights.
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-12, -3);
    ctx.lineTo(-12, 3);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#123246';
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
    // Solar scoop range hint.
    if (ship.scooping) {
      ctx.strokeStyle = 'rgba(242,201,76,0.4)';
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, STAR.scoopRange * 0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawOverlays(state, screen, best) {
    if (screen === SCREEN_PLAY) {
      drawHud(ctx, state, promptsFor(state));
      drawMinimap(ctx, state.galaxy, state.ship);
      return;
    }
    ctx.fillStyle = 'rgba(4,6,12,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    if (screen === SCREEN_TITLE) {
      ctx.font = `44px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('DRIFTLINE', FIELD.width / 2, FIELD.height / 2 - 110);
      ctx.font = `17px ${FONT}`;
      ctx.fillStyle = PALETTE.scan;
      ctx.fillText('Deep Survey', FIELD.width / 2, FIELD.height / 2 - 76);
      ctx.font = `14px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      const lines = [
        'Fly the survey wedge with WASD or the arrows. Thrust costs fuel; coast to save it.',
        'Skim a star to drink starlight; get too close and the corona burns the hull.',
        'Hold E near a planet to scan it. Discoveries pay credits and the log remembers.',
        'Anomalies chart hidden systems. Dock at relays to patch the hull.',
        `Find the Lumen Gate at the rim with ${10} discoveries to close the survey.`,
      ];
      lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, FIELD.height / 2 - 20 + i * 24));
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`Best survey: ${best.toLocaleString()} cr`, FIELD.width / 2, FIELD.height / 2 + 128);
      ctx.fillStyle = PALETTE.warn;
      ctx.font = `16px ${FONT}`;
      ctx.fillText('Press Space or click to launch', FIELD.width / 2, FIELD.height / 2 + 164);
    } else if (screen === SCREEN_PAUSED) {
      ctx.font = `30px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('Paused', FIELD.width / 2, FIELD.height / 2);
      ctx.font = `14px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Press Space to resume, Esc to stay', FIELD.width / 2, FIELD.height / 2 + 34);
    } else if (screen === SCREEN_OVER || screen === SCREEN_WON) {
      const won = screen === SCREEN_WON;
      ctx.font = `36px ${FONT}`;
      ctx.fillStyle = won ? PALETTE.good : PALETTE.bad;
      ctx.fillText(won ? 'Survey Closed' : 'Survey Lost', FIELD.width / 2, FIELD.height / 2 - 70);
      ctx.font = `16px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`${state.credits.value.toLocaleString()} survey credits · ${state.discoveries} discoveries`, FIELD.width / 2, FIELD.height / 2 - 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(won ? 'The gate takes the log home.' : 'The hull gave out in the dark.', FIELD.width / 2, FIELD.height / 2 + 12);
      ctx.font = `16px ${FONT}`;
      ctx.fillStyle = PALETTE.warn;
      ctx.fillText('Press Space to launch again', FIELD.width / 2, FIELD.height / 2 + 56);
    }
    ctx.textAlign = 'left';
  }

  function promptsFor(state) {
    const prompts = [];
    const { scanner, ship } = state;
    if (scanner.target && !scanner.active && !scanner.target.planet.discovered) {
      prompts.push('Hold E to scan');
    }
    if (ship.fuel < 15) prompts.push('Low fuel — skim a star to refuel');
    return prompts.slice(0, 2);
  }

  return { draw };
}

/** A seeded-looking starfield: three layers of points the camera scrolls at different depths. */
function makeStarfield() {
  function layer(count, depth, color, size) {
    const points = Array.from({ length: count }, () => ({
      x: Math.random() * FIELD.width,
      y: Math.random() * FIELD.height,
      s: size * (0.5 + Math.random()),
    }));
    return { points, depth, color };
  }
  return {
    layers: [
      layer(140, 0.06, 'rgba(255,255,255,0.35)', 1),
      layer(90, 0.14, 'rgba(255,255,255,0.55)', 1.6),
      layer(40, 0.26, 'rgba(255,255,255,0.85)', 2.2),
    ],
  };
}
