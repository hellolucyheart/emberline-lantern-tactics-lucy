// render.js — the whole screen: board, move and range overlays, the turn
// order strip, the forecast panel a player reads before committing, and
// the title / boon / victory screens around the battle.

import { COLS, ROWS, TERRAIN } from './data.js';
import { activeUnit, key, living, terrainAt, unitAt } from './engine.js';
import { drawPortrait, drawTerrain, drawUnit, roundRect } from './art.js';

export const W = 1280;
export const H = 720;
export const BOARD = { x: 24, y: 96, tile: 68 };
BOARD.w = COLS * BOARD.tile;
BOARD.h = ROWS * BOARD.tile;
export const PANEL = { x: BOARD.x + BOARD.w + 16, y: 96, w: W - (BOARD.x + BOARD.w + 16) - 20, h: BOARD.h };

export const tileCenter = (gx, gy) => [
  BOARD.x + gx * BOARD.tile + BOARD.tile / 2,
  BOARD.y + gy * BOARD.tile + BOARD.tile / 2,
];
export function tileAtPixel(px, py) {
  const gx = Math.floor((px - BOARD.x) / BOARD.tile);
  const gy = Math.floor((py - BOARD.y) / BOARD.tile);
  if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return null;
  return { x: gx, y: gy };
}

const INK = '#f4ead2';
const DIM = '#b8c4d8';
const GOLD = '#ffd98a';

function panelBox(ctx, x, y, w, h, fill = 'rgba(18,26,42,.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.35)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text).split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
}

