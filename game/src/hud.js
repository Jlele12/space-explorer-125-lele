// The HUD: fuel and hull bars, the survey credits figure, coordinates, the scanner readout,
// the discovery log panel and the in-world prompts. Every panel is drawn in canvas space.

import { FIELD, FONT, PALETTE } from './config.js';

/** Draw the whole HUD. `state` carries ship, scanner, credits, log, discoveries. */
export function drawHud(ctx, state, prompts) {
  drawBars(ctx, state);
  drawReadout(ctx, state);
  drawScanner(ctx, state);
  drawLog(ctx, state);
  drawPrompts(ctx, prompts);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
}

function drawBars(ctx, state) {
  const { ship } = state;
  panel(ctx, 14, 12, 250, 64);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('FUEL', 26, 32);
  bar(ctx, 26, 37, 220, 9, ship.fuel / ship.maxFuel, fuelColor(ship.fuel / ship.maxFuel));
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('HULL', 26, 62);
  bar(ctx, 26, 67, 220, 9, ship.hull / ship.maxHull, ship.hull < 30 ? PALETTE.bad : PALETTE.good);
  if (ship.scooping) {
    ctx.fillStyle = PALETTE.warn;
    ctx.fillText('SOLAR SCOOP', 130, 32);
  }
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = '#1a2130';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
}

function fuelColor(frac) {
  if (frac < 0.15) return PALETTE.bad;
  if (frac < 0.35) return PALETTE.warn;
  return PALETTE.scan;
}

function drawReadout(ctx, state) {
  const { ship, credits, discoveries, nearest } = state;
  panel(ctx, FIELD.width - 264, 12, 250, 64);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SURVEY CREDITS', FIELD.width - 252, 32);
  ctx.font = `18px ${FONT}`;
  ctx.fillStyle = PALETTE.warn;
  ctx.fillText(`${credits.value.toLocaleString()} cr`, FIELD.width - 252, 54);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`Discovered ${discoveries}`, FIELD.width - 128, 40);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`SECTOR ${sectorLabel(ship.x, ship.y)}`, FIELD.width - 128, 56);
  if (nearest) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`NEAREST: ${nearest.name}`, FIELD.width - 252, 70);
  }
}

function sectorLabel(x, y) {
  const cx = Math.round(x / 1000);
  const cy = Math.round(y / 1000);
  return `${cx >= 0 ? '+' : ''}${cx}${cy >= 0 ? '+' : ''}${cy}`;
}

function drawScanner(ctx, state) {
  const { scanner } = state;
  if (!scanner.active || !scanner.planet) return;
  panel(ctx, FIELD.width / 2 - 130, 96, 260, 34);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`SCANNING ${scanner.planet.name}`, FIELD.width / 2 - 118, 118);
  bar(ctx, FIELD.width / 2 - 118, 122, 236, 5, scanner.progress, PALETTE.scan);
}

function drawLog(ctx, state) {
  const entries = state.log.recent(5);
  const x = 14;
  const lineH = 18;
  const h = entries.length * lineH + 26;
  const y = FIELD.height - h - 14;
  panel(ctx, x, y, 480, h);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SURVEY LOG', x + 12, y + 18);
  ctx.fillStyle = PALETTE.text;
  entries.forEach((entry, i) => {
    ctx.globalAlpha = 0.35 + 0.65 * ((i + 1) / entries.length);
    ctx.fillText(truncate(entry.text, 84), x + 12, y + 36 + i * lineH);
    ctx.globalAlpha = 1;
  });
  if (entries.length === 0) {
    ctx.fillText('No discoveries yet. Hold E near a planet to scan it.', x + 12, y + 36);
  }
}

function truncate(text, max) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function drawPrompts(ctx, prompts) {
  ctx.font = `13px ${FONT}`;
  for (const prompt of prompts) {
    ctx.fillStyle = PALETTE.hudPanel;
    const w = ctx.measureText(prompt).width + 24;
    const x = FIELD.width / 2 - w / 2;
    panel(ctx, x, FIELD.height - 56, w, 28);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'center';
    ctx.fillText(prompt, FIELD.width / 2, FIELD.height - 37);
    ctx.textAlign = 'left';
  }
}
