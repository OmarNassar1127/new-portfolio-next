// The bookings: next to each car a strip of seven days. A raised tile is a booked day. Before a day is added, a frame
// looks at the days: that is the check. The new day arrives as an orange tile, and stays as a white one. A car that is only looked up keeps no tile.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, easeInOut, mix, smooth} from '../shared-cards/util.js';
import {T} from './model.js';
import {CARS, DAY, HERO, PLATE, TURN, dayAt, place} from './town.js';

export function createBookings(studio) {
  const tiles = CARS.flatMap((c) => Array.from({length: c.days + 1}, (_, n) => ({c, n: n < c.days ? n : c.days || 5, fresh: n === c.days}))), mat = studio.misty(new THREE.MeshPhysicalMaterial({roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3}));
  const tile = studio.many(new RoundedBoxGeometry(DAY.size, DAY.high, DAY.size, 2, 0.009), mat, tiles.length);
  const bar = (w, d, x, z) => { const g = new THREE.BoxGeometry(w, 0.012, d); g.translate(x, 0, z); return g; }, a = DAY.size / 2 + 0.012, b = 0.009, frame = studio.many(mergeGeometries([bar(2 * a + b, b, 0, a), bar(2 * a + b, b, 0, -a), bar(b, 2 * a + b, a, 0), bar(b, 2 * a + b, -a, 0)]), studio.mats.hot, CARS.length);

  // two letters per day, drawn once
  const sheet = document.createElement('canvas'), x = sheet.getContext('2d'), names = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
  sheet.width = 128 * 7; sheet.height = 128; x.fillStyle = '#fff'; x.font = '680 62px "Mona Sans", sans-serif'; x.textAlign = 'center'; names.forEach((s, i) => x.fillText(s, i * 128 + 64, 86));
  const geo = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(DAY.size, DAY.size), n = CARS.length * 7, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), day = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  plane.rotateX(-Math.PI / 2); geo.index = plane.index; geo.setAttribute('position', plane.attributes.position); geo.setAttribute('uv', plane.attributes.uv); geo.setAttribute('iP', at); geo.setAttribute('iD', day); geo.instanceCount = n;
  const tex = new THREE.CanvasTexture(sheet); tex.anisotropy = 8;
  const ink = new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: {map: {value: tex}, clearAir: studio.clear, fogR: {value: new THREE.Vector2()}},
    vertexShader: 'attribute vec4 iP; attribute vec3 iD; varying vec2 vUv; varying float vInk, vA; uniform vec4 clearAir; uniform vec2 fogR; void main(){ vUv = vec2((uv.x + iD.x) / 7., uv.y); vInk = iD.y; float c = cos(iP.w), s = sin(iP.w); vec3 p = vec3(position.x * c + position.z * s, 0., -position.x * s + position.z * c) + iP.xyz; vec4 m = viewMatrix * vec4(p, 1.); vA = iD.z * (1. - clearAir.z * smoothstep(clearAir.w, clearAir.w + 1.9, distance(p.xz, clearAir.xy))) * (1. - smoothstep(fogR.x, fogR.y, -m.z)); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying float vInk, vA; void main(){ gl_FragColor = vec4(vec3(vInk), texture2D(map, vUv).a * vA); }'});
  const letters = new THREE.Mesh(geo, ink); letters.frustumCulled = false; letters.renderOrder = 2; studio.scene.add(letters);
  studio.onLook((look) => mat.color.set(look.dark ? '#a9a79f' : '#e9e8e2'));

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(), P = PLATE.h;
  return {
    letters, ink,
    /** land: when the new day of each car lands, by car. fresh: how orange the message still lies there (its own shape does that). */
    pose(t, land) {
      const back = smooth(T.open, T.open + 0.8, t);
      tiles.forEach((k, i) => {
        const [a1, b1] = place(...dayAt(k.c, k.n)), here = k.fresh ? (k.c.days && t >= land[k.c.i] ? 1 - back : 0) : 1; // looking up a free car books nothing
        tile.setMatrixAt(i, m.compose(v.set(a1, P + DAY.high / 2 - (1 - here) * 0.05 - (k.fresh ? 0.004 : 0), b1), q.setFromAxisAngle(Y, TURN + k.c.turn), s.set(k.fresh ? 0.97 : 1, 1, k.fresh ? 0.97 : 1).multiplyScalar(here > 0 ? 1 : 0)));
      });
      CARS.forEach((c, i) => {
        const l = land[i], to = c.days || 5, hero = i === HERO, from = hero ? T.check : l - 0.95, reach = hero ? T.check + 0.95 : l - 0.4;
        // the frame starts at the first day, walks past the booked ones and stops at the one that must be free
        const go = easeInOut((t - from - 0.12) / (reach - from - 0.12)), d = mix(c.days ? 0 : 3, to, go), [a1, b1] = place(...dayAt(c, d)), on = clamp((t - from) / 0.14) * (1 - clamp((t - l) / 0.12)), beat = hero && t > reach ? 0.05 * Math.sin((t - reach) * 9) * Math.exp(-1.6 * (t - reach)) : 0;
        frame.setMatrixAt(i, m.compose(v.set(a1, P + mix(DAY.high + 0.012, 0.012, smooth(to - 0.8, to - 0.2, d)), b1), q.setFromAxisAngle(Y, TURN + c.turn), s.setScalar(on ? mix(1.5, 1, on) + beat : 0)));
        for (let n = 0; n < 7; n++) {
          const j = i * 7 + n, booked = n < c.days, fresh = n === to && t >= l, [a2, b2] = place(...dayAt(c, n)), lift = fresh ? 1 - back : 0;
          at.setXYZW(j, a2, P + (booked ? DAY.high + 0.0008 : mix(0.0046, DAY.high + 0.0335, lift)), b2, TURN + c.turn);
          day.setXYZ(j, n, booked || fresh ? 0.07 : 0.62, booked || fresh ? 0.8 : 0.5);
        }
      });
      tile.instanceMatrix.needsUpdate = frame.instanceMatrix.needsUpdate = at.needsUpdate = day.needsUpdate = true;
    },
    /** Once the orange tile has left for the number, the letters lie on the white one. */
    mist(near, far) { ink.uniforms.fogR.value.set(near, far); },
    /** t, and when each orange tile leaves. */
    settle(t, leave) { CARS.forEach((c, i) => { if (t < leave[i]) return; const n = c.days || 5, j = i * 7 + n, back = c.days ? smooth(T.open, T.open + 0.8, t) : 1; at.setY(j, PLATE.h + mix(DAY.high - 0.0025, 0.0046, back)); if (!c.days) day.setXYZ(j, n, 0.62, 0.5); }); },
    dispose() { tex.dispose(); },
  };
}
