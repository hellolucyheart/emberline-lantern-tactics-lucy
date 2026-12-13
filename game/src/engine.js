// engine.js — the rules of Emberline, pure and testable: initiative order,
// movement ranges, combat forecasts, counters, flanking and the enemy mind.
// The browser draws it; the bot test plays whole campaigns through it.

import { CHAPTERS, CLASSES, COLS, PARTY, ROWS, TERRAIN } from './data.js';
import { makeRng } from './random.js';

export const key = (x, y) => `${x},${y}`;
export const inside = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

let nextId = 1;
function makeUnit(side, cls, name, at, boons) {
  const base = CLASSES[cls];
  const mine = side === 'player';
  const bonus = (id) => (mine && boons.includes(id) ? 1 : 0);
  return {
    id: nextId++, side, cls, name, x: at[0], y: at[1],
    title: base.title, weapon: base.weapon, skill: base.skill,
    color: base.color, dark: base.dark,
    maxHp: base.hp + (mine && boons.includes('heart') ? 6 : 0),
    hp: base.hp + (mine && boons.includes('heart') ? 6 : 0),
    atk: base.atk + bonus('edge'), def: base.def + bonus('ward'),
    spd: base.spd, move: base.move + bonus('boots'),
    rangeMin: base.rangeMin, rangeMax: base.rangeMax, crit: base.crit,
    movedTiles: 0, alive: true,
  };
}

// A fresh battle. carryHp keeps the party's wounds between chapters.
export function createBattle(chapterIndex, seed, boons = [], carryHp = null) {
  const chapter = CHAPTERS[chapterIndex];
  const units = [];
  PARTY.forEach((member, i) => {
    const unit = makeUnit('player', member.cls, member.name, chapter.partyAt[i], boons);
    if (carryHp && carryHp[i] != null) unit.hp = Math.max(1, Math.min(unit.maxHp, carryHp[i]));
    units.push(unit);
  });
  for (const foe of chapter.foes) units.push(makeUnit('enemy', foe.cls, foe.name, foe.at, boons));
  const state = {
    chapterIndex, chapter, map: chapter.map, units, boons: [...boons],
    rng: makeRng(`${seed}-ch${chapterIndex}`), round: 1, turnPos: 0,
    order: [], log: [`${chapter.name} — ${chapter.objective}.`],
    kills: 0, losses: 0, over: null,
  };
  state.order = initiativeOrder(state);
  return state;
}

// Fastest first; wardens win ties so the player opens the story.
export function initiativeOrder(state) {
  return state.units.filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
    .map((u) => u.id);
}

export function unitById(state, id) { return state.units.find((u) => u.id === id); }
export function activeUnit(state) { return unitById(state, state.order[state.turnPos]); }
export function terrainAt(state, x, y) { return TERRAIN[state.map[y][x]]; }
export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function living(state, side) {
  return state.units.filter((u) => u.alive && u.side === side);
}

// Dijkstra over terrain costs. Allies can be passed through, foes block,
// nobody may stop on an occupied tile.
export function legalMoves(state, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] }]]);
  const queue = [best.get(key(unit.x, unit.y))];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inside(x, y)) continue;
      const terrain = terrainAt(state, x, y);
      let cost = terrain.cost;
      if (unit.cls === 'shade' && state.map[y][x] === 'F') cost = 1;
      if (cost >= 99) continue;
      const blocker = unitAt(state, x, y);
      if (blocker && blocker.side !== unit.side) continue;
      const total = cur.cost + cost;
      if (total > unit.move) continue;
      const seen = best.get(key(x, y));
      if (seen && seen.cost <= total) continue;
      const node = { x, y, cost: total, path: [...cur.path, [x, y]] };
      best.set(key(x, y), node);
      queue.push(node);
    }
  }
  for (const [k, node] of [...best]) {
    const occupant = unitAt(state, node.x, node.y);
    if (occupant && occupant.id !== unit.id) best.delete(k);
  }
  return best;
}

// Weapon reach from a tile; an archer on a hill shoots one tile farther.
export function rangeFrom(state, unit, x, y) {
  let max = unit.rangeMax;
  if (unit.cls === 'archer' && state.map[y][x] === 'H') max += 1;
  return { min: unit.rangeMin, max };
}

