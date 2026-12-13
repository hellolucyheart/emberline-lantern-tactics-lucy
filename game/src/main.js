// main.js — Emberline's conductor: screens, input, animation timing and
// the turn loop. Rules live in engine.js; this file only asks and shows.

import { BOONS, COLS, ROWS } from './data.js';
import {
  activeUnit, chooseAction, createBattle, endActivation, forecast,
  healAmount, key, legalMoves, living, manhattan, rangeFrom,
  resolveAttack, resolveHeal, targetsFrom, threatTiles, unitAt,
} from './engine.js';
import { drawScene, screenButtons, tileAtPixel, tileCenter } from './render.js';
import { applyShot } from './shots.js';
import { isMuted, setMuted, sfx, startDrone, weaponSound } from './audio.js';

const canvas = document.getElementById('emberline');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || `road-${Math.floor(Math.random() * 1e9)}`;
const shot = params.get('shot');

const game = {
  screen: 'title', showHelp: false, seed,
  chapterIndex: 0, boons: [], boonChoices: [], boonNames: [],
  state: createBattle(0, seed, []),
  phase: 'move', dest: null, movedTiles: 0, actionKind: 'attack',
  forecast: null, hoverTile: null, hoverPath: null, hoverButton: null,
  cursorTile: null, showDanger: false, banner: null,
  floaters: [], projectiles: [], flashIds: new Set(), drawPos: new Map(),
  busy: false, kills: 0, losses: 0, totalRounds: 0,
  chapterStartCarry: null, chapterStartBoons: [], dangerCache: null,
  muted: false,
};
window.__emberline = game;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => performance.now();

function banner(title, sub, ms = 1300) {
  game.banner = { title, sub };
  setTimeout(() => { if (game.banner?.title === title) game.banner = null; }, ms);
}

function floater(unit, text, color, big = false) {
  const [x, y] = tileCenter(unit.x, unit.y);
  game.floaters.push({ x, y: y - 34, text, color, big, t0: now() });
}

function startChapter(index, carryHp) {
  game.chapterIndex = index;
  game.chapterStartCarry = carryHp ? [...carryHp] : null;
  game.chapterStartBoons = [...game.boons];
  game.state = createBattle(index, seed, game.boons, carryHp);
  game.screen = 'battle';
  game.dest = null;
  game.forecast = null;
  game.showDanger = false;
  game.dangerCache = null;
  banner(game.state.chapter.name, game.state.chapter.objective, 1600);
  beginActivation();
}

function newCampaign() {
  game.boons = [];
  game.boonNames = [];
  game.kills = 0;
  game.losses = 0;
  game.totalRounds = 0;
  startDrone();
  startChapter(0, null);
}

function beginActivation() {
  const state = game.state;
  if (state.over) { finishChapter(); return; }
  const unit = activeUnit(state);
  game.turnStart = { x: unit.x, y: unit.y };
  game.dest = null;
  game.forecast = null;
  game.movedTiles = 0;
  game.actionKind = 'attack';
  game.hoverPath = null;
  game.cursorTile = { x: unit.x, y: unit.y };
  if (unit.side === 'player') {
    game.phase = 'move';
    sfx.turn();
  } else {
    game.phase = 'enemy';
    setTimeout(() => { if (game.screen === 'battle' && game.phase === 'enemy') enemyAct(); }, 620);
  }
}

async function animateMove(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const [x1, y1] = tileCenter(path[i - 1][0], path[i - 1][1]);
    const [x2, y2] = tileCenter(path[i][0], path[i][1]);
    const t0 = now();
    const dur = 105;
    await new Promise((resolve) => {
      const step = () => {
        const t = Math.min(1, (now() - t0) / dur);
        game.drawPos.set(unit.id, [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 5]);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      step();
    });
  }
  game.drawPos.delete(unit.id);
}

