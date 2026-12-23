/**
 * The six forms of the hero sculpture (lib/sculpture.ts). The same balls rearrange into each thing Omar builds.
 * A form is a list of resting places plus how they move; `dot` is the orange ball, the request being handled.
 */
import { CatmullRomCurve3, Vector3, type Vector4 } from 'three';

export type FormId = 'agents' | 'voice' | 'vision' | 'knowledge' | 'servers' | 'apps';
export type Vec = [number, number, number];
/** [x, y, z, size, ...what the form needs to know]; `n` is the outward normal, so balls that face away can hide. */
export type Pt = number[] & { n?: Vec };
export type Form = {
  pts: Pt[];
  yaw: number;
  spin?: number;
  live(p: Pt, t: number, out: Vector4): void;
  dot(t: number, out: Vector3): void;
  /** For every ball: the place it takes, and whether it is needed at all. */
  map: Int16Array;
  on: Uint8Array;
};

export const N = 1600; // balls
const S = 0.07; // lattice spacing
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
export const sm = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

const EMPTY = { map: new Int16Array(0), on: new Uint8Array(0) };
export const forms = {} as Record<FormId, Form>;
{ // a phone, its page scrolling
  const pts: Pt[] = [], C = 17, R = 33;
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) {
    const ex = Math.min(i, C - 1 - i), ey = Math.min(j, R - 1 - j);
    if (ex + ey < 2) continue;
    const edge = ex === 0 || ey === 0 || ex + ey === 2 && ex === 1;
    const x = (i - (C - 1) / 2) * S, y = ((R - 1) / 2 - j) * S;
    pts.push([x, y, 0, edge ? 1 : 0.2, edge ? -1 : i, j]);
    if (edge) for (const z of [-1, -2]) pts.push([x, y, z * S, 1, -1, j]);
  }
  const ui = (i: number, j: number) => { // one card is 12 rows: a picture, two lines, a gap
    const r = ((j % 12) + 12) % 12, k = ((Math.floor(j / 12) % 3) + 3) % 3;
    if (i < 3 || i > 13) return 0.16;
    if (r < 6) return 1 - 0.68 * sm(3.1, 1.5, Math.hypot(i - (k === 1 ? 6 : k ? 10 : 8), r - 2.5));
    if (r === 7) return i < 12 - k ? 0.8 : 0.16;
    if (r === 9) return i < 7 + k ? 0.5 : 0.16;
    return 0.16;
  };
  forms.apps = {...EMPTY, pts, yaw: 0.5, live(p, t, o) {
    o.set(p[0], p[1], p[2], p[3]);
    if (p[4] < 0) return;
    const s = Math.floor(t / 2.2) + ease((t % 2.2) / 0.9), y = p[5] + s * 6, a = Math.floor(y), f = y - a;
    o.w = mix(ui(p[4], a), ui(p[4], a + 1), f) * sm(0.6, 2, p[5]) * sm(0.6, 2, R - 1 - p[5]);
  }, dot(t, v) { const u = t % 2.2, d = ease(u / 0.9); v.set(0.2, mix(-0.55, 0.15, d) - 0.7 * ease((u - 1.1) / 1), 0.17 + 0.12 * Math.sin(Math.PI * clamp((u - 1.1) / 1))); }};
}
{ // a voice
  const pts: Pt[] = [], C = 39, R = 27;
  for (let i = 0; i < C; i++) for (let j = 0; j < R; j++) pts.push([(i - (C - 1) / 2) * S, (j - (R - 1) / 2) * S, 0, 1, i, j - (R - 1) / 2]);
  const amp = (x: number, t: number) => { const e = Math.exp(-((x / 11.5) ** 2)); return 0.6 + 12 * e * (0.32 + 0.68 * Math.abs(Math.sin(x * 0.44 + t * 1.5) * Math.cos(x * 0.17 - t * 0.9))); };
  forms.voice = {...EMPTY, pts, yaw: 0.32, live(p, t, o) {
    const a = amp(p[4] - 19, t), q = Math.abs(p[5]);
    o.set(p[0], p[1], p[2], q < 0.5 ? 1 : sm(-0.7, 0.7, a - q));
  }, dot(t, v) { const x = 14 * Math.sin(t * 0.55); v.set(x * S, (amp(x, t) + 1.9) * S, 0); }};
}
const ball = (n: number, r: number, c: Vec, f: (x: number, y: number, z: number, n: Vec) => void) => { for (let i = 0; i < n; i++) { const y = 1 - (2 * i + 1) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; f(c[0] + r * q * Math.cos(a), c[1] + r * y, c[2] + r * q * Math.sin(a), [q * Math.cos(a), y, q * Math.sin(a)]); } };
{ // an orchestrator and its agents
  const pts: Pt[] = [], sat: Vec[] = [];
  const put = (p: Pt, n: Vec) => ((p.n = n), pts.push(p));
  ball(400, 0.37, [0, 0, 0], (x, y, z, n) => put([x, y, z, 1, -1], n));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2, c: Vec = [Math.cos(a) * 1.02, (k % 2 ? 0.42 : -0.42) + 0.1 * Math.sin(k * 2), Math.sin(a) * 1.02];
    sat.push(c);
    ball(140, 0.215, c, (x, y, z, n) => put([x, y, z, 1, k], n));
    const L = Math.hypot(...c), n = 7;
    for (let i = 0; i < n; i++) { const u = (0.44 + ((L - 0.74) * (i + 0.5)) / n) / L; pts.push([c[0] * u, c[1] * u, c[2] * u, 0.34, k, u]); }
  }
  const T = 1.9, seq = [0, 2, 5, 1, 4, 3];
  forms.agents = {...EMPTY, pts, yaw: 0, spin: 0.22, live(p, t, o) {
    const k = seq[Math.floor(t / T) % 6], u = (t % T) / T, on = p[4] === k ? sm(0.3, 0.42, u) * (1 - sm(0.62, 0.95, u)) : 0;
    const b = p[4] === -1 ? 1 + 0.03 * Math.sin(t * 2) : 1 + 0.1 * on, c = p[4] < 0 || p[5] ? [0, 0, 0] : sat[p[4]];
    o.set(mix(c[0], p[0], b), mix(c[1], p[1], b), mix(c[2], p[2], b), p[3]);
  }, dot(t, v) { const c = sat[seq[Math.floor(t / T) % 6]], u = (t % T) / T, q = mix(0.4, 0.74, ease(u / 0.4)) - 0.34 * ease((u - 0.58) / 0.4); v.set(c[0] * q, c[1] * q, c[2] * q); }};
}
{ // documents: the request reads down the page and stops at the line that answers it
  const pts: Pt[] = [], C = 21, R = 28, FOLD = 5;
  const put = (p: Pt, n: Vec) => ((p.n = n), pts.push(p));
  const lines = [[4, 9], [8, 17], [10, 15], [12, 17], [14, 12], [18, 17], [20, 14], [22, 16], [24, 10]]; // row, last column
  const at = (i: number, j: number) => [(i - (C - 1) / 2) * S, ((R - 1) / 2 - j) * S];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const cut = i - (C - 1 - FOLD) - j; // the folded corner
    if (cut > 0) continue;
    const rim = i === 0 || j === 0 || i === C - 1 || j === R - 1 || cut === 0 || (j <= FOLD && i === C - 1 - FOLD) || (j === FOLD && i >= C - 1 - FOLD);
    const l = lines.findIndex(([y, x]) => y === j && i > 2 && i <= x);
    const [x, y] = at(i, j);
    put([x, y, 0, rim ? 1 : l === 0 ? 1 : l > 0 ? 0.62 : 0.14, rim ? -1 : l], [0, 0, 1]);
  }
  for (let q = 1; q < 3; q++) for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { // the pages behind show as edges
    const [x, y] = at(i, j), X = x + q * 0.21, Y = y + q * 0.14;
    if (j === 0 || i === C - 1) put([X, Y, -q * 0.2, 0.8, -1], [0, 0, 1]);
  }
  const T = 3, seq = [2, 6, 4, 7, 1, 5];
  const row = (l: number) => ((R - 1) / 2 - lines[l][0]) * S;
  forms.knowledge = {...EMPTY, pts, yaw: 0.42, live(p, t, o) {
    const l = seq[Math.floor(t / T) % 6], u = (t % T) / T, on = p[4] === l ? sm(0.28, 0.45, u + (0.2 - p[0]) * 0.06) * (1 - sm(0.84, 1, u)) : 0;
    o.set(p[0] - 0.12, p[1] - 0.1, p[2] + 0.13 * on, p[3] + 0.5 * on);
  }, dot(t, v) {
    const n = Math.floor(t / T), u = (t % T) / T, a = seq[(n + 5) % 6], b = seq[n % 6], m = ease(u / 0.34);
    v.set(at(1.2, 0)[0] - 0.12 + (lines[b][1] - 1) * S * ease((u - 0.36) / 0.4) * (1 - ease((u - 0.86) / 0.14)), mix(row(n ? a : 0), row(b), m) - 0.1, 0.19);
  }};
}
{ // a car, being looked at
  const pts: Pt[] = [], L = 1.3;
  const key = [[-1, 0.46], [-0.96, 0.62], [-0.84, 0.8], [-0.6, 0.92], [-0.3, 0.96], [-0.02, 0.94], [0.2, 0.84], [0.42, 0.65], [0.56, 0.58], [0.8, 0.52], [0.95, 0.43], [1, 0.34]];
  const curve = new CatmullRomCurve3(key.map(([x, y]) => new Vector3(x, y, 0))), smp = curve.getPoints(300);
  const top = (x: number) => { const q = clamp(x / L, -1, 1); let k = 1; while (k < 300 && smp[k].x < q) k++; const a = smp[k - 1], b = smp[k]; return mix(a.y, b.y, clamp((q - a.x) / (b.x - a.x || 1))); };
  const wide = (x: number) => 0.5 - 0.15 * Math.abs(x / L) ** 5;
  const wheel = [-0.8, 0.82], put = (p: Pt, n: Vec) => ((p.n = n), pts.push(p));
  const BELT = 0.56;
  for (let i = 0; i <= 37; i++) {
    const x = mix(-L, L, i / 37), h = top(x), w = wide(x), belt = Math.min(h - 0.03, BELT);
    for (const s of [-1, 1]) {
      for (let y = 0.1; y < belt; y += S) if (!wheel.some((c) => Math.hypot(x - c, y - 0.03) < 0.275)) put([x, y, s * w, 1], [0, 0, s]);
      for (let y = BELT + 0.02; y < h - 0.05; y += S) put([x, y, s * mix(w, w - 0.13, (y - BELT) / 0.4), Math.abs(x + 0.2) < 0.036 || Math.abs(x + 0.92) < 0.07 ? 1 : 0.24], [0, 0.2, s]);
    }
    const q = x / L, glass = (q > 0.12 && q < 0.45) || (q < -0.8 && q > -0.97), tw = mix(w - 0.01, w - 0.13, sm(BELT, 0.9, h));
    const dy = top(x + 0.03) - top(x - 0.03), nl = Math.hypot(dy, 0.06);
    for (let k = 0; k < 13; k++) put([x, h, mix(-tw, tw, k / 12), glass && k > 0 && k < 12 ? 0.24 : 1], [-dy / nl, 0.06 / nl, 0]);
  }
  for (const e of [-1, 1]) for (let y = 0.1; y < (e > 0 ? 0.3 : 0.42); y += S) for (let k = 1; k < 10; k++) put([e * L, y, mix(-0.35, 0.35, k / 10), 1], [e, 0, 0]);
  for (const c of wheel) for (const s of [-1, 1]) for (const [R0, n, z] of [[0.205, 20, 0.47], [0.145, 14, 0.48], [0.0, 1, 0.49]])
    for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; put([c + R0 * Math.cos(a), 0.03 + R0 * Math.sin(a), s * z, 1], [0, 0, s]); }
  for (const p of pts) p[1] -= 0.4;
  const at = (t: number) => -1.45 * Math.cos(t * 0.75);
  forms.vision = {...EMPTY, pts, yaw: -0.62, live(p, t, o) { const d = (p[0] - at(t)) / 0.17, g = Math.exp(-d * d); o.set(p[0], p[1] + 0.035 * g, p[2] * (1 + 0.1 * g), p[3] * (1 + 0.28 * g)); },
    dot(t, v) { const x = at(t); v.set(x, top(clamp(x, -L, L)) - 0.4 + 0.15, 0); }};
}
{ // servers
  const pts: Pt[] = [], put = (p: Pt, n: Vec) => ((p.n = n), pts.push(p)), RH = 26;
  for (let r = 0; r < 3; r++) {
    const x0 = (r - 1) * 0.84;
    for (let j = 0; j < RH; j++) {
      const y = ((RH - 1) / 2 - j) * S, bar = j % 5 === 0;
      for (let i = 0; i < 9; i++) put([x0 + (i - 4) * S, y, 0.24, bar || i === 0 || i === 8 ? 1 : 0.2, i, j, r], [0, 0, 1]);
      for (let k = 1; k < 7; k++) put([x0 + 4 * S, y, 0.24 - k * S, 1, -1], [1, 0, 0]);
    }
    for (let i = 0; i < 9; i++) for (let k = 1; k < 7; k++) put([x0 + (i - 4) * S, ((RH - 1) / 2) * S, 0.24 - k * S, 1, -1], [0, 1, 0]);
  }
  forms.servers = {...EMPTY, pts, yaw: -0.5, live(p, t, o) {
    o.set(p[0], p[1], p[2], p[3]);
    if (p[4] > 1 && p[4] < 7 && (p[5] % 5 === 2 || p[5] % 5 === 3)) { const b = Math.sin(t * (1.2 + rnd(Math.floor(p[5] / 5) + p[6] * 7) * 2) + p[4] * 0.8 + Math.floor(p[5] / 5) * 2); o.w = mix(0.2, 0.9, sm(-0.3, 0.6, b)); }
  }, dot(t, v) { const T = 3, n = Math.floor(t / T), u = ease(((t % T) / T) * 1.25), r = n % 3; v.set(mix((r - 1) * 0.84, (((r + 1) % 3) - 1) * 0.84, ease(((t % T) / T - 0.8) / 0.2)), mix(0.75, -0.75, u) + 1.5 * ease(((t % T) / T - 0.8) / 0.2), 0.42); }};
}
// most important first: what he is hired for, then what carries it
export const ORDER: FormId[] = ['agents', 'voice', 'vision', 'knowledge', 'servers', 'apps'];
// each form hands every ball a place; neighbours stay neighbours, so the change reads as one movement
for (const id of ORDER) {
  const f = forms[id], c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  const n = f.pts.length, idx = [...f.pts.keys()];
  const sx = (p: Pt) => p[0] * c + p[2] * s;
  idx.sort((a, b) => sx(f.pts[a]) - sx(f.pts[b]));
  const cols = 34, out: number[] = [];
  for (let k = 0; k < cols; k++) out.push(...idx.slice(Math.round((k * n) / cols), Math.round(((k + 1) * n) / cols)).sort((a, b) => f.pts[a][1] - f.pts[b][1]));
  f.map = new Int16Array(N);
  f.on = new Uint8Array(N);
  const used = new Set<number>();
  for (let i = 0; i < N; i++) { const q = Math.min(n - 1, Math.floor((i * n) / N)); f.map[i] = out[q]; f.on[i] = used.has(q) ? 0 : 1; used.add(q); }
}