export function drawButton(ctx, button, hoverId) {
  const hot = button.id === hoverId;
  ctx.save();
  ctx.globalAlpha = button.enabled === false ? 0.45 : 1;
  ctx.fillStyle = button.primary ? (hot ? '#f2c14e' : '#e8b34b') : hot ? '#33465f' : '#24344d';
  roundRect(ctx, button.x, button.y, button.w, button.h, 9);
  ctx.fill();
  ctx.strokeStyle = button.primary ? '#fff3cf' : 'rgba(255,217,138,.5)';
  ctx.lineWidth = hot ? 2.2 : 1.3;
  roundRect(ctx, button.x, button.y, button.w, button.h, 9);
  ctx.stroke();
  ctx.fillStyle = button.primary ? '#26221e' : INK;
  ctx.font = `700 ${button.fontSize || 16}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  ctx.restore();
}

// Buttons for the current screen; main.js hit-tests the same rectangles.
export function screenButtons(view) {
  const buttons = [];
  if (view.screen === 'title') {
    buttons.push({ id: 'play', label: '▶  Walk the Emberline', x: 440, y: 470, w: 400, h: 58, primary: true, fontSize: 22 });
    buttons.push({ id: 'help', label: view.showHelp ? 'Close the field guide' : 'How to play', x: 490, y: view.showHelp ? 640 : 542, w: 300, h: 44, fontSize: 17 });
  } else if (view.screen === 'boon') {
    view.boonChoices.forEach((boon, i) => {
      buttons.push({ id: `boon-${i}`, label: '', x: 190 + i * 310, y: 296, w: 280, h: 250, boon });
    });
  } else if (view.screen === 'victory') {
    buttons.push({ id: 'again', label: '↻  Walk it again (new seed)', x: 440, y: 540, w: 400, h: 56, primary: true, fontSize: 20 });
  } else if (view.screen === 'battle') {
    const px = PANEL.x + 16, pw = PANEL.w - 32;
    if (view.state.over === 'lost') {
      buttons.push({ id: 'retry', label: '↻  Retry this chapter', x: 250, y: 430, w: 320, h: 54, primary: true, fontSize: 19 });
    } else if (view.phase === 'action') {
      const unit = activeUnit(view.state);
      if (unit && unit.cls === 'mender') {
        buttons.push({ id: 'mode-heal', label: view.actionKind === 'heal' ? '♥ Healing…' : '♥ Mend ally', x: px, y: PANEL.y + 352, w: pw / 2 - 6, h: 42 });
        buttons.push({ id: 'mode-attack', label: view.actionKind === 'attack' ? '⚔ Attacking…' : '⚔ Attack', x: px + pw / 2 + 6, y: PANEL.y + 352, w: pw / 2 - 6, h: 42 });
      }
      buttons.push({ id: 'wait', label: 'Wait here  (Space)', x: px, y: PANEL.y + 402, w: pw / 2 - 6, h: 42, primary: true });
      buttons.push({ id: 'back', label: '← Back to move', x: px + pw / 2 + 6, y: PANEL.y + 402, w: pw / 2 - 6, h: 42 });
    } else if (view.phase === 'forecast') {
      buttons.push({ id: 'confirm', label: view.forecast.kind === 'heal' ? '♥ Mend!' : '⚔ Strike!', x: px, y: PANEL.y + 402, w: pw / 2 - 6, h: 46, primary: true, fontSize: 18 });
      buttons.push({ id: 'cancel', label: 'Cancel  (Esc)', x: px + pw / 2 + 6, y: PANEL.y + 402, w: pw / 2 - 6, h: 46 });
    } else if (view.phase === 'move') {
      buttons.push({ id: 'stay', label: 'Stay & act  (Space)', x: px, y: PANEL.y + 402, w: pw / 2 - 6, h: 42, primary: true });
      buttons.push({ id: 'danger', label: view.showDanger ? 'Hide danger  (D)' : 'Danger zone  (D)', x: px + pw / 2 + 6, y: PANEL.y + 402, w: pw / 2 - 6, h: 42 });
    }
  }
  return buttons;
}

function drawBackdrop(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#16233a');
  grad.addColorStop(0.55, '#101a2c');
  grad.addColorStop(1, '#0a1220');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Distant lanterns along a drowned road.
  for (let i = 0; i < 26; i++) {
    const x = (i * 173) % W;
    const y = 18 + ((i * 97) % 52);
    const tw = 0.35 + Math.sin(time / 600 + i * 2.1) * 0.25;
    ctx.fillStyle = `rgba(255,205,110,${tw})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTurnOrder(ctx, view) {
  const { state, time } = view;
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`TURN ORDER · ROUND ${state.round}`, 24, 30);
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('fastest acts first — plan around who is next', 24, 52);
  const upcoming = [];
  for (let i = 0; i < state.order.length && upcoming.length < 10; i++) {
    const unit = state.units.find((u) => u.id === state.order[(state.turnPos + i) % state.order.length]);
    if (unit && unit.alive) upcoming.push(unit);
  }
  upcoming.forEach((unit, i) => {
    const w = i === 0 ? 86 : 64;
    const x = 330 + (i === 0 ? 0 : 92 + (i - 1) * 70);
    if (x + w > 1010) return;
    drawPortrait(ctx, unit, x, 10, w, 72, { active: i === 0, time });
    if (i === 0) {
      ctx.fillStyle = GOLD;
      ctx.font = '700 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('▼ NOW', x + w / 2, 94);
    }
  });
  // Objective chip, top right.
  panelBox(ctx, 1024, 10, 236, 72, 'rgba(24,20,38,.92)');
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('OBJECTIVE', 1040, 32);
  ctx.fillStyle = INK;
  ctx.font = '14.5px Georgia, serif';
  wrapText(ctx, state.chapter.objective, 1040, 52, 208, 17, 1);
  ctx.fillStyle = '#ff9aa8';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText(`Foes left: ${living(state, 'enemy').length} · Wardens: ${living(state, 'player').length}/5`, 1040, 74);
}

