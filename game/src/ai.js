// The Vault Keeper: a readable opponent. It telegraphs an intent tell, then
// plays face-up one card at a time so its plan can be countered next round.
import { laneTotals, playCard } from './state.js';
import { ELEMENTS } from './cards.js';

const LANE_SHORT = ['Dawn', 'Zenith', 'Dusk'];

// Score a hypothetical play: swing the lane, exploit the element triangle,
// and prefer finishing lanes the Keeper already leads.
function scorePlay(state, card, laneIndex) {
  const totals = laneTotals(state, laneIndex);
  let score = card.power * 2 - card.cost;
  const beats = ELEMENTS[card.element].beats;
  if (beats && state.lanes[laneIndex].player.some(c => c.element === beats)) score += 5;
  if (state.lanes[laneIndex].player.some(c => ELEMENTS[c.element].beats === card.element)) score -= 4;
  if (totals.keeper >= totals.player) score += 2; // press a winning lane
  if (card.ability === 'rally' && laneIndex === 1) score += 3;
  if (card.ability === 'echo') score += 2;
  return score;
}

export function bestKeeperPlay(state) {
  let best = null;
  state.keeper.hand.forEach((card, handIndex) => {
    if (card.cost > state.keeper.sparks) return;
    for (let lane = 0; lane < 3; lane++) {
      const score = scorePlay(state, card, lane);
      if (!best || score > best.score) best = { handIndex, lane, card, score };
    }
  });
  return best;
}

// The intent tell shown during the player's turn: where the Keeper will push.
export function computeIntent(state) {
  const best = bestKeeperPlay(state);
  if (!best) return { lane: -1, element: null, text: 'The Keeper is gathering Sparks…' };
  const el = ELEMENTS[best.card.element];
  return {
    lane: best.lane,
    element: best.card.element,
    text: `Keeper threatens ${LANE_SHORT[best.lane]} Lane with ${el.label}!`,
  };
}

// Play the Keeper's whole turn, returning the moves for staged animation.
export function keeperTurn(state) {
  const moves = [];
  let guard = 0;
  while (guard++ < 6) {
    const best = bestKeeperPlay(state);
    if (!best || best.score < 0) break;
    const played = playCard(state, 'keeper', best.handIndex, best.lane);
    if (!played) break;
    moves.push({ card: played, lane: best.lane });
  }
  return moves;
}
