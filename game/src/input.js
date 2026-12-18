// Mouse + keyboard input. Actions are callbacks supplied by main.js.
import { LAYOUT, buttons, handX } from './render.js';

export function attachInput(canvas, getState, actions) {
  function toGame(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (canvas.width / r.width),
      y: (ev.clientY - r.top) * (canvas.height / r.height),
    };
  }
  canvas.addEventListener('pointerdown', ev => {
    const { x, y } = toGame(ev);
    const state = getState();
    for (const b of buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        actions.button(b.id); return;
      }
    }
    if (state.screen !== 'battle' || state.phase !== 'player') return;
    // Hand cards first.
    for (let i = 0; i < state.player.hand.length; i++) {
      const hx = handX(i, state.player.hand.length);
      if (x >= hx && x <= hx + LAYOUT.handW && y >= LAYOUT.handY - 30 && y <= LAYOUT.handY + LAYOUT.handH) {
        actions.selectCard(i); return;
      }
    }
    // Then lanes.
    LAYOUT.lanes.forEach((lane, i) => {
      if (x >= lane.x && x <= lane.x + lane.w && y >= lane.y && y <= lane.y + lane.h) {
        actions.playToLane(i);
      }
    });
  });

  window.addEventListener('keydown', ev => {
    const state = getState();
    const key = ev.key.toLowerCase();
    if (key === 'm') { actions.toggleMute(); return; }
    if (key === 'h') { actions.toggleHelp(); return; }
    if (state.screen === 'title' && (key === ' ' || key === 'enter')) { actions.button('play'); return; }
    if ((state.screen === 'victory' || state.screen === 'defeat') && (key === ' ' || key === 'enter')) {
      actions.button('rematch'); return;
    }
    if (state.screen !== 'battle' || state.phase !== 'player') return;
    if (key >= '1' && key <= '5') actions.selectCard(Number(key) - 1);
    else if (key === 'q') actions.playToLane(0);
    else if (key === 'w') actions.playToLane(1);
    else if (key === 'e') actions.playToLane(2);
    else if (key === ' ') { ev.preventDefault(); actions.button('end-turn'); }
  });
}