function drawBoard(ctx, view) {
  const { state, time } = view;
  // Frame.
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, 12);
  ctx.fill();
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      drawTerrain(ctx, state.map[gy][gx], BOARD.x + gx * BOARD.tile, BOARD.y + gy * BOARD.tile, BOARD.tile, gx, gy, time);
    }
  }
  // Danger zone under everything else.
  if (view.showDanger && view.dangerTiles) {
    ctx.fillStyle = 'rgba(230,69,69,.15)';
    for (const k of view.dangerTiles) {
      const [gx, gy] = k.split(',').map(Number);
      ctx.fillRect(BOARD.x + gx * BOARD.tile + 1, BOARD.y + gy * BOARD.tile + 1, BOARD.tile - 2, BOARD.tile - 2);
    }
  }
  // Move range: blue wash, bright edge, cost pips.
  if (view.phase === 'move' && view.moves) {
    for (const node of view.moves.values()) {
      const x = BOARD.x + node.x * BOARD.tile, y = BOARD.y + node.y * BOARD.tile;
      ctx.fillStyle = 'rgba(80,160,255,.34)';
      ctx.fillRect(x + 1, y + 1, BOARD.tile - 2, BOARD.tile - 2);
      ctx.strokeStyle = 'rgba(150,205,255,.75)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 1.5, y + 1.5, BOARD.tile - 3, BOARD.tile - 3);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath();
      ctx.arc(x + BOARD.tile / 2, y + BOARD.tile / 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (view.hoverPath && view.hoverPath.length > 1) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      view.hoverPath.forEach(([gx, gy], i) => {
        const [cx, cy] = tileCenter(gx, gy);
        if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // Attack / heal reach from the chosen tile: corner brackets, board stays readable.
  if ((view.phase === 'action' || view.phase === 'forecast') && view.reachTiles) {
    const color = view.actionKind === 'heal' ? '#7ec850' : '#ff5a5a';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    for (const k of view.reachTiles) {
      const [gx, gy] = k.split(',').map(Number);
      const x = BOARD.x + gx * BOARD.tile, y = BOARD.y + gy * BOARD.tile, s = BOARD.tile, c = 13;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3 + c); ctx.lineTo(x + 3, y + 3); ctx.lineTo(x + 3 + c, y + 3);
      ctx.moveTo(x + s - 3 - c, y + 3); ctx.lineTo(x + s - 3, y + 3); ctx.lineTo(x + s - 3, y + 3 + c);
      ctx.moveTo(x + s - 3, y + s - 3 - c); ctx.lineTo(x + s - 3, y + s - 3); ctx.lineTo(x + s - 3 - c, y + s - 3);
      ctx.moveTo(x + 3 + c, y + s - 3); ctx.lineTo(x + 3, y + s - 3); ctx.lineTo(x + 3, y + s - 3 - c);
      ctx.stroke();
    }
  }
  // Splash tiles in forecast.
  if (view.phase === 'forecast' && view.forecast?.fc?.splash) {
    const target = view.forecast.defender;
    ctx.fillStyle = 'rgba(255,150,60,.4)';
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const gx = target.x + dx, gy = target.y + dy;
      if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) continue;
      ctx.fillRect(BOARD.x + gx * BOARD.tile + 2, BOARD.y + gy * BOARD.tile + 2, BOARD.tile - 4, BOARD.tile - 4);
    }
  }
  // Grid lines last so tiles stay crisp.
  ctx.strokeStyle = 'rgba(10,16,26,.4)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= COLS; gx++) {
    ctx.beginPath();
    ctx.moveTo(BOARD.x + gx * BOARD.tile, BOARD.y);
    ctx.lineTo(BOARD.x + gx * BOARD.tile, BOARD.y + BOARD.h);
    ctx.stroke();
  }
  for (let gy = 0; gy <= ROWS; gy++) {
    ctx.beginPath();
    ctx.moveTo(BOARD.x, BOARD.y + gy * BOARD.tile);
    ctx.lineTo(BOARD.x + BOARD.w, BOARD.y + gy * BOARD.tile);
    ctx.stroke();
  }
  // Hover + keyboard cursor.
  if (view.hoverTile) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(BOARD.x + view.hoverTile.x * BOARD.tile + 2, BOARD.y + view.hoverTile.y * BOARD.tile + 2, BOARD.tile - 4, BOARD.tile - 4);
  }
  if (view.cursorTile) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(BOARD.x + view.cursorTile.x * BOARD.tile + 4, BOARD.y + view.cursorTile.y * BOARD.tile + 4, BOARD.tile - 8, BOARD.tile - 8);
    ctx.setLineDash([]);
  }
  // Destination marker.
  if (view.dest && (view.phase === 'action' || view.phase === 'forecast')) {
    const [cx, cy] = tileCenter(view.dest.x, view.dest.y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy + BOARD.tile * 0.34, 15, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Units, back row first.
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  const active = activeUnit(state);
  for (const unit of sorted) {
    const override = view.drawPos?.get(unit.id);
    const [cx, cy] = override || tileCenter(unit.x, unit.y);
    const isTarget = view.targetIds?.includes(unit.id);
    if (isTarget && (view.phase === 'action')) {
      const pulse = 3 + Math.sin(time / 180) * 1.6;
      ctx.strokeStyle = view.actionKind === 'heal' ? '#7ec850' : '#ff5a5a';
      ctx.lineWidth = pulse;
      ctx.beginPath();
      ctx.ellipse(cx, cy + BOARD.tile * 0.34, BOARD.tile * 0.42, BOARD.tile * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawUnit(ctx, unit, cx, cy, BOARD.tile, time, {
      active: active && unit.id === active.id && !state.over,
      flash: view.flashIds?.has(unit.id),
    });
    // HP bar + name pill.
    const barW = 46, barX = cx - barW / 2, barY = cy - BOARD.tile * 0.52;
    ctx.fillStyle = 'rgba(8,12,20,.78)';
    roundRect(ctx, barX - 2, barY - 2, barW + 4, 15, 5);
    ctx.fill();
    ctx.fillStyle = '#3a2430';
    ctx.fillRect(barX, barY + 7, barW, 4.5);
    ctx.fillStyle = unit.hp / unit.maxHp > 0.35 ? '#7ec850' : '#e64545';
    ctx.fillRect(barX, barY + 7, barW * Math.max(0, unit.hp / unit.maxHp), 4.5);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 10.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${unit.name} ${unit.hp}/${unit.maxHp}`, cx, barY + 5.5);
  }
  // Projectiles.
  for (const shot of view.projectiles || []) {
    const t = Math.min(1, (time - shot.t0) / shot.dur);
    const x = shot.x1 + (shot.x2 - shot.x1) * t;
    const y = shot.y1 + (shot.y2 - shot.y1) * t - Math.sin(t * Math.PI) * 26;
    ctx.fillStyle = shot.color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shot.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - (shot.x2 - shot.x1) * 0.06, y - (shot.y2 - shot.y1) * 0.06 + 4);
    ctx.stroke();
  }
  // Floating combat text.
  for (const floater of view.floaters || []) {
    const age = (time - floater.t0) / 1300;
    if (age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    ctx.font = `700 ${floater.big ? 27 : 21}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8,12,20,.9)';
    const fy = floater.y - age * 46;
    ctx.strokeText(floater.text, floater.x, fy);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, fy);
    ctx.restore();
  }
  if (view.banner) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,16,28,.72)';
    ctx.fillRect(BOARD.x, BOARD.y + BOARD.h / 2 - 44, BOARD.w, 88);
    ctx.fillStyle = GOLD;
    ctx.font = '700 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(view.banner.title, BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2 + 2);
    ctx.fillStyle = INK;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(view.banner.sub || '', BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2 + 30);
    ctx.restore();
  }
}

