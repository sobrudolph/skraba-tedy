// Kreslený vzhľad: ploché farby + hrubá čierna linka okolo všetkého
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const grad = new T.DataTexture(new Uint8Array([80, 80, 80, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = T.NearestFilter; grad.needsUpdate = true;

export const toonMat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
export const flatMat = new T.MeshBasicMaterial({ vertexColors: true });
export const lineMat = new T.ShaderMaterial({
  side: T.BackSide, fog: true,
  uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { w: { value: 0.042 } }]),
  vertexShader: `uniform float w;
  #include <fog_pars_vertex>
  void main(){ mat4 mv = modelViewMatrix;
    #ifdef USE_INSTANCING
      mv = mv*instanceMatrix;
    #endif
    vec4 mvPosition = mv*vec4(position,1.); vec3 nn = mat3(mv)*normal;
    mvPosition.xyz += nn/max(length(nn),1e-5)*min(1.,length(nn)*99.)*w*clamp(-mvPosition.z*.1,.35,2.6);
    gl_Position = projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`,
  fragmentShader: `#include <common>
  #include <fog_pars_fragment>
  void main(){ gl_FragColor = vec4(.012,.012,.015,1.);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`
});

// jeden diel: geometria, farba, poloha, rotácia, mierka
export function part(geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], line = true) {
  if (typeof s === 'number') s = [s, s, s];
  return { geo, color, line, m: new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)) };
}
const outlineCache = new Map();
function smooth(geo) {
  if (!outlineCache.has(geo)) {
    let g = geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g = mergeVertices(g, 1e-3); g.computeVertexNormals(); outlineCache.set(geo, g);
  }
  return outlineCache.get(geo);
}
// spojí diely do jednej geometrie s farbami + jednej pre linku
export function bakeGeo(parts) {
  const a = [], b = [], c = new T.Color();
  for (const q of parts) {
    let g = q.geo.clone(); g.deleteAttribute('uv');
    if (!g.index) g = mergeVertices(g);
    g.applyMatrix4(q.m); c.set(q.color);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new T.BufferAttribute(col, 3)); a.push(g);
    if (q.line) b.push(smooth(q.geo).clone().applyMatrix4(q.m));
  }
  return { fill: mergeGeometries(a), line: b.length ? mergeGeometries(b) : null };
}
export function meshOf(baked) {
  const o = new T.Group(); o.add(new T.Mesh(baked.fill, toonMat));
  if (baked.line) o.add(new T.Mesh(baked.line, lineMat));
  return o;
}
// rovnaké postavy zdieľajú geometriu, aby hra pri nových chodcoch nesekala
const pamat = new Map(); let zapis = null;
export function zdielaj(key, fn) {
  const old = zapis; zapis = { list: pamat.get(key) || [], i: 0 }; const r = fn(); pamat.set(key, zapis.list); zapis = old; return r;
}
export const bake = parts => { if (!zapis) return meshOf(bakeGeo(parts)); const k = zapis.i++; return meshOf(zapis.list[k] ??= bakeGeo(parts)); };
export function pivot(parent, p, parts) {
  const g = new T.Group(); g.position.set(...p); if (parts) g.add(bake(parts)); parent.add(g); return g;
}
export const G = {
  ball: new T.SphereGeometry(1, 18, 13), lowball: new T.SphereGeometry(1, 10, 7), ico: new T.IcosahedronGeometry(1, 1),
  box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 14), cone: new T.ConeGeometry(1, 1, 14),
  spike: new T.ConeGeometry(1, 1, 4), cap: new T.CapsuleGeometry(1, 2, 5, 12), torus: new T.TorusGeometry(1, .22, 8, 20),
  taper: new T.CylinderGeometry(.55, 1, 1, 14), stick: new T.CylinderGeometry(1, 1, 1, 5)
};
