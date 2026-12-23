/**
 * The hero sculpture: 1,600 steel balls that rearrange into the six things Omar builds, one at a time, and one
 * orange ball, the request. All balls are one instanced draw call. Loaded on demand by components/three/Sculpture.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ORDER, N, clamp, ease, forms, mix, rnd, sm, type Pt } from './sculpture-forms';

const HOLD = 5.2, MOVE = 1.5, SPREAD = 0.75; // seconds: a form rests, one ball travels, first to last ball leaves
const BOX = { w: 2.95, h: 2.42 }; // what every form fits in
const INK = { light: '#161614', dark: '#e9e8e2' };

type Options = {
  canvas: HTMLCanvasElement;
  /** The canvas is this much larger than the box the forms fit in, so balls in flight are not cut off. */
  bleed: number;
  dark: boolean;
  still: boolean;
  onForm: (index: number) => void;
};

export function createSculpture({ canvas, bleed, dark, still, onForm }: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const room = pm.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.6;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(18, 1, 0.1, 100);
  const sun = new THREE.DirectionalLight('#fff8ee', 2.2);
  sun.position.set(-2.4, 4.6, 3.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 5;
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 12 });
  const body = new THREE.Group();
  scene.add(body, sun, sun.target);

  const mat = new THREE.MeshPhysicalMaterial({ color: dark ? INK.dark : INK.light, roughness: 0.42, metalness: 0.2, clearcoat: 0.25, clearcoatRoughness: 0.35 });
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0335, 14, 9), mat, N);
  balls.castShadow = balls.receiveShadow = true;
  balls.frustumCulled = false;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 40, 26),
    new THREE.MeshPhysicalMaterial({ color: '#f2500f', roughness: 0.4, clearcoat: 0.4, envMapIntensity: 0.5 }),
  );
  dot.castShadow = true;
  body.add(balls, dot);

  // a soft pool of shade under the form
  const pc = document.createElement('canvas');
  pc.width = pc.height = 256;
  const pg = pc.getContext('2d')!, gr = pg.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(30,24,14,.34)');
  gr.addColorStop(0.45, 'rgba(30,24,14,.12)');
  gr.addColorStop(1, 'rgba(30,24,14,0)');
  pg.fillStyle = gr;
  pg.fillRect(0, 0, 256, 256);
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, toneMapped: false, opacity: dark ? 0 : 1 }),
  );
  pool.rotation.x = -Math.PI / 2 + 0.24;
  pool.position.y = -1;
  scene.add(pool);

  let cur = 0, prev = 0, now = 0, since = -(MOVE + SPREAD), poolW = 1.4;
  let yaw = forms[ORDER[0]].yaw;
  const clocks = ORDER.map(() => 0);
  const show = (i: number) => {
    i = (i + ORDER.length) % ORDER.length;
    if (i === cur) return;
    prev = cur;
    cur = i;
    since = still ? now - 99 : now;
    clocks[cur] = 0;
    onForm(cur);
    if (still) render(0);
  };

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, in: 0, on: false };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tip = new THREE.Vector3(99, 99, 0);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const A = new THREE.Vector4(), m4 = new THREE.Matrix4(), va = new THREE.Vector3(), vb = new THREE.Vector3();

  const step = (dt: number) => {
    now += dt;
    if (!still && now - since > HOLD + MOVE + SPREAD) show(cur + 1);
    const u = now - since, fa = forms[ORDER[prev]], fb = forms[ORDER[cur]];
    clocks[cur] += dt;
    if (prev !== cur && u < MOVE + SPREAD) clocks[prev] += dt;
    // a still picture shows the request at work, not at its starting point
    const ta = clocks[prev], tb = still ? 1.4 : clocks[cur];
    const follow = (rate: number) => (still ? 1 : Math.min(1, dt * rate));
    mouse.sx += (mouse.x - mouse.sx) * follow(4);
    mouse.sy += (mouse.y - mouse.sy) * follow(4);
    mouse.in += ((mouse.on ? 1 : 0) - mouse.in) * follow(5);
    yaw += (fb.yaw + 0.1 * Math.sin(now * 0.45) + (fb.spin ?? 0) * tb - yaw) * follow(2.6);
    body.rotation.set(0.16 + mouse.sy * 0.25, yaw + mouse.sx * 0.5, 0);
    body.updateMatrixWorld(true);
    ray.setFromCamera(ndc.set(mouse.x * 2, -mouse.y * 2), camera);
    ray.ray.intersectPlane(plane, tip);

    const M = body.matrixWorld.elements;
    const facing = ({ n }: Pt) => (n ? sm(-0.1, 0.12, n[0] * M[2] + n[1] * M[6] + n[2] * M[10]) : 1);
    let lo = 9, wide = 0;
    for (let i = 0; i < N; i++) {
      const k = ease((u - SPREAD * (0.62 * (i / N) + 0.38 * rnd(i))) / MOVE);
      const pb = fb.pts[fb.map[i]];
      fb.live(pb, tb, A);
      let x = A.x, y = A.y, z = A.z, s = A.w * fb.on[i] * facing(pb);
      if (k < 1) {
        const pa = fa.pts[fa.map[i]];
        fa.live(pa, ta, A);
        const arc = Math.sin(Math.PI * k), a = rnd(i + 5) * Math.PI * 2;
        x = mix(A.x, x, k) + 0.16 * arc * Math.cos(a);
        y = mix(A.y, y, k) + 0.16 * arc * Math.sin(a);
        z = mix(A.z, z, k) + 0.42 * arc * (rnd(i + 9) - 0.35);
        s = mix(A.w * fa.on[i] * facing(pa), s, k);
      }
      // the pointer parts the balls like a hand through beads
      if (mouse.in > 0.01) {
        const dx = M[0] * x + M[4] * y + M[8] * z - tip.x, dy = M[1] * x + M[5] * y + M[9] * z - tip.y;
        const g = (0.17 * Math.exp(-(dx * dx + dy * dy) / 0.075) * mouse.in) / (Math.hypot(dx, dy) + 0.02);
        x += (M[0] * dx + M[1] * dy) * g;
        y += (M[4] * dx + M[5] * dy) * g;
        z += (M[8] * dx + M[9] * dy) * g;
      }
      balls.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(x, y, z));
      if (s > 0.3) {
        lo = Math.min(lo, y);
        wide = Math.max(wide, Math.abs(M[0] * x + M[8] * z));
      }
    }
    balls.instanceMatrix.needsUpdate = true;

    const k = ease((u - 0.25) / (MOVE + 0.1));
    fa.dot(ta, va);
    fb.dot(tb, vb);
    dot.position.lerpVectors(va, vb, k);
    dot.position.z += 0.7 * Math.sin(Math.PI * k);
    poolW += (wide - poolW) * follow(4);
    pool.position.y += (lo - 0.1 - pool.position.y) * follow(4);
    pool.scale.set(poolW * 2.7, 1.5, 1);
  };

  const render = (dt: number) => {
    step(dt);
    renderer.render(scene, camera);
  };

  return {
    render,
    show,
    next: () => show(cur + 1),
    size(w: number, h: number) {
      const unit = Math.min(w / (1 + 2 * bleed) / BOX.w, h / (1 + 2 * bleed) / BOX.h);
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = h / unit / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.updateProjectionMatrix();
    },
    /** x and y from -0.5 to 0.5 across the canvas. */
    pointer(x: number, y: number, on: boolean) {
      mouse.x = clamp(x, -1.2, 1.2);
      mouse.y = clamp(y, -1.2, 1.2);
      mouse.on = on;
    },
    setDark(d: boolean) {
      mat.color.set(d ? INK.dark : INK.light);
      pool.material.opacity = d ? 0 : 1;
    },
    dispose() {
      balls.geometry.dispose();
      balls.dispose();
      dot.geometry.dispose();
      dot.material.dispose();
      pool.geometry.dispose();
      pool.material.map?.dispose();
      pool.material.dispose();
      mat.dispose();
      room.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