function statChip(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,.07)';
  roundRect(ctx, x, y, 64, 40, 7);
  ctx.fill();
  ctx.fillStyle = DIM;
  ctx.font = '700 10.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + 32, y + 14);
  ctx.fillStyle = INK;
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(String(value), x + 32, y + 33);
  ctx.textAlign = 'left';
}

function drawPanel(ctx, view) {
  const { state, time } = view;
  panelBox(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
  const px = PANEL.x + 16;
  const pw = PANEL.w - 32;
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(state.chapter.name, px, PANEL.y + 30);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, state.chapter.intro, px, PANEL.y + 52, pw, 18, 2);

  const unit = activeUnit(state);
  if (unit && !state.over) {
    drawPortrait(ctx, unit, px, PANEL.y + 92, 74, 84, { active: true, time });
    ctx.fillStyle = INK;
    ctx.font = '700 23px Georgia, serif';
    ctx.fillText(`${unit.name} — ${unit.title}`, px + 88, PANEL.y + 116);
    ctx.fillStyle = unit.side === 'player' ? '#9fe08a' : '#ff9aa8';
    ctx.font = '700 14px Georgia, serif';
    const phaseText = unit.side === 'enemy' ? 'THE HOLLOW TIDE MOVES…'
      : view.phase === 'move' ? `YOUR MOVE — blue tiles, Move ${unit.move}`
      : view.phase === 'action' ? (view.actionKind === 'heal' ? 'CHOOSE AN ALLY TO MEND' : `CHOOSE A TARGET — range ${unit.rangeMin}–${unit.rangeMax}`)
      : view.phase === 'forecast' ? 'FORECAST — commit or cancel' : '…';
    ctx.fillText(phaseText, px + 88, PANEL.y + 140);
    ctx.fillStyle = DIM;
    ctx.font = '14.5px Georgia, serif';
    wrapText(ctx, unit.skill, px + 88, PANEL.y + 162, pw - 88, 18, 2);
    const chips = [['HP', `${unit.hp}/${unit.maxHp}`], ['ATK', unit.atk], ['DEF', unit.def],
      ['SPD', unit.spd], ['MOVE', unit.move], ['RANGE', `${unit.rangeMin}–${unit.rangeMax}`]];
    chips.forEach(([label, value], i) => {
      statChip(ctx, px + (i % 6) * 70, PANEL.y + 192, label, value);
    });
  }

  const boxY = PANEL.y + 244;
  ctx.fillStyle = 'rgba(255,255,255,.05)';
  roundRect(ctx, px, boxY, pw, 148, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,.22)';
  roundRect(ctx, px, boxY, pw, 148, 10);
  ctx.stroke();

  if (view.phase === 'forecast' && view.forecast) {
    const { attacker, defender, fc, kind } = view.forecast;
    ctx.fillStyle = GOLD;
    ctx.font = '700 17px Georgia, serif';
    if (kind === 'heal') {
      ctx.fillText(`♥ ${attacker.name} mends ${defender.name}`, px + 14, boxY + 28);
      ctx.fillStyle = INK;
      ctx.font = '700 30px Georgia, serif';
      ctx.fillText(`+${view.forecast.heal} HP`, px + 14, boxY + 70);
      ctx.font = '15px Georgia, serif';
      ctx.fillStyle = DIM;
      ctx.fillText(`${defender.name}: ${defender.hp} → ${Math.min(defender.maxHp, defender.hp + view.forecast.heal)} of ${defender.maxHp} HP. No counter.`, px + 14, boxY + 100);
    } else {
      ctx.fillText(`⚔ ${attacker.name} → ${defender.name} (${defender.title})`, px + 14, boxY + 28);
      const stats = [['DMG', fc.damage], ['HIT', `${fc.hit}%`], ['CRIT', `${fc.crit}%`]];
      stats.forEach(([label, value], i) => {
        const sx = px + 14 + i * 112;
        ctx.fillStyle = DIM;
        ctx.font = '700 12px Georgia, serif';
        ctx.fillText(label, sx, boxY + 52);
        ctx.fillStyle = label === 'DMG' && fc.lethal ? '#ff5a5a' : INK;
        ctx.font = '700 32px Georgia, serif';
        ctx.fillText(String(value), sx, boxY + 84);
      });
      ctx.fillStyle = fc.lethal ? '#ff5a5a' : DIM;
      ctx.font = '700 14.5px Georgia, serif';
      ctx.fillText(fc.lethal ? `Lethal — ${defender.name} falls if it lands.` : `${defender.name} HP ${defender.hp} → ${defender.hp - fc.damage} if it lands.`, px + 14, boxY + 106);
      ctx.fillStyle = '#ffb3ba';
      ctx.font = '14.5px Georgia, serif';
      ctx.fillText(fc.counter
        ? `Counter: ${fc.counter.damage} dmg at ${fc.counter.hit}% hit.`
        : 'No counter — out of their reach, or they fall.', px + 14, boxY + 128);
      if (fc.notes.length) {
        ctx.fillStyle = GOLD;
        ctx.font = 'italic 13.5px Georgia, serif';
        ctx.fillText(fc.notes.join(' · '), px + 14, boxY + 146 - 4);
      }
    }
  } else {
    // Context help + hovered tile / unit card.
    ctx.fillStyle = GOLD;
    ctx.font = '700 16px Georgia, serif';
    const heading = view.phase === 'move' ? 'Move, then strike'
      : view.phase === 'action' ? 'Pick a glowing target'
      : view.phase === 'enemy' ? 'Hold the line…' : 'The road so far';
    ctx.fillText(heading, px + 14, boxY + 28);
    ctx.fillStyle = INK;
    ctx.font = '15px Georgia, serif';
    const help = view.phase === 'move'
      ? 'Click a blue tile to move there (dashed line = path), or stay and act. Forest and ruins give cover; hills hit harder.'
      : view.phase === 'action'
        ? 'Red brackets are weapon range from here. Click a foe to read the exact forecast before you commit.'
        : 'Watch the turn order above: a shade acts before your warden. Flank a foe to hit harder.';
    wrapText(ctx, help, px + 14, boxY + 52, pw - 28, 20, 3);
    if (view.hoverTile) {
      const terrain = terrainAt(state, view.hoverTile.x, view.hoverTile.y);
      const occupant = unitAt(state, view.hoverTile.x, view.hoverTile.y);
      ctx.fillStyle = GOLD;
      ctx.font = '700 14.5px Georgia, serif';
      ctx.fillText(occupant
        ? `${occupant.name} — ${occupant.title} · HP ${occupant.hp}/${occupant.maxHp} · ATK ${occupant.atk} DEF ${occupant.def} SPD ${occupant.spd}`
        : `${terrain.name} — ${terrain.note}`, px + 14, boxY + 128);
    }
  }

  for (const button of screenButtons(view)) {
    if (button.x >= PANEL.x) drawButton(ctx, button, view.hoverButton);
  }

  // Battle log, newest last.
  ctx.fillStyle = DIM;
  ctx.font = '13.5px Georgia, serif';
  const lines = state.log.slice(-4);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? INK : DIM;
    ctx.fillText(line.length > 62 ? `${line.slice(0, 61)}…` : line, px, PANEL.y + PANEL.h - 58 + i * 17);
  });
}

