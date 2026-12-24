// Sound, only when somebody asks for it with the button. Everything is made here in code: the bell from the partials of a
// real desk bell, the answer as soft steel tones in the rhythm of its own syllables, blocks as ticks. No voices, no files.
import {voices} from './sea.js';

const NOTES = [0, 3, 5, 7, 10, 12, 15]; // steps above the ground tone; a sentence walks up and down over them
const ICON = {
  off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>',
  on: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
};

export function createSound(lang) {
  let ctx = null, out = null, hiss = null, on = false, button = null;
  function start() {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    const press = ctx.createDynamicsCompressor(), room = ctx.createConvolver(), wet = ctx.createGain(), n = Math.floor(ctx.sampleRate * 1.6), tail = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    room.buffer = tail; wet.gain.value = 0.16;
    out = ctx.createGain(); out.gain.value = 0;
    out.connect(press); out.connect(room); room.connect(wet); wet.connect(press); press.connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const tone = (at, f, v, long, type = 'sine', slide = 0) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, at + long * 0.6);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(out); o.start(at); o.stop(at + long + 0.02);
  };
  const brush = (at, f, v, long, q = 1.2) => {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + long * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(b).connect(g).connect(out); s.start(at, Math.random() * 0.5, long + 0.02);
  };
  const play = (f) => (...a) => { if (on && ctx?.state === 'running') f(ctx.currentTime + 0.01, ...a); };
  function set(yes) {
    on = yes;
    if (on && !ctx) start();
    if (on) ctx.resume();
    out?.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.04);
    if (!button) return;
    button.setAttribute('aria-pressed', on);
    button.firstChild.innerHTML = on ? ICON.on : ICON.off;
  }
  return {
    bell: play((at, v = 1) => { for (const [f, a, l] of [[2093, 0.2, 2.2], [2101, 0.13, 1.9], [4310, 0.09, 0.9], [6240, 0.05, 0.45], [9120, 0.03, 0.2]]) tone(at, f, a * v, l); brush(at, 5200, 0.25 * v, 0.03); }),
    /** The answer of one talk: its beats, from now on. */
    answer: play((at, talk, v = 1) => { let step = talk * 2; for (const [b, loud] of voices[talk].beats) { step += [2, -1, 1, -2, 3][Math.round(loud * 40) % 5]; const f = 196 * 2 ** (NOTES[((step % 7) + 7) % 7] / 12); tone(at + b, f, 0.2 * loud * v, 0.5); tone(at + b, f * 2.76, 0.035 * loud * v, 0.18); brush(at + b, 6400, 0.12 * loud * v, 0.16); } }),
    /** The word rises out of the beads. */
    word: play((at) => brush(at, 3400, 0.16, 0.4, 0.7)),
    tick: play((at, k) => { tone(at, 520 + 520 * k, 0.05, 0.07, 'triangle'); brush(at, 2600, 0.07, 0.025); }),
    thud: play((at) => { tone(at, 130, 0.7, 0.5, 'sine', 48); brush(at, 420, 0.4, 0.12, 0.6); }),
    get on() { return on; },
    /** Puts the button on the card. */
    button(canvas, narrow) {
      if (button || !canvas.isConnected) return;
      button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', lang === 'nl' ? 'Geluid' : 'Sound');
      button.style.cssText = `position:absolute;z-index:1;${narrow ? 'left:14px;bottom:14px' : 'right:24px;top:22px'};width:48px;height:48px;display:grid;place-items:center;padding:0;border-radius:99px;border:1px solid var(--strong, var(--hairline-strong));background:var(--surface);color:var(--ink)`;
      button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg>';
      button.addEventListener('click', () => set(!on));
      (canvas.closest('.frame') ?? canvas.parentElement).append(button);
      set(false);
    },
    dispose() { button?.remove(); button = null; ctx?.close(); ctx = null; on = false; },
  };
}
