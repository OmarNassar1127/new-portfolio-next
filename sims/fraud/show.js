// The show: puts the machine, the invoices, the coins and the camera on the stage, and gives the visitor the hammer. The film
// is a function of its time and of one number: how often this customer paid late. Whoever pulls the hammer sets that number.
import * as THREE from 'three';
import {clearRadius, thud} from '../shared-cards/number.js';
import {createStudio} from '../shared-cards/studio.js';
import {clamp, dent, easeInOut, easeOut, mix, rng, smooth, spring} from '../shared-cards/util.js';
import {createView} from '../shared-cards/view.js';
import {cameraKeys} from './camera.js';
import {createCoins} from './coin.js';
import {T} from './film.js';
import {createMachine} from './machine.js';
import {AMOUNT, FILM_LATE, HISTORY, LAST, LEVELS, NEXT, NUMBER, SLAB, STRIKES, countsAt, euro, lateOf, piecesFor} from './model.js';
import {COINS, FRONT, createCoinMotion, createRail, hammer, hop, notch, releaseAt, shardAt, slabX} from './motion.js';
import {beadAt, createSlabs} from './slab.js';

const SHEETS = NEXT + 6, SPARKS = 260, ORDER = [11, 10, 8, 9, 6, 7, 5, 3, 4, 1, 0, 2]; // which payments were late, in the order the hammer counts them
const HOLD = T.click + 1; // where the film waits while the visitor has the hammer
const PULL = 0.4; // the share of the picture's width that is a full pull
const NEXT_RISK = [12, 5, 9, 2, 11, 7, 10, 3]; // what the button strikes with, one after the other
const euros = (n) => `€${n.toLocaleString('en-US')}`;

