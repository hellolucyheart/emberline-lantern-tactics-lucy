// shots.js — staged mid-battle moments for screenshots, reached with
// ?shot=cover|move|boss|boon&seed=EMBER-7. Real states, real forecasts:
// the same engine the player uses computes every number on screen.

import { BOONS } from './data.js';
import { createBattle, forecast, initiativeOrder, legalMoves } from './engine.js';

function place(state, name, x, y, hp) {
  const unit = state.units.find((u) => u.name === name && u.alive)
    || state.units.find((u) => u.name === name);
  unit.x = x;
  unit.y = y;
  if (hp != null) unit.hp = hp;
  if (hp === 0) { unit.alive = false; }
  return unit;
}

function placeFoe(state, cls, nth, x, y, hp) {
  const unit = state.units.filter((u) => u.side === 'enemy' && u.cls === cls)[nth];
  unit.x = x;
  unit.y = y;
  if (hp != null) unit.hp = hp;
  if (hp === 0) unit.alive = false;
  return unit;
}

function makeActive(game, unit) {
  game.state.order = initiativeOrder(game.state);
  game.state.turnPos = game.state.order.indexOf(unit.id);
}

function openForecast(game, attacker, defender, dest, movedTiles = 0) {
  game.phase = 'forecast';
  game.dest = { x: dest[0], y: dest[1], path: [[attacker.x, attacker.y], dest] };
  game.movedTiles = movedTiles;
  game.actionKind = 'attack';
  game.forecast = {
    kind: 'attack', attacker, defender,
    fc: forecast(game.state, attacker, defender, dest[0], dest[1], movedTiles),
  };
  game.hoverTile = { x: defender.x, y: defender.y };
}

export function applyShot(game, shot, seed) {
  if (shot === 'cover') {
    // Chapter 2, round 4: Juno lines up a flanked shot on the hexer.
    game.chapterIndex = 1;
    game.boons = ['edge'];
    game.state = createBattle(1, seed, game.boons);
    const s = game.state;
    s.round = 4;
    place(s, 'Mira', 7, 4, 24);
    place(s, 'Sef', 8, 2, 19);
    const juno = place(s, 'Juno', 8, 3, 21);
    place(s, 'Nia', 3, 5, 14);
    place(s, 'Sol', 3, 6, 22);
    placeFoe(s, 'husk', 0, 7, 2, 11);
    placeFoe(s, 'husk', 1, 9, 5, 17);
    placeFoe(s, 'shade', 0, 6, 4, 9);
    placeFoe(s, 'spitter', 0, 9, 3, 15);
    const hexer = placeFoe(s, 'hexer', 0, 9, 2, 13);
    placeFoe(s, 'brute', 0, 8, 4, 27);
    placeFoe(s, 'spitter', 1, 10, 7, 8);
    s.log = ['— Round 4 —', 'Sef pins the Hexer from the pines.', 'Juno draws an ember arrow…'];
    makeActive(game, juno);
    openForecast(game, juno, hexer, [8, 3], 2);
    game.screen = 'battle';
  } else if (shot === 'move') {
    // Chapter 1, round 2: Sef's full move range, charge path and danger zone.
    game.chapterIndex = 0;
    game.boons = [];
    game.state = createBattle(0, seed, []);
    const s = game.state;
    s.round = 2;
    place(s, 'Mira', 4, 3, 29);
    const sef = place(s, 'Sef', 4, 4, 26);
    place(s, 'Juno', 2, 6, 21);
    place(s, 'Nia', 3, 2, 17);
    place(s, 'Sol', 3, 4, 22);
    placeFoe(s, 'husk', 0, 7, 3, 14);
    placeFoe(s, 'husk', 1, 8, 5, 17);
    placeFoe(s, 'husk', 2, 9, 2, 16);
    placeFoe(s, 'spitter', 0, 10, 1, 15);
    placeFoe(s, 'spitter', 1, 9, 6, 12);
    placeFoe(s, 'shade', 0, 8, 3, 16);
    s.log = ['— Round 2 —', 'Nia splashes the Husk for 10.', 'Sef eyes a charge lane…'];
    makeActive(game, sef);
    game.phase = 'move';
    game.dest = null;
    game.forecast = null;
    game.showDanger = true;
    const node = legalMoves(s, sef).get('7,4');
    game.hoverTile = { x: 7, y: 4 };
    game.hoverPath = node ? node.path : null;
    game.screen = 'battle';
  } else if (shot === 'boss') {
    // Chapter 3, round 6: Mira commits to an enraged Captain Vess.
    game.chapterIndex = 2;
    game.boons = ['edge', 'heart'];
    game.state = createBattle(2, seed, game.boons);
    const s = game.state;
    s.round = 6;
    const mira = place(s, 'Mira', 7, 3, 31);
    place(s, 'Sef', 8, 4, 15);
    place(s, 'Juno', 9, 3, 18);
    place(s, 'Nia', 6, 4, 12);
    place(s, 'Sol', 6, 5, 20);
    const vess = placeFoe(s, 'captain', 0, 8, 3, 19);
    placeFoe(s, 'brute', 0, 7, 4, 22);
    placeFoe(s, 'shade', 0, 9, 5, 10);
    placeFoe(s, 'shade', 1, 10, 4, 16);
    placeFoe(s, 'hexer', 0, 10, 1, 9);
    placeFoe(s, 'spitter', 0, 10, 6, 15);
    placeFoe(s, 'husk', 0, 7, 2, 7);
    placeFoe(s, 'husk', 1, 9, 2, 0);
    s.log = ['— Round 6 —', 'Vess enrages below half health!', 'Mira steps in, Sef flanking.'];
    makeActive(game, mira);
    openForecast(game, mira, vess, [7, 3], 3);
    game.screen = 'battle';
  } else if (shot === 'boon') {
    // Between chapters: the draft that shapes the rest of the road.
    game.chapterIndex = 0;
    game.boons = [];
    game.state = createBattle(0, seed, []);
    const s = game.state;
    place(s, 'Mira', 4, 3, 19);
    place(s, 'Sef', 5, 4, 13);
    place(s, 'Juno', 3, 6, 21);
    place(s, 'Nia', 4, 2, 9);
    place(s, 'Sol', 3, 4, 16);
    game.boonChoices = [BOONS[0], BOONS[2], BOONS[1]];
    game.screen = 'boon';
  }
  return game;
}