export function targetsFrom(state, unit, x, y, kind = 'attack') {
  const reach = rangeFrom(state, unit, x, y);
  return state.units.filter((other) => {
    if (!other.alive || other.id === unit.id) return false;
    if (kind === 'heal' ? other.side !== unit.side : other.side === unit.side) return false;
    const d = manhattan(x, y, other.x, other.y);
    if (kind === 'heal') return d >= 1 && d <= 2 && other.hp < other.maxHp;
    return d >= reach.min && d <= reach.max;
  });
}

// Every tile this unit could threaten after moving — the danger zone.
export function threatTiles(state, unit) {
  const tiles = new Set();
  for (const node of legalMoves(state, unit).values()) {
    const reach = rangeFrom(state, unit, node.x, node.y);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = manhattan(node.x, node.y, x, y);
      if (d >= reach.min && d <= reach.max) tiles.add(key(x, y));
    }
  }
  return tiles;
}

function flanked(state, attacker, defender, fromX, fromY) {
  // An ally of the attacker beside the defender, on another side, pins it.
  return state.units.some((ally) => ally.alive && ally.side === attacker.side
    && ally.id !== attacker.id
    && manhattan(ally.x, ally.y, defender.x, defender.y) === 1
    && !(ally.x === fromX && ally.y === fromY));
}

function guardBonus(state, defender) {
  if (defender.side !== 'player') return 0;
  const guarded = state.units.some((ally) => ally.alive && ally.cls === 'warden'
    && ally.id !== defender.id
    && manhattan(ally.x, ally.y, defender.x, defender.y) === 1);
  return guarded ? 3 : 0;
}

function auraBonus(state, attacker) {
  if (attacker.side !== 'enemy' || attacker.cls === 'captain') return 0;
  const near = state.units.some((ally) => ally.alive && ally.cls === 'captain'
    && manhattan(ally.x, ally.y, attacker.x, attacker.y) === 1);
  return near ? 1 : 0;
}

// The full forecast a player reads before committing: damage, hit, crit,
// every modifier named, and the counter that may come back.
export function forecast(state, attacker, defender, fromX, fromY, movedTiles = 0) {
  const notes = [];
  let atk = attacker.atk + auraBonus(state, attacker);
  if (auraBonus(state, attacker)) notes.push('Dread aura +1 atk');
  if (attacker.cls === 'captain' && attacker.hp * 2 < attacker.maxHp) { atk += 2; notes.push('Enraged +2 atk'); }
  if (attacker.cls === 'lancer' && movedTiles >= 3) { atk += 3; notes.push(`Charge +3 (moved ${movedTiles})`); }
  if (state.map[fromY][fromX] === 'H') { atk += 1; notes.push('High ground +1 dmg'); }
  const isFlank = flanked(state, attacker, defender, fromX, fromY);
  if (isFlank) { atk += 2; notes.push('Flanked +2 dmg, +15% hit'); }
  const guard = guardBonus(state, defender);
  if (guard) notes.push('Guarded by Mira -3 dmg');
  const damage = Math.max(1, atk - defender.def - guard);

  let hit = 88;
  const magic = attacker.cls === 'tidecaller' || attacker.cls === 'hexer';
  const cover = terrainAt(state, defender.x, defender.y).cover;
  if (cover && !magic) { hit -= cover; notes.push(`${terrainAt(state, defender.x, defender.y).name} cover -${cover}% hit`); }
  if (cover && magic) notes.push('Tide ignores cover');
  if (defender.cls === 'shade') { hit -= 10; notes.push('Shade is evasive -10% hit'); }
  if (state.map[fromY][fromX] === 'H') { hit += 10; notes.push('High ground +10% hit'); }
  if (isFlank) hit += 15;
  hit = Math.max(35, Math.min(100, hit));
  const crit = attacker.crit + (isFlank ? 5 : 0);
  const splash = magic ? 3 : 0;
  if (splash) notes.push(`Splash ${splash} to foes beside ${defender.name}`);

  let counter = null;
  const reach = rangeFrom(state, defender, defender.x, defender.y);
  const dist = manhattan(fromX, fromY, defender.x, defender.y);
  if (damage < defender.hp && dist >= reach.min && dist <= reach.max && defender.cls !== 'mender') {
    const back = forecastRaw(state, defender, attacker, defender.x, defender.y, fromX, fromY);
    counter = { damage: Math.max(1, back.damage - 2), hit: back.hit };
  }
  return { damage, hit, crit, splash, flank: isFlank, notes, counter,
    lethal: damage >= defender.hp };
}