async function animateStrike(attacker, defender) {
  weaponSound(attacker.weapon);
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const ranged = dist > 1 || ['bow', 'tide', 'hex', 'spit'].includes(attacker.weapon);
  const [ax, ay] = tileCenter(attacker.x, attacker.y);
  const [dx, dy] = tileCenter(defender.x, defender.y);
  if (ranged) {
    const colors = { bow: '#ffb347', tide: '#78cdff', hex: '#ff7ab0', spit: '#a8e063' };
    game.projectiles.push({
      x1: ax, y1: ay - 18, x2: dx, y2: dy - 14,
      t0: now(), dur: 300, color: colors[attacker.weapon] || '#ffffff',
    });
    await sleep(310);
    game.projectiles = [];
  } else {
    const t0 = now();
    await new Promise((resolve) => {
      const step = () => {
        const t = Math.min(1, (now() - t0) / 260);
        const reach = Math.sin(t * Math.PI) * 0.42;
        game.drawPos.set(attacker.id, [ax + (dx - ax) * reach, ay + (dy - ay) * reach]);
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      step();
    });
    game.drawPos.delete(attacker.id);
  }
}

function showEvents(events) {
  for (const event of events) {
    const unit = game.state.units.find((u) => u.id === event.unitId);
    if (!unit) continue;
    if (event.type === 'damage') {
      floater(unit, event.label, event.label.startsWith('CRIT') ? '#ffd24b' : '#ff8a8a',
        event.label.startsWith('CRIT'));
      game.flashIds.add(unit.id);
      setTimeout(() => game.flashIds.delete(unit.id), 260);
      sfx.hurt();
    } else if (event.type === 'miss') {
      floater(unit, event.label, '#cfe3ff');
      sfx.miss();
    } else if (event.type === 'heal') {
      floater(unit, event.label, '#9fe08a', true);
      sfx.heal();
    } else if (event.type === 'death') {
      floater(unit, event.label, '#e65a6a', true);
      sfx.death();
    }
  }
}

async function performAction(unit, action) {
  game.busy = true;
  const node = action.dest;
  await animateMove(unit, node.path);
  const movedTiles = action.movedTiles ?? (node.path.length - 1);
  if (action.kind === 'attack') {
    const target = game.state.units.find((u) => u.id === action.targetId);
    unit.x = node.x; unit.y = node.y;
    await animateStrike(unit, target);
    showEvents(resolveAttack(game.state, unit, target, node.x, node.y, movedTiles));
  } else if (action.kind === 'heal') {
    const ally = game.state.units.find((u) => u.id === action.targetId);
    unit.x = node.x; unit.y = node.y;
    sfx.heal();
    showEvents(resolveHeal(game.state, unit, ally, node.x, node.y));
  } else {
    unit.x = node.x; unit.y = node.y;
    game.state.log.push(`${unit.name} waits, lantern high.`);
  }
  await sleep(620);
  game.busy = false;
  endTurn();
}

function endTurn() {
  game.dest = null;
  game.forecast = null;
  game.hoverPath = null;
  game.dangerCache = null;
  if (game.state.over) { finishChapter(); return; }
  endActivation(game.state);
  beginActivation();
}

function finishChapter() {
  const state = game.state;
  game.kills += state.kills;
  game.losses += state.losses;
  game.totalRounds += state.round;
  if (state.over === 'lost') {
    game.phase = 'over';
    sfx.defeat();
    return;
  }
  sfx.victory();
  if (game.chapterIndex >= 2) {
    game.screen = 'victory';
    return;
  }
  const remaining = BOONS.filter((boon) => !game.boons.includes(boon.id));
  game.boonChoices = state.rng.shuffle(remaining).slice(0, 3);
  game.screen = 'boon';
}

function chooseBoon(index) {
  const boon = game.boonChoices[index];
  if (!boon) return;
  game.boons.push(boon.id);
  game.boonNames.push(boon.name);
  sfx.boon();
  const carry = game.state.units.filter((u) => u.side === 'player').map((unit) => {
    if (!unit.alive) return Math.ceil(unit.maxHp * 0.5);
    return unit.hp + Math.ceil((unit.maxHp - unit.hp) * 0.6);
  });
  startChapter(game.chapterIndex + 1, carry);
}

async function enemyAct() {
  const unit = activeUnit(game.state);
  if (!unit || unit.side !== 'enemy' || game.busy) return;
  const action = chooseAction(game.state, unit);
  await performAction(unit, action);
}

async function playerMoveTo(node) {
  const unit = activeUnit(game.state);
  game.busy = true;
  game.phase = 'anim';
  await animateMove(unit, node.path);
  unit.x = node.x;
  unit.y = node.y;
  game.dest = node;
  game.movedTiles = node.path.length - 1;
  game.busy = false;
  game.phase = 'action';
  game.actionKind = unit.cls === 'mender'
    && targetsFrom(game.state, unit, node.x, node.y, 'heal').length
    && !targetsFrom(game.state, unit, node.x, node.y).length ? 'heal' : 'attack';
  sfx.select();
}

function openForecast(target) {
  const unit = activeUnit(game.state);
  if (game.actionKind === 'heal') {
    game.forecast = {
      kind: 'heal', attacker: unit, defender: target, heal: healAmount(game.state),
    };
  } else {
    game.forecast = {
      kind: 'attack', attacker: unit, defender: target,
      fc: forecast(game.state, unit, target, game.dest.x, game.dest.y, game.movedTiles),
    };
  }
  game.phase = 'forecast';
  sfx.select();
}

function confirmForecast() {
  const unit = activeUnit(game.state);
  const { kind, defender } = game.forecast;
  game.phase = 'anim';
  // The unit already stands on dest; performAction replays a one-tile path.
  performAction(unit, {
    kind, targetId: defender.id, movedTiles: game.movedTiles,
    dest: { x: game.dest.x, y: game.dest.y, path: [[game.dest.x, game.dest.y]] },
  });
}

function boardClick(tile) {
  if (game.busy || game.screen !== 'battle') return;
  const state = game.state;
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'player' || state.over) return;
  if (game.phase === 'move') {
    const node = legalMoves(state, unit).get(key(tile.x, tile.y));
    if (node) playerMoveTo(node);
  } else if (game.phase === 'action') {
    const target = unitAt(state, tile.x, tile.y);
    const targets = targetsFrom(state, unit, game.dest.x, game.dest.y, game.actionKind);
    if (target && targets.some((t) => t.id === target.id)) openForecast(target);
  } else if (game.phase === 'forecast') {
    if (tile.x === game.forecast.defender.x && tile.y === game.forecast.defender.y) confirmForecast();
  }
}

