// The frosted-glass people in the openings of the goal pages: one shape and one
// surface each, posed, coloured and lit by the scene that uses them. She wears
// her hair in a bun.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { Lifter, loadShape } from "../lifter.js";
import { places } from "./shapes.js";

/* ─── frosted glass ───────────────────────────────────────────────────── */
const GLASS_V = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vE; varying vec3 vP; varying vec2 vT;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal); vE = -mvPosition.xyz; vP = transformed; vT = uv;
}`;
const GLASS_F = `
varying vec3 vN; varying vec3 vE; varying vec3 vP; varying vec2 vT;
uniform vec3 uDeep; uniform vec3 uRim; uniform float uBase; uniform float uGain; uniform float uHair; uniform float uShine;
uniform sampler2D uMap; uniform vec4 uSpot[2]; uniform vec3 uGlow[2]; uniform vec4 uWindow; uniform float uOpen;
void main(){
  if (uHair > 0.5 && texture2D(uMap, vT).a < 0.4) discard;
  vec3 n = normalize(vN); vec3 e = normalize(vE);
  if (dot(n, e) < 0.0) n = -n;
  float f = pow(1.0 - clamp(dot(n, e), 0.0, 1.0), 1.9);
  float key = clamp(dot(n, normalize(vec3(-0.45, 0.62, 0.64))), 0.0, 1.0);
  float back = clamp(dot(n, normalize(vec3(0.85, 0.1, -0.25))), 0.0, 1.0);
  float shine = pow(clamp(dot(n, normalize(normalize(vec3(-0.45, 0.62, 0.64)) + e)), 0.0, 1.0), 38.0) * uShine;
  vec3 c = uDeep * (0.32 + 0.75 * key) + uRim * f * 1.15 + vec3(1.0, 0.86, 0.9) * shine * 0.34 + vec3(0.45, 0.55, 1.0) * back * 0.3;
  float a = uBase + f * 0.8 + shine * 0.3 + back * 0.12;
  for (int i = 0; i < 2; i++) {
    float d = distance(vP, uSpot[i].xyz) / uSpot[i].w;
    float g = exp(-d * d * 2.2);
    c += uGlow[i] * g * (0.9 + f); a += g * 0.3 * step(0.01, uGlow[i].r + uGlow[i].g + uGlow[i].b);
  }
  // clearer over the part in question, like holding a lens to the glass
  vec3 w = (vP - uWindow.xyz) * vec3(0.4, 1.0, 1.0);
  float open = uOpen * (1.0 - smoothstep(uWindow.w * 0.55, uWindow.w, length(w)));
  a *= 1.0 - open * 0.74 * (1.0 - f * 0.6);
  gl_FragColor = vec4(c * uGain, clamp(a, 0.0, 1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** `looks`: { part: { deep, rim, base } } for skin, top, bottom, shoes, hair, brows and eyes; `looks.shine` softens the highlights. */
function glass(shape, looks) {
  const spots = { uShine: { value: looks.shine ?? 1 }, uWindow: { value: new THREE.Vector4(0, 1, 0, 0.1) }, uOpen: { value: 0 }, uSpot: { value: [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)] }, uGlow: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] } };
  const mats = shape.head.groups.map((g) => {
    const k = looks[g.mat];
    const m = new THREE.ShaderMaterial({
      vertexShader: GLASS_V,
      fragmentShader: GLASS_F,
      transparent: true,
      depthWrite: false,
      side: g.mat === "hair" ? THREE.DoubleSide : THREE.FrontSide,
      uniforms: { uDeep: { value: new THREE.Color(k.deep) }, uRim: { value: new THREE.Color(k.rim) }, uBase: { value: k.base }, uGain: { value: 1 }, uHair: { value: g.mat === "hair" ? 1 : 0 }, uMap: { value: shape.hair }, ...spots },
    });
    m.visible = g.mat !== "brows";
    return m;
  });
  return { mats, spots };
}

/** Hair wound into a bun, about 1 across. */
export function bunGeometry() {
  const g = new THREE.SphereGeometry(1, 72, 48);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const a = Math.atan2(z, x);
    const twist = a * 3 + y * 5.2;
    const k = 1 + 0.075 * Math.sin(twist) * (1 - y ** 6) + 0.022 * Math.sin(twist * 4 + 1);
    at.setXYZ(i, x * k, y * 0.84 * (1 + 0.03 * Math.sin(a * 2)), z * k);
  }
  g.computeVertexNormals();
  return g;
}

const TIE = -0.04; // the ponytail hangs entirely behind this
const BUN = [-0.054, 1.668, 0]; // on the crown, sunk a little into the tied hair