// Counter maths without recursing into another counter.
function forecastRaw(state, attacker, defender, fromX, fromY, defX, defY) {
  let atk = attacker.atk + auraBonus(state, attacker);
  if (attacker.cls === 'captain' && attacker.hp * 2 < attacker.maxHp) atk += 2;
  if (state.map[fromY][fromX] === 'H') atk += 1;
  const damage = Math.max(1, atk - defender.def - guardBonus(state, defender));
  let hit = 88;
  const magic = attacker.cls === 'tidecaller' || attacker.cls === 'hexer';
  if (!magic) hit -= terrainAt(state, defX, defY).cover;
  if (defender.cls === 'shade') hit -= 10;
  if (state.map[fromY][fromX] === 'H') hit += 10;
  return { damage, hit: Math.max(35, Math.min(100, hit)) };
}

export function healAmount(state) {
  return 13 + (state.boons.includes('oil') ? 5 : 0);
}

function hurt(state, unit, amount, events, label) {
  unit.hp -= amount;
  events.push({ type: 'damage', unitId: unit.id, amount, label });
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0;
    unit.alive = false;
    events.push({ type: 'death', unitId: unit.id, label: `${unit.name} falls` });
    if (unit.side === 'enemy') state.kills++; else state.losses++;
  }
}

// Resolve one attack (and its counter). Events drive animation and sound.
export function resolveAttack(state, attacker, defender, fromX, fromY, movedTiles = 0) {
  const events = [];
  const fc = forecast(state, attacker, defender, fromX, fromY, movedTiles);
  attacker.x = fromX; attacker.y = fromY;
  const roll = state.rng.roll100();
  if (roll > fc.hit) {
    const why = fc.notes.find((n) => n.includes('cover') || n.includes('evasive')) || 'it slips past';
    events.push({ type: 'miss', unitId: defender.id, attackerId: attacker.id,
      label: `MISS — ${why.replace(/ -?\d+% hit/, '')}` });
    state.log.push(`${attacker.name} misses ${defender.name} (${fc.hit}% hit).`);
  } else {
    const crit = state.rng.roll100() <= fc.crit;
    const damage = crit ? Math.floor(fc.damage * 1.5) : fc.damage;
    events.push({ type: 'hit', unitId: defender.id, attackerId: attacker.id, crit });
    hurt(state, defender, damage, events, crit ? `CRIT ${damage}` : `${damage}`);
    state.log.push(`${attacker.name} hits ${defender.name} for ${damage}${crit ? ' (crit!)' : ''}.`);
    if (fc.splash) {
      for (const other of state.units) {
        if (other.alive && other.side === defender.side && other.id !== defender.id
          && manhattan(other.x, other.y, defender.x, defender.y) === 1) {
          hurt(state, other, fc.splash, events, `splash ${fc.splash}`);
        }
      }
    }
  }
  if (defender.alive && attacker.alive && fc.counter) {
    const back = forecastRaw(state, defender, attacker, defender.x, defender.y, attacker.x, attacker.y);
    const counterDamage = Math.max(1, back.damage - 2);
    if (state.rng.roll100() <= back.hit) {
      events.push({ type: 'hit', unitId: attacker.id, attackerId: defender.id, counter: true });
      hurt(state, attacker, counterDamage, events, `counter ${counterDamage}`);
      state.log.push(`${defender.name} counters ${attacker.name} for ${counterDamage}.`);
    } else {
      events.push({ type: 'miss', unitId: attacker.id, attackerId: defender.id, label: 'Counter misses' });
      state.log.push(`${defender.name}'s counter misses.`);
    }
  }
  checkEnd(state);
  return events;
}

export function resolveHeal(state, mender, ally, fromX, fromY) {
  mender.x = fromX; mender.y = fromY;
  const amount = Math.min(healAmount(state), ally.maxHp - ally.hp);
  ally.hp += amount;
  state.log.push(`${mender.name} mends ${ally.name} for ${amount}.`);
  return [{ type: 'heal', unitId: ally.id, attackerId: mender.id, amount, label: `+${amount}` }];
}

