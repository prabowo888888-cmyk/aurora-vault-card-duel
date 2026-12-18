// Boot, game loop and turn choreography for Aurora Vault.
import { newGame, coverState, playCard, resolveRound, startNextRound, checkEnd, mulberry32 } from './state.js';
import { computeIntent, keeperTurn } from './ai.js';
import { render, LAYOUT } from './render.js';
import { attachInput } from './input.js';
import { updateEffects, burst, floatText } from './effects.js';
import { sfx, toggleMute } from './audio.js';
import { ELEMENTS } from './cards.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let state = newGame();
let frozen = false;

function laneCenter(i) {
  const L = LAYOUT.lanes[i];
  return { x: L.x + L.w / 2, y: L.y + 214 };
}

function setupShot(name) {
  frozen = true;
  if (name === 'cover') {
    state = coverState();
    const c = laneCenter(1);
    burst(c.x, c.y, '#ffd166', 40, 320);
    burst(c.x - 410, c.y, '#4ade80', 26, 240);
    floatText(398, 52, '-4', '#ffd166', 44);
    floatText(118, 282, 'WIN!', '#4ade80', 36);
    floatText(1168, 282, 'TIED', '#fde68a', 32);
    // Settle particles mid-flight for a lively but deterministic frame.
    for (let i = 0; i < 14; i++) updateEffects(1 / 60);
  } else if (name === 'title') {
    state = newGame(mulberry32(7));
    state.screen = 'title';
  } else if (name === 'victory' || name === 'defeat') {
    state = coverState();
    state.screen = name;
    state.round = 7;
    state.stats = { damageDealt: name === 'victory' ? 26 : 17, damageTaken: name === 'victory' ? 11 : 24, cardsPlayed: 23 };
    if (name === 'victory') {
      state.player.life = 13; state.keeper.life = 0;
      for (let i = 0; i < 5; i++) burst(240 + i * 200, 150 + (i % 2) * 90,
        ['#ffd166', '#2dd4bf', '#a78bfa', '#4ade80', '#38b6ff'][i], 42, 300);
      for (let i = 0; i < 12; i++) updateEffects(1 / 60);
    } else {
      state.player.life = 0; state.keeper.life = 9;
    }
  }
}
if (shot) setupShot(shot);

function startDuel() {
  state = newGame();
  state.screen = 'battle';
  state.intent = computeIntent(state);
  sfx.deal();
}

const actions = {
  button(id) {
    if (id === 'play' || id === 'rematch') startDuel();
    else if (id === 'end-turn') endTurn();
  },
  selectCard(i) {
    const card = state.player.hand[i];
    if (!card) return;
    state.selected = state.selected === i ? -1 : i;
    if (state.selected >= 0) {
      state.message = card.cost > state.player.sparks
        ? `${card.name} costs ${card.cost} Sparks — you have ${state.player.sparks}.`
        : `${card.name} selected — choose a glowing lane.`;
      sfx.select();
    }
  },
  playToLane(lane) {
    if (state.selected < 0) { state.message = 'Select a card from your hand first.'; return; }
    const card = state.player.hand[state.selected];
    const played = playCard(state, 'player', state.selected, lane);
    if (!played) {
      state.message = `Not enough Sparks for ${card.name} (cost ${card.cost}).`;
      sfx.hurt(); return;
    }
    state.selected = -1;
    state.message = `${played.name} joins the ${state.lanes[lane].name}.`;
    const c = laneCenter(lane);
    burst(c.x, c.y + 110, ELEMENTS[played.element].color, 22, 220);
    sfx.play();
  },
  toggleHelp() { state.showHelp = !state.showHelp; },
  toggleMute() { state.message = toggleMute() ? 'Sound muted (M).' : 'Sound on (M).'; },
};

function endTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player') return;
  state.phase = 'keeper';
  state.selected = -1;
  state.message = 'The Vault Keeper reveals its hand…';
  const moves = keeperTurn(state);
  moves.forEach((move, i) => {
    setTimeout(() => {
      const c = laneCenter(move.lane);
      burst(c.x, c.y - 110, ELEMENTS[move.card.element].color, 22, 220);
      floatText(c.x, c.y - 170, move.card.name, '#fda4af', 30);
      sfx.play();
    }, 450 * (i + 1));
  });
  setTimeout(resolveAndAdvance, 450 * (moves.length + 1) + 350);
}

function resolveAndAdvance() {
  const events = resolveRound(state);
  events.forEach((ev, i) => {
    setTimeout(() => {
      const c = laneCenter(ev.lane);
      burst(c.x, c.y, '#ffd166', 34, 300);
      if (ev.toKeeper) floatText(c.x, c.y - 64, `-${ev.toKeeper}`, '#ffd166', 50);
      if (ev.toPlayer) floatText(c.x, c.y + 84, `-${ev.toPlayer}`, '#fb7185', 50);
      if (ev.toKeeper || ev.toPlayer) sfx.clash(); else sfx.deal();
    }, i * 420);
  });
  setTimeout(() => {
    if (checkEnd(state)) {
      if (state.screen === 'victory') {
        sfx.win();
        for (let i = 0; i < 6; i++) burst(200 + i * 180, 180, '#ffd166', 36, 320);
      } else sfx.lose();
      return;
    }
    startNextRound(state);
    state.intent = computeIntent(state);
    sfx.deal();
  }, events.length * 420 + 700);
}

attachInput(canvas, () => state, actions);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen) updateEffects(dt);
  render(ctx, state, frozen ? 4200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
