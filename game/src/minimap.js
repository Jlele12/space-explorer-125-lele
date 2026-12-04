// The minimap: a corner chart of the whole survey region. Charted systems are dots,
// the ship is a caret, the Lumen Gate a ring, the view rectangle a faint box.

import { FIELD, FONT, MINIMAP, PALETTE, WORLD } from './config.js';

export function drawMinimap(ctx, galaxy, ship) {
  const size = MINIMAP.size;
  const x = FIELD.width - size - MINIMAP.margin;
  const y = FIELD.height - size - MINIMAP.margin;
  const scale = size / (WORLD.half * 2);

  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 6);
  ctx.fill();
  ctx.stroke();
  ctx.clip();

  const px = (wx) => x + (wx + WORLD.half) * scale;
  const py = (wy) => y + (wy + WORLD.half) * scale;

  for (const system of galaxy.systems) {
    if (!system.revealed) continue;
    ctx.fillStyle = system.tint;
    ctx.beginPath();
    ctx.arc(px(system.x), py(system.y), 2, 0, Math.PI * 2);
    ctx.fill();
    if (system.planets.some((p) => p.discovered)) {
      ctx.strokeStyle = PALETTE.good;
      ctx.strokeRect(px(system.x) - 4, py(system.y) - 4, 8, 8);
    }
  }
  for (const station of galaxy.stations) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillRect(px(station.x) - 2, py(station.y) - 2, 4, 4);
  }

  // The gate shows once the ship has come within its chart band or on 8 discoveries.
  ctx.strokeStyle = PALETTE.gate;
  ctx.beginPath();
  ctx.arc(px(galaxy.gate.x), py(galaxy.gate.y), 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(px(ship.x), py(ship.y) - 5);
  ctx.lineTo(px(ship.x) - 4, py(ship.y) + 4);
  ctx.lineTo(px(ship.x) + 4, py(ship.y) + 4);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.font = `10px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('CHART', x + 8, y + 14);
}
