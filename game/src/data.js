// data.js — every name, class, terrain rule and map in Emberline.
// The Hollow Tide took the coast road; five lantern wardens walk it back.

export const COLS = 11;
export const ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Causeway', cost: 1, cover: 0, note: 'Open stone. No cover.' },
  ',': { name: 'Reed grass', cost: 1, cover: 0, note: 'Soft ground, no cover.' },
  F: { name: 'Pine copse', cost: 2, cover: 20, note: 'Cover: attackers -20% hit.' },
  H: { name: 'Watch hill', cost: 2, cover: 0, note: 'High ground: +10% hit, +1 dmg, archers +1 range.' },
  W: { name: 'Floodwater', cost: 99, cover: 0, note: 'Impassable. The tide owns it.' },
  R: { name: 'Broken ruin', cost: 1, cover: 15, note: 'Cover: attackers -15% hit.' },
  B: { name: 'Plank bridge', cost: 1, cover: 0, note: 'Narrow planks over the flood.' },
  L: { name: 'Lantern shrine', cost: 1, cover: 0, note: 'Start a turn here: heal 4.' },
  S: { name: 'Bell stone', cost: 99, cover: 0, note: 'The hollow bell. Impassable.' },
};

// Classes, tuned by 200 bot campaigns: silhouette first, numbers second.
// Wardens hit hard and fold fast; the Tide wins by numbers and focus fire.
export const CLASSES = {
  warden: {
    title: 'Warden', weapon: 'sword', hp: 35, atk: 11, def: 4, spd: 6, move: 4,
    rangeMin: 1, rangeMax: 1, crit: 10, color: '#e8b34b', dark: '#8a5a1d',
    skill: 'Guard — adjacent allies take 3 less damage.',
  },
  lancer: {
    title: 'Lancer', weapon: 'lance', hp: 28, atk: 10, def: 2, spd: 9, move: 6,
    rangeMin: 1, rangeMax: 1, crit: 15, color: '#4fc3a1', dark: '#1f6f5a',
    skill: 'Charge — +3 damage after moving 3+ tiles.',
  },
  archer: {
    title: 'Ember Archer', weapon: 'bow', hp: 23, atk: 10, def: 1, spd: 8, move: 4,
    rangeMin: 2, rangeMax: 3, crit: 20, color: '#e2703a', dark: '#8c3a17',
    skill: 'High shot — +1 range from a watch hill.',
  },
  tidecaller: {
    title: 'Tidecaller', weapon: 'tide', hp: 22, atk: 11, def: 1, spd: 7, move: 4,
    rangeMin: 1, rangeMax: 2, crit: 10, color: '#5aa9e6', dark: '#27567f',
    skill: 'Splash — 3 damage to enemies beside the target; ignores cover.',
  },
  mender: {
    title: 'Lantern Mender', weapon: 'lantern', hp: 24, atk: 7, def: 2, spd: 7, move: 5,
    rangeMin: 1, rangeMax: 2, crit: 5, color: '#f2d492', dark: '#9a7b34',
    skill: 'Mend — heal an ally for 13 instead of attacking.',
  },
  husk: {
    title: 'Hollow Husk', weapon: 'claws', hp: 17, atk: 7, def: 2, spd: 5, move: 4,
    rangeMin: 1, rangeMax: 1, crit: 5, color: '#9b7ede', dark: '#4a3670',
    skill: 'A drowned thing that kept walking.',
  },
  spitter: {
    title: 'Brine Spitter', weapon: 'spit', hp: 15, atk: 7, def: 1, spd: 6, move: 4,
    rangeMin: 2, rangeMax: 3, crit: 10, color: '#7ec850', dark: '#3d6b22',
    skill: 'Spits brine over the front line.',
  },
  shade: {
    title: 'Reed Shade', weapon: 'knife', hp: 16, atk: 8, def: 1, spd: 11, move: 6,
    rangeMin: 1, rangeMax: 1, crit: 20, color: '#c86dd7', dark: '#5e2a68',
    skill: 'Evasive — attackers -10% hit. Fast in pines.',
  },
  brute: {
    title: 'Silt Brute', weapon: 'maul', hp: 34, atk: 11, def: 4, spd: 4, move: 3,
    rangeMin: 1, rangeMax: 1, crit: 5, color: '#b08968', dark: '#5f4630',
    skill: 'Slow, and the ground notices.',
  },
  hexer: {
    title: 'Bell Hexer', weapon: 'hex', hp: 17, atk: 8, def: 1, spd: 7, move: 4,
    rangeMin: 1, rangeMax: 2, crit: 10, color: '#e65a8a', dark: '#7f2748',
    skill: 'Hex splash — 3 damage beside the target; ignores cover.',
  },
  captain: {
    title: 'Captain Vess', weapon: 'greatsword', hp: 40, atk: 11, def: 4, spd: 8, move: 5,
    rangeMin: 1, rangeMax: 2, crit: 15, color: '#e64545', dark: '#701d1d',
    skill: 'Dread aura — adjacent allies +1 atk. Enrages below half health.',
  },
};