export function checkEnd(state) {
  if (living(state, 'enemy').length === 0) state.over = 'won';
  else if (living(state, 'player').length === 0) state.over = 'lost';
  return state.over;
}

// Advance the initiative queue; a new round re-sorts the living.
export function endActivation(state) {
  checkEnd(state);
  if (state.over) return null;
  for (let guard = 0; guard < 64; guard++) {
    state.turnPos++;
    if (state.turnPos >= state.order.length) {
      state.round++;
      state.order = initiativeOrder(state);
      state.turnPos = 0;
      state.log.push(`— Round ${state.round} —`);
    }
    const unit = activeUnit(state);
    if (unit && unit.alive) {
      unit.movedTiles = 0;
      if (state.map[unit.y][unit.x] === 'L' && unit.hp < unit.maxHp) {
        const amount = Math.min(4 + (state.boons.includes('oil') ? 4 : 0), unit.maxHp - unit.hp);
        unit.hp += amount;
        state.log.push(`The lantern shrine mends ${unit.name} for ${amount}.`);
      }
      return unit;
    }
  }
  return null;
}

// Score every reachable tile + target pair the way a decent tactician would:
// expected damage, kills, focus fire, cover, and not standing in a kill zone.
export function chooseAction(state, unit) {
  const moves = [...legalMoves(state, unit).values()];
  let best = null;
  const consider = (score, action) => {
    if (!best || score > best.score) best = { score, ...action };
  };
  for (const node of moves) {
    const terrain = state.map[node.y][node.x];
    const shelter = terrainAt(state, node.x, node.y).cover / 4
      + (terrain === 'H' ? 2 : 0) + (terrain === 'L' ? 2 : 0);
    if (unit.cls === 'mender') {
      for (const ally of targetsFrom(state, unit, node.x, node.y, 'heal')) {
        const missing = ally.maxHp - ally.hp;
        const urgency = missing >= 11 ? 26 : missing * 1.6;
        consider(urgency + shelter - node.cost * 0.2,
          { kind: 'heal', dest: node, targetId: ally.id });
      }
    }
    for (const target of targetsFrom(state, unit, node.x, node.y)) {
      const fc = forecast(state, unit, target, node.x, node.y, node.path.length - 1);
      let score = fc.damage * (fc.hit / 100) * 2 + shelter;
      if (fc.lethal && fc.hit >= 60) score += 30;
      if (target.hp <= fc.damage + 4) score += 8;
      score += (1 - target.hp / target.maxHp) * 7;         // focus the wounded
      if (target.cls === 'mender' || target.cls === 'archer' || target.cls === 'tidecaller') score += 3;
      if (fc.splash) {
        const splashed = state.units.filter((o) => o.alive && o.side === target.side
          && o.id !== target.id && manhattan(o.x, o.y, target.x, target.y) === 1).length;
        score += splashed * 5;
      }
      if (fc.counter) score -= fc.counter.damage * (fc.counter.hit / 100) * 1.1;
      // Ranged units hate ending a turn beside a melee foe.
      if (unit.rangeMin >= 2) {
        const adjacentFoe = state.units.some((o) => o.alive && o.side !== unit.side
          && manhattan(o.x, o.y, node.x, node.y) === 1);
        if (adjacentFoe) score -= 9;
      }
      consider(score, { kind: 'attack', dest: node, targetId: target.id });
    }
  }
  if (best && best.score > 1) return best;
  // No shot: advance on the nearest foe, preferring shelter on the way.
  const foes = living(state, unit.side === 'player' ? 'enemy' : 'player');
  let fallback = null;
  for (const node of moves) {
    const nearest = Math.min(...foes.map((f) => manhattan(node.x, node.y, f.x, f.y)));
    const shelter = terrainAt(state, node.x, node.y).cover / 6;
    const score = -nearest * 3 + shelter - node.cost * 0.1;
    if (!fallback || score > fallback.score) {
      fallback = { score, kind: 'wait', dest: node, targetId: null };
    }
  }
  return fallback;
}
