// A film as the picture of a card. Loads three.js and the film only when the card comes near, draws only while the card
// can be seen, gives everything back when it is far away, and leaves vertical scrolling to the page. No motion wanted:
// one still, and it moves only when asked.

const PIXELS = 2.6e6; // a bigger picture gets a little less sharp instead of slow

/**
 * box: the element the picture fills. film: {first, still, rest, recount, totals}: where it starts; the moment of the
 * still; where a run that was asked for ends (no motion wanted); from when the numbers count along instead of standing
 * at their totals. load: () => import('./show.js'). lang: the language of the words inside the picture ('en' or 'nl').
 * on: {caption, counts, inside, touched, ready, failed}, all optional. Captions are always English: captions-nl.js has the Dutch.
 */
export function mountCard(box, {film, load, dark = false, lang = 'en', on = {}}) {
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
  let show = null, canvas = null, narrow = null, loading = false, seen = false, close = false, asked = false, frame = 0, last = 0, ratio = 1, slow = 0, fresh = false, before = 0, early = false, spoken = lang;
  let time = quiet ? film.still : film.first;
  const totals = film.totals ?? {}, shown = {...totals}, told = {};

  const tell = (dt) => {
    const say = (what, v) => { if (told[what] !== v) { told[what] = v; on[what]?.(v); } };
    say('caption', show.caption ?? '');
    say('inside', !!show.inside);
    if (show.time < before - 5) fresh = false;
    before = time = show.time;
    const goal = !quiet || asked ? (fresh || show.time > film.recount ? show.counts : totals) : totals;
    for (const k in shown) { shown[k] += (goal[k] - shown[k]) * Math.min(1, dt * 14); if (Math.abs(goal[k] - shown[k]) < 0.5) shown[k] = goal[k]; }
    const n = Object.fromEntries(Object.entries(shown).map(([k, v]) => [k, Math.round(v)])), key = Object.values(n).join();
    if (key !== told.counts) { told.counts = key; on.counts?.(n); }
  };
  const loop = (now) => {
    frame = requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    if (ms <= 0) return;
    const dt = Math.min(0.05, ms / 1000), was = show.time;
    show.play(dt);
    tell(dt);
    // too slow for this device: fewer pixels, the same film
    slow = ms > 21 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); slow = 0; show.size(box.clientWidth, box.clientHeight, ratio); }
    if (quiet && was < film.rest && show.time >= film.rest) { asked = false; run(); }
  };
  function run() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!show || !seen || document.hidden || (quiet && !asked)) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
  function fit() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!show || !w || !h) return;
    if (w / h < 1 !== narrow) return build(); // turned from upright to flat: another set
    show.size(w, h, ratio);
    if (!frame) show.at(show.time);
  }
  async function build() {
    if (loading) return;
    loading = true;
    try { await make(); } catch (e) { console.warn('No film, the still stays:', e); on.failed?.(); return; } // no WebGL: loading stays true, so nothing tries again
    loading = false;
    if (show && spoken !== lang) build(); else fit(); // switched or turned while it was being made
    if (show && early) { early = false; press(); }
  }
  async function make() {
    const {createShow} = await load();
    await Promise.all([600, 700, 780].map((w) => document.fonts.load(`${w} 16px "Mona Sans"`))).catch(() => {}); // for text drawn inside the picture
    const c = document.createElement('canvas');
    c.className = 'film';
    narrow = box.clientWidth / box.clientHeight < 1;
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(PIXELS / (box.clientWidth * box.clientHeight)));
    spoken = lang;
    const next = createShow({canvas: c, dark, coarse, narrow, lang});
    next.size(box.clientWidth, box.clientHeight, ratio);
    await next.warm();
    if (!close) return next.dispose(); // gone again before it was ready
    next.setDark(dark);
    next.at(time);
    show?.dispose();
    canvas?.remove();
    show = next;
    canvas = c;
    box.append(c);
    listen(c);
    tell(1);
    requestAnimationFrame(() => { c.classList.add('on'); on.ready?.(show); });
    run();
  }
  /** Far away: the still takes over and the graphics memory goes back. The film goes on later from the same moment. */
  function drop() {
    if (!show) return;
    cancelAnimationFrame(frame);
    frame = 0;
    show.dispose();
    canvas.remove();
    show = canvas = null;
  }

  // a sideways drag turns it, a tap goes in; an up-and-down drag on a phone belongs to the page (touch-action: pan-y)
  function listen(el) {
    let p = null;
    const at = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const poke = () => { on.touched?.(); if (quiet && !frame) show.at(show.time); };
    el.addEventListener('pointerdown', (e) => { if (e.button === 0 && !p) p = {id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.timeStamp, moved: false}; });
    el.addEventListener('pointermove', (e) => {
      const [x, y] = at(e);
      if (e.pointerType === 'mouse') { show.hover?.(x, y, true); if (!p) el.style.cursor = show.over?.(x, y) ? 'pointer' : 'grab'; }
      if (!p || e.pointerId !== p.id) return;
      if (!p.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) { p.moved = true; el.setPointerCapture(p.id); show.grab(); el.style.cursor = 'grabbing'; }
      if (p.moved) { show.drag(((e.clientX - p.x) / el.clientWidth) * (coarse ? 0.8 : 1), e.pointerType === 'mouse' ? (e.clientY - p.y) / el.clientHeight : 0, (e.timeStamp - p.t) / 1000); poke(); }
      Object.assign(p, {x: e.clientX, y: e.clientY, t: e.timeStamp});
    });
    const end = (e) => {
      if (!p || e.pointerId !== p.id) return;
      if (p.moved) { if (e.timeStamp - p.t > 90) show.grab(); show.release(); } // held still before letting go: no spin
      else if (e.type === 'pointerup' && (!quiet || asked)) { show.tap?.(...at(e)); poke(); }
      p = null;
      el.style.cursor = 'grab';
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', () => show?.hover?.(0, 0, false));
  }

  function press() {
    if (!show) { early = true; return; } // still loading: it starts as soon as it is there
    asked = fresh = true;
    show.press();
    before = show.time;
    if (!frame) run();
  }

  const watch = (margin, f) => { const io = new IntersectionObserver(([e]) => f(e.isIntersecting), {rootMargin: margin}); io.observe(box); return io; };
  const eyes = [
    watch('250px', (near) => { if (near) { close = true; if (!show) build(); } }),
    watch('1400px', (near) => { if (!near) { close = false; drop(); } }),
    watch('0px', (v) => { seen = v; run(); }),
    new ResizeObserver(fit),
  ];
  eyes[3].observe(box);
  const key = (e) => { if (e.key === 'Escape') show?.leave?.(); };
  document.addEventListener('visibilitychange', run);
  document.addEventListener('keydown', key);
  return {
    /** The one button: show.press() does what the card promises. */
    press,
    /** Other words in the picture: the film is made again and goes on from the same moment. */
    setLang(l) { lang = l; if (show && spoken !== lang) build(); },
    setDark(d) { dark = d; if (!show) return; show.setDark(d); if (!frame) show.at(show.time); },
    stop() { eyes.forEach((e) => e.disconnect()); document.removeEventListener('visibilitychange', run); document.removeEventListener('keydown', key); close = false; drop(); },
    film,
    get show() { return show; },
    get running() { return frame > 0; },
    get ratio() { return ratio; },
  };
}
