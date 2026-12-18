// Game state, round flow and lane resolution for Aurora Vault.
import { buildDeck, makeCard, ELEMENTS } from './cards.js';

export const LANE_NAMES = ['Dawn Lane', 'Zenith Lane', 'Dusk Lane'];
export const START_LIFE = 24;

export function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(rng = Math.random, difficulty = 'normal') {
  const state = {
    screen: 'title', // title | battle | victory | defeat
    difficulty,
    round: 1,
    player: { life: START_LIFE, sparks: 3, maxSparks: 3, hand: [], deck: buildDeck(rng), discard: [] },
    keeper: { life: START_LIFE, sparks: 2, maxSparks: 2, hand: [], deck: buildDeck(rng), discard: [] },
    lanes: LANE_NAMES.map(name => ({ name, player: [], keeper: [] })),
    selected: -1,
    phase: 'player', // player | keeper | resolve
    intent: null,
    message: 'Play cards into lanes, then End Turn.',
    stats: { damageDealt: 0, damageTaken: 0, cardsPlayed: 0 },
    showHelp: false,
    lastClash: null,
    rng,
  };
  drawCards(state, 'player', 5);
  drawCards(state, 'keeper', 5);
  return state;
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (!p.deck.length && p.discard.length) {
      p.deck = p.discard.splice(0).sort(() => state.rng() - 0.5);
    }
    if (p.deck.length && p.hand.length < 7) p.hand.push(p.deck.pop());
  }
}

// Effective power of one card inside its lane, with every bonus applied.
export function cardPower(state, laneIndex, side, card) {
  const lane = state.lanes[laneIndex];
  const foeSide = side === 'player' ? 'keeper' : 'player';
  let power = card.power;
  if (card.ability === 'shield') power += 2;
  if (card.ability === 'surge' && lane[side].length > 1) power += 3;
  // Element triangle: +2 against a weak element, unless that foe has Ward.
  const beats = ELEMENTS[card.element].beats;
  if (beats && lane[foeSide].some(c => c.element === beats && c.ability !== 'ward')) power += 2;
  // Rally from neighbouring lanes.
  for (const d of [-1, 1]) {
    const n = state.lanes[laneIndex + d];
    if (n && n[side].some(c => c.ability === 'rally')) power += 1;
  }
  return power;
}

export function laneTotals(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  const sum = side => lane[side].reduce((s, c) => s + cardPower(state, laneIndex, side, c), 0);
  return { player: sum('player'), keeper: sum('keeper') };
}

export function playCard(state, side, handIndex, laneIndex) {
  const p = state[side], card = p.hand[handIndex];
  if (!card || card.cost > p.sparks) return null;
  p.hand.splice(handIndex, 1);
  p.sparks -= card.cost;
  card.bornAt = performance.now();
  state.lanes[laneIndex][side].push(card);
  if (side === 'player') state.stats.cardsPlayed++;
  if (card.ability === 'echo') drawCards(state, side, 1);
  return card;
}

// Resolve all three lanes. Returns a list of clash events for animation.
export function resolveRound(state) {
  const events = [];
  state.lanes.forEach((lane, i) => {
    const t = laneTotals(state, i);
    const margin = t.player - t.keeper;
    let toKeeper = 0, toPlayer = 0;
    if (margin > 0) toKeeper += Math.min(6, margin); // lane damage caps at 6
    if (margin < 0) toPlayer += Math.min(6, -margin);
    // Pierce bites even from the losing side.
    const pierce = side => lane[side].filter(c => c.ability === 'pierce').length * 2;
    if (margin <= 0) toKeeper += pierce('player');
    if (margin >= 0) toPlayer += pierce('keeper');
    // Drain heals the lane winner by the margin (capped at start life).
    if (margin > 0 && lane.player.some(c => c.ability === 'drain'))
      state.player.life = Math.min(START_LIFE, state.player.life + Math.min(6, margin));
    if (margin < 0 && lane.keeper.some(c => c.ability === 'drain'))
      state.keeper.life = Math.min(START_LIFE, state.keeper.life - Math.min(6, -margin));
    state.keeper.life -= toKeeper;
    state.player.life -= toPlayer;
    state.stats.damageDealt += toKeeper;
    state.stats.damageTaken += toPlayer;
    events.push({ lane: i, playerTotal: t.player, keeperTotal: t.keeper, toKeeper, toPlayer });
    state.player.discard.push(...lane.player.splice(0));
    state.keeper.discard.push(...lane.keeper.splice(0));
  });
  state.lastClash = events;
  return events;
}

export function startNextRound(state) {
  state.round++;
  for (const side of ['player', 'keeper']) {
    const p = state[side];
    // The Keeper plays second with full information, so it gets one Spark less.
    p.maxSparks = Math.min(8, 2 + state.round) - (side === 'keeper' ? 1 : 0);
    p.sparks = p.maxSparks;
    drawCards(state, side, 2);
  }
  state.selected = -1;
  state.phase = 'player';
  state.message = `Round ${state.round} — the aurora brightens. Your move.`;
}

export function checkEnd(state) {
  if (state.keeper.life <= 0 && state.player.life > 0) state.screen = 'victory';
  else if (state.player.life <= 0) state.screen = 'defeat';
  return state.screen !== 'battle';
}

// Fixed, seeded mid-battle tableau used for the cover screenshot.
export function coverState() {
  const state = newGame(mulberry32(20261218), 'normal');
  state.screen = 'battle';
  state.round = 4;
  state.player.life = 19; state.keeper.life = 15;
  state.player.sparks = 5; state.player.maxSparks = 6;
  state.keeper.sparks = 2; state.keeper.maxSparks = 6;
  state.player.hand = ['solar-drake', 'mist-oracle', 'fern-knight', 'cinder-imp', 'aurora-stag'].map(makeCard);
  state.keeper.hand = ['vault-titan', 'rain-archer', 'thorn-sprite', 'pyre-warden'].map(makeCard);
  const put = (lane, side, ids) => { state.lanes[lane][side] = ids.map(makeCard); };
  put(0, 'player', ['ember-fox', 'frost-herald']);
  put(0, 'keeper', ['vine-reaper']);
  put(1, 'player', ['granite-bear', 'flare-dancer']);
  put(1, 'keeper', ['tide-serpent', 'rune-sentinel']);
  put(2, 'player', ['moss-golem']);
  put(2, 'keeper', ['pyre-warden', 'thorn-sprite']);
  state.selected = 0;
  state.intent = { lane: 2, element: 'flame', text: 'Keeper threatens Dusk Lane with Flame!' };
  state.message = 'Solar Drake selected — choose a glowing lane. Flame beats Leaf.';
  state.stats = { damageDealt: 9, damageTaken: 5, cardsPlayed: 11 };
  return state;
}