export const PARTY = [
  { cls: 'warden', name: 'Mira' },
  { cls: 'lancer', name: 'Sef' },
  { cls: 'archer', name: 'Juno' },
  { cls: 'tidecaller', name: 'Nia' },
  { cls: 'mender', name: 'Sol' },
];

// Three maps, each one ends: rout the Hollow Tide to light the next lantern.
export const CHAPTERS = [
  {
    name: 'Chapter 1 — The Lantern Causeway',
    objective: 'Rout the Hollow Tide (6 foes)',
    intro: 'The flood cut the coast road. Light the causeway lanterns by clearing them.',
    map: [
      '..F....F...',
      '.WW..RR..F.',
      '.WW.B....,.',
      '..,.B..H...',
      'L...B..,..F',
      '..F.B.R....',
      '.WW.B...F..',
      '..F.....,..',
    ],
    partyAt: [[0, 3], [0, 4], [0, 6], [0, 2], [1, 4]],
    foes: [
      { cls: 'husk', name: 'Husk', at: [7, 3] },
      { cls: 'husk', name: 'Husk', at: [8, 5] },
      { cls: 'husk', name: 'Husk', at: [9, 2] },
      { cls: 'spitter', name: 'Spitter', at: [10, 1] },
      { cls: 'spitter', name: 'Spitter', at: [9, 6] },
      { cls: 'shade', name: 'Shade', at: [8, 3] },
    ],
  },
  {
    name: 'Chapter 2 — The Sunken Orchard',
    objective: 'Rout the Hollow Tide (7 foes)',
    intro: 'Pines stand in black water. Cover is life here — take it before they do.',
    map: [
      '.F...F...F.',
      '..F.WW..R..',
      '....WW.F...',
      '.H..BB...H.',
      '..F.BB..F..',
      '.R..WW.....',
      '...FWW..F..',
      'L.....,..L.',
    ],
    partyAt: [[0, 3], [0, 5], [1, 7], [0, 2], [1, 4]],
    foes: [
      { cls: 'husk', name: 'Husk', at: [7, 2] },
      { cls: 'husk', name: 'Husk', at: [8, 5] },
      { cls: 'shade', name: 'Shade', at: [6, 4] },
      { cls: 'spitter', name: 'Spitter', at: [10, 0] },
      { cls: 'hexer', name: 'Hexer', at: [9, 3] },
      { cls: 'brute', name: 'Brute', at: [8, 4] },
      { cls: 'spitter', name: 'Spitter', at: [10, 7] },
    ],
  },
  {
    name: 'Chapter 3 — The Hollow Bell',
    objective: 'Defeat Captain Vess (8 foes)',
    intro: 'The bell that drowned the town still rings under water. Vess answers it.',
    map: [
      '..F..S..F..',
      '.R...S...R.',
      '....,S,....',
      '.H..B.B..H.',
      '..F.B.B.F..',
      '....B.B....',
      '.F..W.W..F.',
      'L....,...L.',
    ],
    partyAt: [[0, 4], [0, 6], [1, 7], [0, 3], [1, 5]],
    foes: [
      { cls: 'captain', name: 'Vess', at: [8, 3] },
      { cls: 'brute', name: 'Brute', at: [7, 4] },
      { cls: 'shade', name: 'Shade', at: [7, 2] },
      { cls: 'shade', name: 'Shade', at: [9, 5] },
      { cls: 'hexer', name: 'Hexer', at: [10, 1] },
      { cls: 'spitter', name: 'Spitter', at: [10, 6] },
      { cls: 'husk', name: 'Husk', at: [6, 5] },
      { cls: 'husk', name: 'Husk', at: [9, 2] },
    ],
  },
];

export const BOONS = [
  { id: 'edge', name: 'Ember Edge', icon: '⚔', text: '+1 attack for every warden, for the rest of the road.' },
  { id: 'heart', name: 'Lantern Heart', icon: '♥', text: '+6 max HP for every warden, and heal 6 now.' },
  { id: 'boots', name: 'Reedwalker Boots', icon: '➤', text: '+1 movement for every warden, for the rest of the road.' },
  { id: 'oil', name: 'Bright Oil', icon: '✦', text: 'Mend heals +5 and shrines heal +4 more.' },
  { id: 'ward', name: 'Salt Ward', icon: '⬢', text: '+1 defence for every warden, for the rest of the road.' },
];