function drawBottomStrip(ctx, view) {
  const y = BOARD.y + BOARD.h + 22;
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click / arrows+Enter: move & strike   ·   Space: wait   ·   Esc: back   ·   D: danger zone   ·   M: mute   ·   R: restart chapter', 24, y);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'right';
  ctx.fillText(view.muted ? 'muted' : '♪ lantern drone on', W - 24, y);
  // Terrain legend.
  const legend = [['F', 'Pine = cover -20%'], ['H', 'Hill = +hit/dmg'], ['R', 'Ruin = cover -15%'], ['L', 'Shrine = heal 4'], ['W', 'Flood = blocked']];
  legend.forEach(([ch, label], i) => {
    const x = 24 + i * 196;
    drawTerrain(ctx, ch, x, y + 12, 30, i, 0, view.time);
    ctx.strokeStyle = 'rgba(255,255,255,.25)';
    ctx.strokeRect(x, y + 12, 30, 30);
    ctx.fillStyle = DIM;
    ctx.textAlign = 'left';
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(label, x + 38, y + 32);
  });
}

function drawTitle(ctx, view) {
  const { state, time } = view;
  // The causeway itself, dimmed, behind the title.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let gy = 0; gy < ROWS; gy++) {
    for (let gx = 0; gx < COLS; gx++) {
      drawTerrain(ctx, state.map[gy][gx], 96 + gx * 99, 40 + gy * 80, 99, gx, gy, time);
    }
  }
  for (const unit of state.units) {
    drawUnit(ctx, unit, 96 + unit.x * 99 + 49, 40 + unit.y * 80 + 40, 86, time, {});
  }
  ctx.restore();
  const veil = ctx.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, 'rgba(8,14,26,.55)');
  veil.addColorStop(0.6, 'rgba(8,14,26,.78)');
  veil.addColorStop(1, 'rgba(8,14,26,.94)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('✦  A TURN-BASED TACTICS ROAD  ✦', W / 2, 118);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 92px Georgia, serif';
  ctx.fillText('EMBERLINE', W / 2, 208);
  ctx.fillStyle = INK;
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('Five lantern wardens. Three drowned maps. One road home.', W / 2, 248);

  const features = [
    ['♟ Initiative turns', 'Fastest acts first — the queue is always on screen.'],
    ['◎ Honest forecasts', 'Damage, hit, crit, cover and counter before you commit.'],
    ['⛰ Terrain decides', 'Pines hide you, hills arm you, shrines mend you.'],
  ];
  features.forEach(([title, text], i) => {
    const x = 150 + i * 340;
    panelBox(ctx, x, 292, 320, 118);
    ctx.fillStyle = GOLD;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(title, x + 160, 332);
    ctx.fillStyle = INK;
    ctx.font = '16px Georgia, serif';
    wrapText(ctx, text, x + 160, 360, 280, 21, 3);
    ctx.textAlign = 'center';
  });

  if (view.showHelp) {
    panelBox(ctx, 240, 424, 800, 258, 'rgba(14,22,38,.97)');
    ctx.fillStyle = GOLD;
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText('Field guide', W / 2, 458);
    ctx.fillStyle = INK;
    ctx.font = '16.5px Georgia, serif';
    ctx.textAlign = 'left';
    const lines = [
      '• On a warden’s turn: click a blue tile to move, then click a foe in red brackets.',
      '• Read the forecast — damage, hit %, crit, why a shot may miss, and the counter.',
      '• Flank: an ally beside your target adds +2 damage and +15% hit.',
      '• Sef charges (+3 after 3+ tiles), Juno shoots farther from hills, Nia splashes,',
      '  Sol mends, and Mira guards neighbours. Shrines heal whoever starts there.',
      '• Rout every foe on all three maps. Between maps, pick a boon and heal.',
      '• Keys: arrows + Enter, Space wait, Esc back, D danger zone, M mute.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 292, 490 + i * 26));
    ctx.textAlign = 'center';
  } else {
    for (const button of screenButtons(view)) drawButton(ctx, button, view.hoverButton);
    ctx.fillStyle = DIM;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Mouse or keyboard · sound on for steel and tide · seed in the URL (?seed=…) replays a road', W / 2, 626);
  }
  if (view.showHelp) {
    for (const button of screenButtons(view).filter((b) => b.id === 'help')) {
      drawButton(ctx, button, view.hoverButton);
    }
  }
}

function drawBoon(ctx, view) {
  const { state, time } = view;
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('✦  THE LANTERN IS LIT  ✦', W / 2, 104);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText(`${state.chapter.name.split('—')[1].trim()} cleared`, W / 2, 164);
  ctx.fillStyle = INK;
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('The wardens rest, mend 60% of their wounds, and choose one boon for the road ahead.', W / 2, 200);
  for (const button of screenButtons(view)) {
    const boon = button.boon;
    const hot = button.id === view.hoverButton;
    panelBox(ctx, button.x, button.y, button.w, button.h, hot ? 'rgba(52,44,24,.96)' : 'rgba(18,26,42,.94)');
    ctx.fillStyle = GOLD;
    ctx.font = '52px Georgia, serif';
    ctx.fillText(boon.icon, button.x + button.w / 2, button.y + 82);
    ctx.fillStyle = '#fff6dd';
    ctx.font = '700 26px Georgia, serif';
    ctx.fillText(boon.name, button.x + button.w / 2, button.y + 128);
    ctx.fillStyle = INK;
    ctx.font = '17px Georgia, serif';
    wrapText(ctx, boon.text, button.x + button.w / 2, button.y + 160, button.w - 44, 23, 4);
    ctx.textAlign = 'center';
    ctx.fillStyle = DIM;
    ctx.font = '14px Georgia, serif';
    ctx.fillText('click to take this boon', button.x + button.w / 2, button.y + button.h - 18);
  }
  const party = state.units.filter((u) => u.side === 'player');
  party.forEach((unit, i) => {
    drawPortrait(ctx, unit, 390 + i * 104, 612, 88, 82, { time, active: unit.alive });
  });
}

function drawVictory(ctx, view) {
  const { state, time } = view;
  ctx.textAlign = 'center';
  for (let i = 0; i < 9; i++) {
    const x = 120 + i * 130;
    const glow = ctx.createRadialGradient(x, 150, 2, x, 150, 70);
    glow.addColorStop(0, 'rgba(255,205,110,.5)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 70, 80, 140, 140);
    drawTerrain(ctx, 'L', x - 26, 118, 52, i, 0, time);
  }
  ctx.fillStyle = GOLD;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('✦  THE ROAD IS LIT AGAIN  ✦', W / 2, 262);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 68px Georgia, serif';
  ctx.fillText('VICTORY', W / 2, 334);
  ctx.fillStyle = INK;
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('Captain Vess is silent, the bell sleeps, and every lantern burns.', W / 2, 374);
  const standing = living(state, 'player').length;
  const rank = view.losses === 0 && view.totalRounds <= 26 ? 'S — Lanternkeeper'
    : view.losses <= 1 ? 'A — Roadwarden' : view.losses <= 3 ? 'B — Ember Walker' : 'C — Still Standing';
  panelBox(ctx, 390, 404, 500, 112);
  ctx.fillStyle = GOLD;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(rank, W / 2, 444);
  ctx.fillStyle = INK;
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`${view.kills} foes routed · ${view.totalRounds} rounds · ${standing} of 5 wardens standing`, W / 2, 476);
  ctx.fillText(`Boons carried: ${view.boonNames.join(', ') || 'none'}`, W / 2, 502);
  for (const button of screenButtons(view)) drawButton(ctx, button, view.hoverButton);
}

export function drawScene(ctx, view) {
  drawBackdrop(ctx, view.time);
  if (view.screen === 'title') { drawTitle(ctx, view); return; }
  if (view.screen === 'boon') { drawBoon(ctx, view); return; }
  if (view.screen === 'victory') { drawVictory(ctx, view); return; }
  drawTurnOrder(ctx, view);
  drawBoard(ctx, view);
  drawPanel(ctx, view);
  drawBottomStrip(ctx, view);
  if (view.state.over === 'lost') {
    ctx.fillStyle = 'rgba(20,8,14,.68)';
    ctx.fillRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9aa8';
    ctx.font = '700 52px Georgia, serif';
    ctx.fillText('THE LANTERNS GO OUT', BOARD.x + BOARD.w / 2, BOARD.y + 250);
    ctx.fillStyle = INK;
    ctx.font = 'italic 20px Georgia, serif';
    ctx.fillText('The tide keeps this stretch of road — for now. Reposition, use cover, flank.', BOARD.x + BOARD.w / 2, BOARD.y + 292);
    for (const button of screenButtons(view)) drawButton(ctx, button, view.hoverButton);
  }
}

export { key as tileKey };