function buttonClick(id) {
  if (game.busy && id !== 'help') return;
  sfx.select();
  if (id === 'play') newCampaign();
  else if (id === 'help') game.showHelp = !game.showHelp;
  else if (id === 'again') { location.search = `?seed=road-${Math.floor(Math.random() * 1e9)}`; }
  else if (id.startsWith('boon-')) chooseBoon(Number(id.slice(5)));
  else if (id === 'retry') {
    game.boons = [...game.chapterStartBoons];
    game.kills -= game.state.kills;
    game.losses -= game.state.losses;
    game.totalRounds -= game.state.round;
    startChapter(game.chapterIndex, game.chapterStartCarry);
  } else if (id === 'stay') {
    const unit = activeUnit(game.state);
    playerMoveTo({ x: unit.x, y: unit.y, path: [[unit.x, unit.y]] });
  } else if (id === 'danger') game.showDanger = !game.showDanger;
  else if (id === 'wait') {
    const unit = activeUnit(game.state);
    game.phase = 'anim';
    performAction(unit, {
      kind: 'wait', targetId: null,
      dest: { x: game.dest.x, y: game.dest.y, path: [[game.dest.x, game.dest.y]] },
    });
  } else if (id === 'back') {
    // Undo the move: the unit returns to where its turn began.
    const unit = activeUnit(game.state);
    unit.x = game.turnStart.x;
    unit.y = game.turnStart.y;
    game.dest = null;
    game.phase = 'move';
  } else if (id === 'mode-heal') game.actionKind = 'heal';
  else if (id === 'mode-attack') game.actionKind = 'attack';
  else if (id === 'confirm') confirmForecast();
  else if (id === 'cancel') { game.forecast = null; game.phase = 'action'; }
}

function buildView(time) {
  const state = game.state;
  const unit = state && !state.over ? activeUnit(state) : null;
  const view = { ...game, time, muted: isMuted() };
  view.moves = null;
  view.targetIds = [];
  view.reachTiles = null;
  view.dangerTiles = null;
  if (game.screen === 'battle' && unit && unit.side === 'player') {
    if (game.phase === 'move') view.moves = legalMoves(state, unit);
    if ((game.phase === 'action' || game.phase === 'forecast') && game.dest) {
      view.targetIds = targetsFrom(state, unit, game.dest.x, game.dest.y, game.actionKind)
        .map((t) => t.id);
      const reach = game.actionKind === 'heal'
        ? { min: 1, max: 2 } : rangeFrom(state, unit, game.dest.x, game.dest.y);
      view.reachTiles = new Set();
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const d = manhattan(game.dest.x, game.dest.y, x, y);
        if (d >= reach.min && d <= reach.max) view.reachTiles.add(key(x, y));
      }
    }
  }
  if (game.screen === 'battle' && game.showDanger) {
    const cacheKey = `${state.round}-${state.turnPos}-${state.units.map((u) => `${u.x},${u.y},${u.hp}`).join('|')}`;
    if (!game.dangerCache || game.dangerCache.key !== cacheKey) {
      const tiles = new Set();
      for (const foe of living(state, 'enemy')) {
        for (const t of threatTiles(state, foe)) tiles.add(t);
      }
      game.dangerCache = { key: cacheKey, tiles };
    }
    view.dangerTiles = game.dangerCache.tiles;
  }
  return view;
}