/** Takes off the figure's ponytail, so her hair is only in the bun. */
export function pinUp(shape) {
  const { geo, head } = shape;
  const part = geo.groups[head.groups.findIndex((g) => g.mat === "hair")];
  const [ix, at] = [geo.index, geo.attributes.position];
  // follow which corners join up, to tell one lock of hair from the next
  const place = places();
  const up = [];
  const front = [];
  const root = (n) => {
    while (up[n] !== n) n = up[n];
    return n;
  };
  const corners = [];
  for (let i = part.start; i < part.start + part.count; i++) {
    const v = ix.getX(i);
    const id = place(at.getX(v), at.getY(v), at.getZ(v));
    if (id === up.length) {
      up.push(id);
      front.push(at.getX(v));
    }
    corners.push([v, id]);
  }
  const join = (a, b) => {
    const [ra, rb] = [root(a), root(b)];
    up[rb] = ra;
    front[ra] = Math.max(front[ra], front[rb]);
  };
  for (let i = 0; i < corners.length; i += 3) {
    join(corners[i][1], corners[i + 1][1]);
    join(corners[i][1], corners[i + 2][1]);
  }
  const kept = corners.filter(([, id]) => front[root(id)] > TIE);
  kept.forEach(([v], i) => ix.setX(part.start + i, v));
  part.count = kept.length;
  ix.needsUpdate = true;
  return shape;
}

function bunFor(shape, looks, spots) {
  const k = looks.hair;
  const mat = new THREE.ShaderMaterial({
    vertexShader: GLASS_V,
    fragmentShader: GLASS_F,
    transparent: true,
    depthWrite: false,
    uniforms: { uDeep: { value: new THREE.Color(k.deep) }, uRim: { value: new THREE.Color(k.rim) }, uBase: { value: Math.min(1, k.base + 0.14) }, uGain: { value: 1 }, uHair: { value: 0 }, uMap: { value: shape.hair }, ...spots },
  });
  const place = new THREE.Matrix4().compose(
    new THREE.Vector3(...BUN),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0.6)),
    new THREE.Vector3(0.05, 0.05, 0.05),
  );
  const shell = bunGeometry();
  const bun = new THREE.Mesh(shell, mat);
  bun.matrixAutoUpdate = false;
  bun.renderOrder = 4;
  const solid = new THREE.MeshBasicMaterial({ colorWrite: false });
  const under = new THREE.Mesh(shell, solid);
  under.renderOrder = 3;
  bun.add(under);
  return { bun, place, spare: [shell, mat, solid] };
}

/** `drive(spots, dt, t)` runs every frame and moves the glows and the clear part of the glass. `coats`: materials for more skins over the first, which move with it. */
export function GlassFigure({ shape, looks, pose, hands = "stand", drive, coats }) {
  const made = useMemo(() => {
    const { mats, spots } = glass(shape, looks);
    const lifter = new Lifter(shape, mats);
    const { mesh } = lifter;
    mesh.bindMode = THREE.DetachedBindMode; // so she turns with the group she's in
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.renderOrder = 4;
    // drawn first into depth only, so the glass shows one skin and not every fold behind it
    const depth = new THREE.MeshBasicMaterial({ colorWrite: false });
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    const under = new THREE.SkinnedMesh(shape.geo, shape.head.groups.map((g) => (g.mat === "hair" || g.mat === "brows" ? hidden : depth)));
    under.bindMode = THREE.DetachedBindMode;
    under.bind(mesh.skeleton, new THREE.Matrix4());
    under.frustumCulled = false;
    under.renderOrder = 3;
    const { bun, place, spare } = shape.who === "man" ? { spare: [] } : bunFor(shape, looks, spots);
    const over = (coats ?? []).map((mat, i) => {
      const skin = new THREE.SkinnedMesh(shape.geo, shape.head.groups.map((g) => (/hair|brows|eyes/.test(g.mat) ? hidden : mat)));
      skin.bindMode = THREE.DetachedBindMode;
      skin.bind(mesh.skeleton, new THREE.Matrix4());
      skin.frustumCulled = false;
      skin.renderOrder = 5 + i;
      return skin;
    });
    return { lifter, spots, under, over, bun, place, spare: [depth, hidden, ...spare] };
  }, [shape, looks, coats]);
  useEffect(
    () => () => {
      made.lifter.dispose();
      made.spare.forEach((m) => m.dispose());
    },
    [made],
  );
  useFrame((st, raw) => {
    const t = st.clock.elapsedTime;
    made.lifter.pose({ id: hands }, pose, Math.sin(t * 1.5) * 0.007);
    if (made.bun) {
      made.bun.matrix.copy(made.lifter.M.head).multiply(made.place);
      made.bun.matrixWorldNeedsUpdate = true;
    }
    drive(made.spots, Math.min(raw, 1 / 30), t);
  });
  return (
    <>
      <primitive object={made.under} />
      <primitive object={made.lifter.mesh} />
      {made.over.map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}
      {made.bun && <primitive object={made.bun} />}
    </>
  );
}

/** Loads a person's shape, or tells the page to keep its still picture. */
export function useFigure(who, onFallback) {
  const [shape, setShape] = useState(null);
  useEffect(() => {
    let alive = true;
    loadShape(who)
      .then((s) => alive && setShape(who === "woman" ? pinUp(s) : s))
      .catch(() => alive && onFallback?.());
    return () => {
      alive = false;
    };
  }, [who, onFallback]);
  return shape;
}
export const useWoman = (onFallback) => useFigure("woman", onFallback);
