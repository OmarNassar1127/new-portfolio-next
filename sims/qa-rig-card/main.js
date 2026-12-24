// The QA rig as the moving picture on its Selected work card: no panels and no controls, one two-week run in a loop.
// It draws only while the card can be seen: on screen, and not covered by the next card in the stack.
import {warmComposer} from 'teardown-kit/warm.js';
import {D2R, VIEW_FN} from '../qa-rig-shared/film.js';
import {N, TOTAL} from '../qa-rig-shared/model.js';
import {GROUPS} from '../qa-rig-shared/rig.js';
import {createRigStage} from '../qa-rig-shared/stage.js';

const RUN = 27; // seconds for the two weeks, the film's pace
const HOLD = 3;
const LOOP = RUN + HOLD;
const FADE = 0.5;
const START = 6; // begin with cubes already moving

const style = document.createElement('style');
style.textContent = 'html,body{background:#f3eee6;overflow:hidden;margin:0}#app{position:absolute;inset:0}#gl{position:absolute;inset:0;width:100%;height:100%}';
document.head.appendChild(style);
const canvas = document.createElement('canvas');
canvas.id = 'gl';
document.getElementById('app').appendChild(canvas);
const st = createRigStage({canvas});

const TIERS = [
  {samples: 8, shadow: 2048, pr: 2, every: 1},
  {samples: 4, shadow: 1024, pr: 2, every: 2},
  {samples: 4, shadow: 512, pr: 1.25, every: 3},
];
let tier = matchMedia('(pointer: coarse)').matches ? 1 : 0;
const fit = () => innerWidth && st.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, TIERS[tier].pr));
const applyTier = () => {
  st.setQuality(TIERS[tier]);
  fit();
};
applyTier();
addEventListener('resize', fit);

const seen = () => {
  const host = window.frameElement;
  if (!host) return !document.hidden;
  const b = host.getBoundingClientRect();
  const top = Math.max(0, b.top);
  const bottom = Math.min(parent.innerHeight, b.bottom);
  if (document.hidden || bottom - top < 8) return false;
  const hit = parent.document.elementFromPoint(b.left + b.width / 2, (top + bottom) / 2);
  return !hit || !host.closest('li') || host.closest('li').contains(hit);
};

const fade = Object.fromEntries(GROUPS.map((g) => [g, 1]));
const pick = new Array(N).fill(0);
let T = START;
let last = 0;
let running = false;
let slow = 0;
const frame = (now) => {
  if (!running) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  T += dt;
  slow = dt > 0.04 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 40 && tier < TIERS.length - 1) {
    tier++;
    slow = 0;
    applyTier();
  }
  const u = T % LOOP;
  // the rig is framed for 16:9; a narrower card moves the camera back so the dashboard stays in the picture
  const back = Math.max(1, 16 / 9 / (innerWidth / innerHeight));
  const cam = VIEW_FN.hero(0);
  st.frame(
    {r: Math.min(1, u / RUN) * TOTAL.runs, picked: -1, pick, fade},
    {...cam, az: (cam.az + 7 * Math.sin((T / LOOP) * 2 * Math.PI)) * D2R, el: cam.el * D2R, d: cam.d * back * 0.74, tx: 0.03, sy: 0},
    {screensEvery: TIERS[tier].every},
  );
  // the restart happens behind a short fade
  canvas.style.opacity = T < LOOP - FADE ? 1 : Math.min(1, u / FADE, (LOOP - u) / FADE);
  if (!window.SIM_SHOWN) {
    window.SIM_SHOWN = true;
    dispatchEvent(new Event('simframe'));
    parent.postMessage('qa-rig-card', location.origin);
  }
  requestAnimationFrame(frame);
};
const check = () => {
  const on = seen();
  if (on && !running) {
    last = performance.now();
    requestAnimationFrame(frame);
  }
  running = on;
};
warmComposer(st.renderer, st.composer, st.scene, st.camera).then(() => {
  check();
  setInterval(check, 300);
});
window.CARD = {st, get T() { return T; }, get running() { return running; }, get tier() { return tier; }};