function frame(time) {
  game.floaters = game.floaters.filter((f) => time - f.t0 < 1400);
  drawScene(ctx, buildView(time));
  requestAnimationFrame(frame);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return [
    (event.clientX - rect.left) * (canvas.width / rect.width),
    (event.clientY - rect.top) * (canvas.height / rect.height),
  ];
}

canvas.addEventListener('mousemove', (event) => {
  const [px, py] = canvasPoint(event);
  const view = buildView(now());
  const button = screenButtons(view).find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  game.hoverButton = button ? button.id : null;
  canvas.style.cursor = button ? 'pointer' : 'default';
  const tile = tileAtPixel(px, py);
  game.hoverTile = tile;
  if (tile && game.screen === 'battle' && game.phase === 'move' && !shot) {
    const unit = activeUnit(game.state);
    if (unit && unit.side === 'player') {
      const node = legalMoves(game.state, unit).get(key(tile.x, tile.y));
      game.hoverPath = node ? node.path : null;
    }
  }
});

canvas.addEventListener('click', (event) => {
  const [px, py] = canvasPoint(event);
  const view = buildView(now());
  const button = screenButtons(view).find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  if (button && !(game.screen === 'title' && game.showHelp && button.id === 'play')) {
    buttonClick(button.id);
    return;
  }
  const tile = tileAtPixel(px, py);
  if (tile) boardClick(tile);
});

window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  if (k === 'm') { game.muted = setMuted(!isMuted()); return; }
  if (game.screen === 'title') {
    if (k === 'enter' || k === ' ') { event.preventDefault(); newCampaign(); }
    if (k === 'h') game.showHelp = !game.showHelp;
    return;
  }
  if (game.screen !== 'battle' || game.busy) return;
  const unit = activeUnit(game.state);
  if (k === 'd') { game.showDanger = !game.showDanger; return; }
  if (k === 'r' && !game.state.over) {
    game.boons = [...game.chapterStartBoons];
    startChapter(game.chapterIndex, game.chapterStartCarry);
    return;
  }
  if (!unit || unit.side !== 'player') return;
  const cursor = game.cursorTile || { x: unit.x, y: unit.y };
  if (k === 'arrowleft' || k === 'a') cursor.x = Math.max(0, cursor.x - 1);
  else if (k === 'arrowright') cursor.x = Math.min(COLS - 1, cursor.x + 1);
  else if (k === 'arrowup' || k === 'w') cursor.y = Math.max(0, cursor.y - 1);
  else if (k === 'arrowdown' || k === 's') cursor.y = Math.min(ROWS - 1, cursor.y + 1);
  else if (k === 'enter') { boardClick({ ...cursor }); return; }
  else if (k === ' ') {
    event.preventDefault();
    if (game.phase === 'move') buttonClick('stay');
    else if (game.phase === 'action') buttonClick('wait');
    else if (game.phase === 'forecast') confirmForecast();
    return;
  } else if (k === 'escape') {
    if (game.phase === 'forecast') buttonClick('cancel');
    else if (game.phase === 'action') buttonClick('back');
    return;
  } else return;
  game.cursorTile = cursor;
  game.hoverTile = { ...cursor };
  if (game.phase === 'move') {
    const node = legalMoves(game.state, unit).get(key(cursor.x, cursor.y));
    game.hoverPath = node ? node.path : null;
  }
});

if (shot) {
  applyShot(game, shot, seed);
  game.turnStart = (() => {
    const unit = activeUnit(game.state);
    return unit ? { x: unit.x, y: unit.y } : { x: 0, y: 0 };
  })();
}
requestAnimationFrame(frame);
