// One renderer per canvas, used again by the next film on that canvas (see `spare` in card.js). What three.js makes once per
// renderer, such as the programs for shade, then stays one set instead of one more for every film that comes and goes.
import * as THREE from 'three';

const made = new WeakMap();
export function rendererFor(canvas) {
  if (!made.has(canvas)) made.set(canvas, new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}));
  return made.get(canvas);
}
/** The film is gone: keep the renderer, give back the big pictures. Everything in the scene must be disposed of before this. */
export function rest(renderer) {
  renderer.setRenderTarget(null);
  renderer.renderLists.dispose();
  renderer.setPixelRatio(1);
  renderer.setSize(1, 1, false);
}
