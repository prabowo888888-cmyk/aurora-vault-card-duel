// Card pool for Aurora Vault. Elements are coded by colour AND shape so the
// triangle can be read at thumbnail size and by colour-blind players.
export const ELEMENTS = {
  flame: { label: 'Flame', shape: 'triangle', color: '#ff5a4e', dark: '#7a1d16', beats: 'leaf' },
  tide:  { label: 'Tide',  shape: 'circle',   color: '#38b6ff', dark: '#123f63', beats: 'flame' },
  leaf:  { label: 'Leaf',  shape: 'diamond',  color: '#4ade80', dark: '#14532d', beats: 'tide' },
  stone: { label: 'Stone', shape: 'square',   color: '#fbbf24', dark: '#713f12', beats: null },
};

export const ABILITIES = {
  shield: 'Shield: +2 defence',
  surge:  'Surge: +3 if busy lane',
  drain:  'Drain: heal by margin',
  pierce: 'Pierce: hits if losing',
  echo:   'Echo: draw a card',
  ward:   'Ward: blocks bonus',
  rally:  'Rally: +1 neighbours',
  none:   'Steady power, no tricks',
};

// id, name, element, cost (Sparks), power, ability
const RAW = [
  ['ember-fox',    'Ember Fox',    'flame', 1, 3, 'surge'],
  ['cinder-imp',   'Cinder Imp',   'flame', 1, 2, 'pierce'],
  ['solar-drake',  'Solar Drake',  'flame', 4, 8, 'none'],
  ['pyre-warden',  'Pyre Warden',  'flame', 3, 5, 'ward'],
  ['flare-dancer', 'Flare Dancer', 'flame', 2, 4, 'rally'],
  ['tide-serpent', 'Tide Serpent', 'tide',  3, 6, 'drain'],
  ['mist-oracle',  'Mist Oracle',  'tide',  2, 3, 'echo'],
  ['frost-herald', 'Frost Herald', 'tide',  2, 4, 'shield'],
  ['abyss-whale',  'Abyss Whale',  'tide',  5, 9, 'none'],
  ['rain-archer',  'Rain Archer',  'tide',  1, 3, 'pierce'],
  ['moss-golem',   'Moss Golem',   'leaf',  3, 6, 'shield'],
  ['thorn-sprite', 'Thorn Sprite', 'leaf',  1, 2, 'echo'],
  ['aurora-stag',  'Aurora Stag',  'leaf',  4, 7, 'rally'],
  ['vine-reaper',  'Vine Reaper',  'leaf',  2, 4, 'drain'],
  ['fern-knight',  'Fern Knight',  'leaf',  2, 5, 'ward'],
  ['granite-bear', 'Granite Bear', 'stone', 3, 7, 'shield'],
  ['rune-sentinel','Rune Sentinel','stone', 2, 4, 'ward'],
  ['vault-titan',  'Vault Titan',  'stone', 5, 10, 'none'],
];

export const CARD_DEFS = RAW.map(([id, name, element, cost, power, ability]) =>
  ({ id, name, element, cost, power, ability, abilityText: ABILITIES[ability] }));

export function defById(id) { return CARD_DEFS.find(c => c.id === id); }

let uid = 0;
export function makeCard(id) { return { ...defById(id), uid: ++uid, bornAt: 0 }; }

// A 24-card deck: the full pool plus second copies of the cheap staples.
export function buildDeck(rng) {
  const ids = CARD_DEFS.map(c => c.id)
    .concat(['ember-fox', 'rain-archer', 'thorn-sprite', 'frost-herald', 'flare-dancer', 'rune-sentinel']);
  const deck = ids.map(makeCard);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