export function createShow({canvas, dark = false, coarse = false, narrow = false, lang = 'en'}) {
  const studio = createStudio(canvas, {dark, coarse}), {mats} = studio, rail = createRail(narrow), motion = createCoinMotion(narrow, rail);
  const machine = createMachine(studio, rail, coarse), slabs = createSlabs(studio, SHEETS, coarse, lang), coins = createCoins(studio, COINS, coarse);
  const view = createView(studio, {keys: cameraKeys(narrow), loop: T.loop});
  const beadMat = studio.misty(mats.hot.clone());
  beadMat.color.set('#ffffff'); beadMat.emissiveIntensity = 0;
  const beads = studio.many(new THREE.SphereGeometry(0.0235, 20, 14), beadMat, SHEETS * HISTORY);
  beads.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SHEETS * HISTORY * 3), 3);

  // the finest bits: sparks that hang in the air with the rest
  const sparks = studio.balls(SPARKS, 1, mats.hot), dust = new Float32Array(SPARKS * 4), R = rng(21), across = narrow ? 1 : 1.35;
  const fly = Array.from({length: SPARKS}, () => { const a = R() * 6.283, w = 0.25 + 1.75 * R() ** 0.8; return {x: Math.cos(a) * w * across, y: Math.sin(a) * w * 0.85, z: 0.2 + 3.1 * R() ** 1.6, r: 0.006 + 0.013 * R() ** 3, k: R()}; });

  // where the lost coin touches the floor: a close-up shows more than the shadow of the lamps can
  const touch = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {k: {value: 0}, shade: {value: new THREE.Color()}}, vertexShader: 'varying vec2 v; void main(){ v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float k; uniform vec3 shade; void main(){ float a = max(0., 1. - length(v)); gl_FragColor = vec4(shade, a * a * (3. - 2. * a) * k); }'}));
  touch.position.y = 0.004;
  studio.scene.add(touch);

  const hot = new THREE.Color(), calm = new THREE.Color(), off = new THREE.Color(), col = new THREE.Color(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion();
  studio.onLook((look) => { touch.material.uniforms.shade.value.set(look.shadow).convertLinearToSRGB(); hot.set(look.piece.real).multiplyScalar(look.dark ? 1.25 : 1.1); calm.set(look.dark ? '#8c8b85' : '#a9a8a1'); off.set(look.dark ? '#4c4c47' : '#55544f'); });

  let t = 0, late = FILM_LATE, turn = 0, angle = notch(0), aspect = 1;
  let hand = null; // {pull, base, sum, auto}: somebody has the hammer, or the button lifts it
  let sought = 9, ghosts = null, ghostT = 0, oldAngle = 0;
  const mouse = {x: 0, y: 0, on: false, kx: 0, ky: 0};

  const lit = () => (hand ? Math.round(hand.pull) : t < T.hit ? clamp(Math.floor((t - T.click) / T.step) + 1, 0, late) : late);
  const from = () => notch(late);

  /** The next invoice comes in; whatever was going on falls away. */
  function fresh() {
    if (t < releaseAt(from()) && !ghosts && sought > 0.5) return; // it stands there already
    ghosts = []; ghostT = t; oldAngle = angle;
    const list = [...motion.crown(late).map((c) => ({...motion.big(c, t)})), ...motion.flights.map((f) => ({...motion.small(f, t)}))];
    // the motion hands out one object again and again: copy what it says before the next one
    list.length = 0;
    for (const c of motion.crown(late)) { const o = motion.big(c, t); list.push({...o, q: o.q.clone()}); }
    for (const f of motion.flights) { const o = motion.small(f, t); list.push({...o, q: o.q.clone()}); }
    ghosts = list;
    sought = 0;
  }
  function take(auto) {
    view.cut();
    fresh();
    const now = t < T.hit && !hand ? lit() : hand ? hand.pull : 0;
    hand = {pull: ghosts && sought === 0 ? 0 : now, base: 0, sum: 0, auto, age: 0, goal: auto ? NEXT_RISK[turn++ % NEXT_RISK.length] : 0};
    hand.base = hand.pull;
    t = HOLD;
  }
  function letGo() {
    late = clamp(Math.round(hand.pull), 1, HISTORY);
    hand = null;
    t = releaseAt(from());
  }

  function look(shake) {
    const lean = hand ? 0.12 * (hand.pull / HISTORY) : 0;
    const there = hand ? [0, SLAB.y + 0.84, -0.66, 0.9 + lean, 0.05, narrow ? 3.5 : 5.4, narrow ? 4.2 : 3.9] : null;
    view.place(t, there, shake);
    const c = view.now, d = view.distance, cam = studio.camera, wide = smooth(1.4, 4.4, c[6]);
    // the picture answers the pointer a little, as if you moved your head
    v3.setFromMatrixColumn(cam.matrixWorld, 0);
    cam.position.addScaledVector(v3, mouse.kx * d * 0.07); cam.position.y += -mouse.ky * d * 0.035 + d * 0.01 * Math.abs(mouse.ky);
    cam.lookAt(c[0], c[1] + shake, c[2]); cam.updateMatrixWorld();
    const end = smooth(LAST + 1.0, LAST + 1.9, t) * (1 - smooth(T.open, T.open + 0.9, t));
    studio.mist(d + mix(mix(2.4, 3.5, wide), 0.7, end), d + mix(mix(9, 13, wide), 2.6, end));
    studio.alone(end, clearRadius(NUMBER.width) - 0.35, 0, FRONT + 1.1); // its middle lies in front of the number, so the machine behind it is gone
    const low = mix(1.7, 2.7, smooth(T.gone, T.gone + 0.8, t) * (1 - smooth(T.thaw, T.thaw + 0.5, t))); // the close-up of the lost coin sees the floor far behind it
    const fin = smooth(LAST + 0.7, LAST + 1.6, t) * (1 - smooth(T.open + 0.2, T.open + 0.9, t));
    studio.light(mix(c[0], 0, fin), mix(Math.max(0.5, c[1] - 0.25), 1.1, fin), mix(c[2] + 0.2, FRONT, fin), mix(mix(low, 3.6, wide), 3, fin));
  }

  /** The dark spot under a coin, at its lowest point; a coin that lies flat has it all round. */
  function under(o) {
    v3.set(0, 0, 1).applyQuaternion(o.q);
    const up = Math.min(1, Math.abs(v3.y)), side = Math.sqrt(1 - up * up), low = o.y - o.r * side - (o.d / 2) * up, way = Math.sign(v3.y) * (o.r * side < 0.001 ? 0 : (up * o.r) / side), k = 1 - smooth(0, 0.3, low);
    touch.visible = o.r > 0 && k > 0 && t < T.thaw + 0.3;
    touch.position.x = o.x + v3.x * way * 0.62; touch.position.z = o.z + v3.z * way * 0.62;
    touch.scale.setScalar(o.r * mix(0.62, 1.42, up ** 3));
    touch.material.uniforms.k.value = mix(0.75, 0.5, up) * k * (1 - smooth(T.thaw, T.thaw + 0.3, t));
  }

  function draw() {
    const count = lit(), s = t - T.hit, jumpIn = 1 - easeOut(sought / 0.5);
    // the hammer: up with every late payment, or in the visitor's hand
    if (hand) angle = mix(notch(hand.pull), oldAngle, ghosts ? 1 - easeInOut(sought / 0.35) : 0);
    else if (t < releaseAt(from())) { let up = 0; for (let k = 0; k < late; k++) up += spring(t - T.click - k * T.step, 13, 24); angle = notch(up); }
    else angle = hammer(t, from());
    machine.arm.rotation.x = angle;
    machine.road.position.y = hand ? -0.9 : -0.9 * (1 - easeOut((t - T.hit + 1.5) / 0.9)) - 0.9 * smooth(T.thaw + 0.1, T.thaw + 0.8, t);
    for (let i = 0; i < HISTORY; i++) machine.light(i, col.copy(calm).lerp(hot, t < T.open ? smooth(0, 0.5, count - i) * (hand || t < T.thaw ? 1 : 1 - smooth(T.thaw, T.thaw + 0.4, t)) : 0));

    // the invoices, each with the last twelve payments of its customer
    for (let m = 0; m < SHEETS; m++) {
      let x = slabX(m, t);
      if (x === null) { slabs.hide(m); for (let i = 0; i < HISTORY; i++) beads.setMatrixAt(m * HISTORY + i, m4.makeScale(0, 0, 0)); continue; }
      const mine = m === 0 || (m === NEXT && t > T.home), n = m === 0 ? count : m === NEXT ? 0 : lateOf(m), [, cols, rows] = LEVELS[m === 0 ? count : 0], y = SLAB.y + hop(m, t);
      if (ghosts) x -= 2.4 * jumpIn;
      slabs.set(m, x, y, 0, 0, cols, rows, m === 0 && count ? (hand ? 1 : 0.35 + 0.65 * Math.exp(-3 * ((t - T.click) % T.step))) * smooth(0, 0.2, hand ? hand.pull - 0.4 : t - T.click) : 0);
      for (let i = 0; i < HISTORY; i++) {
        const [bx, by] = beadAt(i), k = ORDER.indexOf(i), bad = mine ? k < (hand ? count : late) : k < n;
        let on = bad ? 1 : 0, big = 1;
        if (m === 0 && !hand) { // from left to right, one by one
          const rank = ORDER.slice(0, late).filter((q) => q < i).length, u = t - T.click - rank * T.step;
          on = bad ? smooth(0, 0.08, u) : 0; big = 1 + (bad ? 1.1 * Math.max(0, dent(u, 7, 12)) : 0);
        }
        if (m === NEXT) on = 0;
        beads.setMatrixAt(m * HISTORY + i, m4.compose(v3.set(x + bx, y + by, SLAB.d / 2 + 0.002), q4.identity(), s3.set(big, big, big)));
        col.copy(m === 0 || m === NEXT ? off : off).lerp(hot, on).toArray(beads.instanceColor.array, (m * HISTORY + i) * 3);
      }
    }
    slabs.pose((sh, o) => {
      if (!ghosts) return shardAt(sh, t, o, across);
      shardAt(sh, ghostT, o, across);
      o.y -= 7 * sought * sought; o.size *= 1 - smooth(0.1, 0.45, sought);
    });

    const spray = !ghosts && s > 0 && t < T.leave + 3;
    sparks.mesh.visible = spray;
    if (spray) { fly.forEach((f, i) => { const b = 1.02 * (1 - Math.exp(-s / (0.05 + 0.03 * f.k))) + 0.012 * s; dust.set([f.x * b, SLAB.y + 0.2 * b + f.y * b, f.z * b, f.r * (1 - smooth(0, 0.6, t - T.leave - 2.2 * f.k))], i * 4); }); sparks.set(dust); }

    // the coins
    coins.heat(s > 0 ? Math.exp(-2.2 * s) : 0);
    const crown = motion.crown(late);
    touch.visible = false;
    for (let i = 0; i < COINS; i++) {
      let o;
      if (ghosts) { o = ghosts[i < 30 ? i : ghosts.length - NUMBER.length + i - 30]; if (i < 30 && i >= ghosts.length - NUMBER.length) o = null; if (o) { const k = sought; o = {...o, y: o.y - 7 * k * k, r: o.r * (1 - smooth(0.1, 0.45, k))}; } }
      else o = i < 30 ? (crown[i] ? motion.big(crown[i], t) : null) : motion.small(motion.flights[i - 30], t);
      coins.set(i, o ?? NONE);
      if (o && !ghosts && i < 30 && crown[i].lost) under(o);
    }

    let shake = thud(t - T.land) + (s > 0 && s < 0.9 ? 0.05 * Math.exp(-6 * s) * Math.sin(44 * s) : 0);
    for (const k of STRIKES) { const u = t - k.at; if (u > 0 && u < 0.5) shake += 0.045 * Math.exp(-8 * u) * Math.sin(40 * u); }
    look(hand ? 0 : shake);
    slabs.send(); coins.send();
    beads.instanceMatrix.needsUpdate = beads.instanceColor.needsUpdate = true;
    studio.draw();
  }
  const NONE = {x: 0, y: 0, z: 0, r: 0, d: 0.1, q: new THREE.Quaternion(), late: 1, tone: 0, lost: 0};

  function caption() {
    if (hand) { const k = hand.auto ? hand.goal : clamp(Math.round(hand.pull), 1, HISTORY); return `Paid late ${k} of 12 times: ${piecesFor(k)} payments of ${euros(euro(k))}.`; }
    if (t < T.click - 0.1) return `A month of car rental: ${euros(AMOUNT)}.`;
    if (t < T.hit) return late === FILM_LATE ? 'Every late payment lifts the hammer.' : `Paid late ${late} of 12 times.`;
    if (t < T.hit + 0.7) return '';
    if (t < T.leave + 1.4) return `Now it is ${piecesFor(late)} payments of ${euros(euro(late))}.`;
    if (t < T.gone + 0.2) return 'They go out one by one.';
    if (t < T.thaw + 0.9) return `One is not paid: ${euros(euro(late))} lost, not ${euros(AMOUNT)}.`;
    if (t < T.land - 1.6) return 'Who pays on time is left alone.';
    if (t < T.land + 0.2) return '';
    return t < T.open ? '73% fewer payment defaults.' : '';
  }

  return {
    play(dt) {
      sought += dt;
      if (sought > 0.5) ghosts = null;
      if (hand) {
        hand.age += dt;
        if (hand.auto) { hand.pull = hand.goal * easeInOut((hand.age - 0.25) / 0.75); if (hand.age > 1.15) letGo(); }
      } else {
        const was = t;
        t += dt;
        // few payments leave quickly: do not wait for more
        const first = motion.crown(late).first;
        if (was < T.frozen + 0.25 && t >= T.frozen + 0.25 && first - t > 0.5) { view.cut(); t = first - 0.3; }
        if (t >= T.loop) { t -= T.loop; late = FILM_LATE; }
      }
      const k = Math.min(1, dt * 4), there = mouse.on && !(hand && !hand.auto);
      mouse.kx += ((there ? mouse.x - 0.5 : 0) - mouse.kx) * k; mouse.ky += ((there ? mouse.y - 0.5 : 0) - mouse.ky) * k;
      view.play(dt);
      draw();
    },
    at(time) { if (time !== t) { t = time; hand = null; late = FILM_LATE; } sought = 9; ghosts = null; view.settle(); draw(); },
    get time() { return t; },
    get counts() { return countsAt(t); },
    get caption() { return caption(); },
    /** The button: the next customer, and a strike. */
    press() { take(true); },
    tap() { take(true); },
    grab() { take(false); },
    drag(dx) { if (!hand) return; hand.auto = false; hand.sum += dx; hand.pull = clamp(hand.base + (Math.abs(hand.sum) / PULL) * HISTORY * (hand.base > 0 && hand.sum * hand.way < 0 ? -1 : 1), 0, HISTORY); hand.way ??= Math.sign(hand.sum); },
    release() { if (hand && !hand.auto) letGo(); },
    hover(x, y, on) { mouse.x = x; mouse.y = y; mouse.on = on; },
    /** For tests: the strike of a customer who paid late k times, s seconds after contact. */
    test(k, s) { late = k; t = T.hit + s; hand = null; ghosts = null; view.settle(); draw(); },
    get state() { return {hand: hand && {pull: hand.pull, auto: hand.auto}, late, angle}; },
    setDark: studio.setDark, warm: studio.warm,
    size(w, h, ratio) { aspect = w / h; studio.size(w, h, ratio, narrow ? 0.055 : 0); },
    stats: () => ({'draw calls': studio.renderer.info.render.calls, triangles: studio.renderer.info.render.triangles}),
    dispose() { slabs.dispose(); coins.dispose(); studio.dispose(); },
  };
}
