// The light of a product film. Three things that three.js does not do by itself:
// 1. shade that is crisp where things touch and soft further away, like under a real softbox;
// 2. darkness between things that stand close, from a second light straight above that only measures how much sky a
//    place sees;
// 3. a photo studio to reflect: one big softbox overhead and strips at the sides, so steel and glass get long calm lights.
import * as THREE from 'three';

/** For a glass of your own: softbox(R) is how bright the studio is in the direction R (a reflection), 0 to 1. */
export const SOFTBOX = `float softbox(vec3 R){ vec2 a = (R.xz / max(R.y, .001) - vec2(-.23, .16)) / vec2(.7, .47), b = (R.yz / max(-R.x, .001) - vec2(.13, .27)) / vec2(.48, .14), c = (R.yz / max(R.x, .001) - vec2(.09, .05)) / vec2(.42, .08);
  vec2 e = vec2(.86, 1.1); a = smoothstep(e.yy, e.xx, abs(a)); b = smoothstep(e.yy, e.xx, abs(b)); c = smoothstep(e.yy, e.xx, abs(c)); return clamp(step(0., R.y) * a.x * a.y + step(R.x, 0.) * b.x * b.y * .85 + step(0., R.x) * c.x * c.y * .5, 0., 1.); }`;

const chunk = THREE.ShaderChunk, SOFT = `
  #ifndef SHADOW_TAPS
    #define SHADOW_TAPS 12
  #endif
  // skySeen: how much of the sky the last light found here. The sky lamp is always the last one.
  float skySeen = 1.0;
  float grain( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
  vec2 disk( int i, int n, float phi ) { float a = float( i ) * 2.399963 + phi; return vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / float( n ) ); }
  // shadowRadius is the size of the lamp: the tangent of half the angle it fills. The shadow camera is twice as deep as it is wide.
  float getShadow( sampler2D map, vec2 size, float intensity, float bias, float lamp, vec4 p ) {
    p.xyz /= p.w;
    p.z += bias;
    skySeen = 1.0;
    if ( p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0 ) return 1.0;
    float phi = grain( gl_FragCoord.xy ) * 6.2831853, widest = min( 0.045, lamp * 0.09 ), near = 0.0, hits = 0.0;
    for ( int i = 0; i < 12; i ++ ) {
      vec2 o = disk( i, 12, phi ) * widest;
      float d = texture2D( map, p.xy + o ).r;
      if ( d < p.z - length( o ) * 0.62 ) { near += d; hits += 1.0; }
    }
    if ( hits < 0.5 ) return 1.0;
    float wide = ( p.z - near / hits ) * 2.0 * lamp, r = clamp( wide, widest * 0.3, widest ), lit = 0.0;
    for ( int i = 0; i < SHADOW_TAPS; i ++ ) {
      vec2 o = disk( i, SHADOW_TAPS, phi ) * r;
      lit += step( p.z - length( o ) * 0.62, texture2D( map, p.xy + o ).r );
    }
    skySeen = 1.0 - ( 1.0 - lit / float( SHADOW_TAPS ) ) / max( 1.0, wide / widest ); // from high above, shade thins out
    return mix( 1.0, skySeen, intensity );
  }
`;
{ // only the plain version, the last getShadow in the file, changes; the hero of the site uses another one
  const code = chunk.shadowmap_pars_fragment, start = code.lastIndexOf('float getShadow(');
  if (!code.includes('SHADOW_TAPS')) {
    let end = code.indexOf('{', start), open = 0;
    do { open += code[end] === '{' ? 1 : code[end] === '}' ? -1 : 0; end++; } while (open && end < code.length);
    if (start < 0 || open) console.warn('shared-cards/light.js: three.js changed its shadow code; the shade is hard until this patch is updated');
    else chunk.shadowmap_pars_fragment = code.slice(0, start) + SOFT + code.slice(end);
  }
}

/** A sun like a big softbox and a sky that darkens what stands close. aim(x, y, z, r): shade within r of a point. */
export function createLamps(scene, coarse) {
  const lamp = (size, map, strength) => { const l = new THREE.DirectionalLight('#fff8ee', 1); l.castShadow = true; l.shadow.mapSize.setScalar(map); l.shadow.radius = size; l.shadow.intensity = strength; l.shadow.normalBias = 0.028; l.shadow.bias = -0.0006; scene.add(l, l.target); return l; };
  const sun = lamp(0.2, coarse ? 1024 : 2048, 0.92), sky = lamp(1.1, coarse ? 512 : 1024, 0.9); // the sky last: see skySeen
  const put = (l, x, y, z, dx, dy, dz, r) => {
    const n = (2 * r) / Math.hypot(dx, dy, dz), c = l.shadow.camera;
    l.target.position.set(x, y, z); l.position.set(x + dx * n, y + dy * n, z + dz * n); l.target.updateMatrixWorld();
    c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.01; c.far = 4 * r; c.updateProjectionMatrix();
  };
  return {sun, sky, aim(x, y, z, r) { put(sun, x, y, z, -5.2, 9, 3.4, r); put(sky, x, y, z, 0.02, 1, 0.05, r); }};
}

/** What the materials reflect. */
export function photoStudio(renderer) {
  const room = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const wall = (color, light, x, y, z, w, h, d, side = THREE.FrontSide) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(light), side})); m.position.set(x, y, z); m.scale.set(w, h, d); room.add(m); };
  wall('#dcdad4', 0.62, 0, 0, 0, 20, 14, 20, THREE.BackSide);
  wall('#c9c5bc', 0.5, 0, -6.8, 0, 19.8, 0.2, 19.8);
  wall('#fffaf2', 7.5, -1.5, 6.4, 1, 9, 0.2, 6); // overhead
  wall('#fff6ea', 6, -9.4, 1.2, 2.5, 0.2, 9, 2.6); // a strip on the left
  wall('#f3f7ff', 3.4, 9.4, 0.8, 0.5, 0.2, 8, 1.5); // a thinner one on the right
  wall('#fffaf2', 1.8, 0, 2.2, 9.6, 12, 3.4, 0.2); // a soft fill from behind the camera
  wall('#171614', 1, -5.4, 0, 9.5, 1.6, 12, 0.3); wall('#171614', 1, 6.4, 0, 9.5, 1.6, 12, 0.3); // black flags draw an edge on steel
  const pm = new THREE.PMREMGenerator(renderer), target = pm.fromScene(room, 0.025), map = target.texture;
  map.addEventListener('dispose', () => target.dispose()); // the map is all that anybody holds
  pm.dispose();
  room.traverse((o) => o.material?.dispose());
  box.dispose();
  return map;
}
