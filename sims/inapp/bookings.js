// The bookings: next to each car a strip of seven days. A raised tile is a booked day. Before anything happens, a frame
// looks at the days: that is the check. A new day arrives as an orange tile and stays as a white one. When a customer
// changes car, the tiles of the booking hop over to the other car, one by one.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, easeInOut, mix, smooth} from '../shared-cards/util.js';
import {T} from './model.js';
import {CARS, DAY, HERO, PLATE, SWAPS, TURN, dayAt, place} from './town.js';

export const HOP = {wait: 0.2, step: 0.09, fly: 0.5}; // the tiles of a booking that changes car
export function createBookings(studio) {
  const strips = CARS.filter((c) => c.job !== 'zone'), other = new Map(SWAPS.map(([a, b]) => [a, b])), came = new Map(SWAPS.map(([a, b]) => [b, a]));
  const tiles = strips.flatMap((c) => Array.from({length: c.days + (c.job === 'extend' ? 1 : 0)}, (_, n) => ({c, n, fresh: n === c.days, to: other.has(c.i) ? CARS[other.get(c.i)] : null}))), mat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3}));
  const tile = studio.many(new RoundedBoxGeometry(DAY.size, DAY.high, DAY.size, 2, 0.009), mat, tiles.length);
  const bar = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 0.012, d); g.translate(x, 0, z); return g; }, a = DAY.size / 2 + 0.012, b = 0.009, looks = strips.filter((c) => c.job === 'extend' || c.job === 'free' || c.job === 'to'), frame = studio.many(mergeGeometries([bar(2 * a + b, b, 0, a), bar(2 * a + b, b, 0, -a), bar(b, 2 * a + b, a, 0), bar(b, 2 * a + b, -a, 0)]), studio.mats.hot, looks.length);

  // two letters per day, drawn once
  const sheet = document.createElement('canvas'), x = sheet.getContext('2d'), names = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  sheet.width = 128 * 7; sheet.height = 128; x.fillStyle = '#fff'; x.font = '680 62px "Mona Sans", sans-serif'; x.textAlign = 'center'; names.forEach((s, i) => x.fillText(s, i * 128 + 64, 86));
  const geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(DAY.size, DAY.size), n = strips.length * 7, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), day = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  plane.rotateX(-Math.PI / 2); geo.index = plane.index; geo.setAttribute('position', plane.attributes.position); geo.setAttribute('uv', plane.attributes.uv); geo.setAttribute('iP', at); geo.setAttribute('iD', day); geo.instanceCount = n;
  const tex = new THREE.CanvasTexture(sheet); tex.anisotropy = 8;
  const ink = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: {map: {value: tex}, clearAir: studio.clear, fogR: {value: new THREE.Vector2()}},
    vertexShader: 'attribute vec4 iP; attribute vec3 iD; varying vec2 vUv; varying float vInk, vA; uniform vec4 clearAir; uniform vec2 fogR; void main(){ vUv = vec2((uv.x + iD.x) / 7., uv.y); vInk = iD.y; float c = cos(iP.w), s = sin(iP.w); vec3 p = vec3(position.x * c + position.z * s, 0., -position.x * s + position.z * c) + iP.xyz; vec4 m = viewMatrix * vec4(p, 1.); vA = iD.z * (1. - clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(p.xz, clearAir.xy))) * (1. - smoothstep(fogR.x, fogR.y, -m.z)); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vInk, vA; void main(){ gl_FragColor = vec4(vec3(vInk), texture2D(map, vUv).a * vA); }'});
  const letters = new THREE.Mesh(geo, ink); letters.frustumCulled = false; letters.renderOrder = 2; studio.scene.add(letters);
  studio.onLook((look) => mat.color.set(look.dark ? '#a9a79f' : '#e9e8e2'));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), P = PLATE.h, LIE = DAY.high / 2;
  /** How far day n of a booking is on its way to the other car, 0 to 1. */
  const gone = (t, land, k) => clamp((t - land - HOP.wait - HOP.step * k) / HOP.fly) * (1 - smooth(T.open, T.open + 0.8, t));
  return {
    letters, ink,
    /** land: when the answer lands at each car; leave: when the orange piece goes to the number. */
    pose(t, land, leave) {
      const back = smooth(T.open, T.open + 0.8, t);
      tiles.forEach((k, i) => {
        let [x1, z1] = place(...dayAt(k.c, k.n)), y = P + LIE, size = 1;
        if (k.fresh) { const here = t >= land[k.c.i] ? 1 - back : 0; y -= (1 - here) * 0.05 + 0.004; size = here > 0 ? 0.97 : 0; }
        if (k.to) { const g = gone(t, land[k.to.i], k.n), [x2, z2] = place(...dayAt(k.to, k.n)), e = easeInOut(g); x1 = mix(x1, x2, e); z1 = mix(z1, z2, e); y += 0.44 * 4 * g * (1 - g); }
        tile.setMatrixAt(i, m.compose(v.set(x1, y, z1), q.setFromAxisAngle(Y, TURN + k.c.turn), s.set(size, size > 0 ? 1 : 0, size)));
      });
      looks.forEach((c, i) => {
        const l = land[c.i], hero = c.i === HERO, days = c.job === 'to' ? CARS[came.get(c.i)].days : c.days, to = c.job === 'extend' ? c.days : c.job === 'free' ? 5 : days - 1, from = hero ? T.check : l - 0.95, reach = hero ? T.check + 0.95 : l - 0.4;
        // the frame starts at the first day, walks past the booked ones and stops at the one that must be free
        const go = easeInOut((t - from - 0.12) / (reach - from - 0.12)), d = mix(c.job === 'free' ? 3 : 0, to, go), [x1, z1] = place(...dayAt(c, d)), on = clamp((t - from) / 0.14) * (1 - clamp((t - l) / 0.12)), beat = hero && t > reach ? 0.05 * Math.sin((t - reach) * 9) * Math.exp(-1.6 * (t - reach)) : 0;
        frame.setMatrixAt(i, m.compose(v.set(x1, P + mix(c.job === 'extend' ? DAY.high + 0.012 : 0.012, 0.012, smooth(to - 0.8, to - 0.2, d)), z1), q.setFromAxisAngle(Y, TURN + c.turn), s.setScalar(on ? mix(1.5, 1, on) + beat : 0)));
      });
      strips.forEach((c, i) => {
        for (let d = 0; d < 7; d++) {
          const j = i * 7 + d, [x2, z2] = place(...dayAt(c, d)), to = c.job === 'extend' ? c.days : c.job === 'free' ? 5 : -1, ORANGE = DAY.high + 0.0335, WHITE = DAY.high + 0.0008;
          let up = d < c.days ? 1 : 0, high = WHITE;
          if (d === to && t >= land[c.i]) { const orange = t < leave[c.i]; up = c.job === 'free' && !orange ? 0 : 1 - back; high = orange ? ORANGE : WHITE - 0.0033; }
          if (other.has(c.i) && d < c.days) up = gone(t, land[other.get(c.i)], d) > 0.02 ? 0 : 1;
          if (came.has(c.i) && d < CARS[came.get(c.i)].days) up = gone(t, land[c.i], d) > 0.98 ? 1 : 0;
          at.setXYZW(j, x2, P + mix(0.0046, high, up), z2, TURN + c.turn + Math.PI / 2);
          day.setXYZ(j, d, up > 0.5 ? 0.07 : 0.62, up > 0.5 ? 0.8 : 0.5);
        }
      });
      tile.instanceMatrix.needsUpdate = frame.instanceMatrix.needsUpdate = at.needsUpdate = day.needsUpdate = true;
    },
    mist(near, far) { ink.uniforms.fogR.value.set(near, far); },
    dispose() { tex.dispose(); },
  };
}
