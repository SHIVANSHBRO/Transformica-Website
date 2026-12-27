// The core as a soft can that breathes: a lid (the diaphragm), walls (the deep
// belly), a floor (the pelvic floor), the front muscles with the gap between
// them, and the spine behind. Used big on /post-pregnancy, and small inside
// the mother in its opening.
//   breath(): 0 breathed out … 1 full     gap(): 0 closed … 1 widest
//   part: "lid" | "walls" | "floor" | "gap", lit when chosen     bones: ribs and hips too
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ease } from "./shell.jsx";

const PI = Math.PI;
const bump = (x, w) => Math.exp(-((x / w) ** 2));
/** A point on the wall: `y` from -1 to 1, `a` round from the front, `k` how full the breath is. */
function wall(out, y, a, k, push = 0) {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const wide = 0.73 + (y > 0 ? 0.2 : 0.23) * y * y + k * 0.035 * (1 + y);
  const deep = c > 0 ? 0.55 + 0.03 * y * y + k * 0.17 * bump(y + 0.12, 0.62) * c : 0.47;
  return out.set(s * (wide + push), y, c * (deep + push));
}

/** A sheet of points that is worked out again whenever the breath moves it. */
class Sheet {
  constructor(nu, nv, at, color) {
    this.nu = nu;
    this.nv = nv;
    this.at = at;
    const n = (nu + 1) * (nv + 1);
    const geo = (this.geo = new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const col = new Float32Array(n * 3);
    const c = new THREE.Color();
    const index = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        color(c, i / nu, j / nv);
        c.toArray(col, (j * (nu + 1) + i) * 3);
        if (i < nu && j < nv) {
          const a = j * (nu + 1) + i;
          index.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
        }
      }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setIndex(index);
    this.p = new THREE.Vector3();
  }
  move(k, g) {
    const pos = this.geo.attributes.position;
    for (let j = 0; j <= this.nv; j++) for (let i = 0; i <= this.nu; i++) {
      this.at(this.p, i / this.nu, j / this.nv, k, g);
      pos.setXYZ(j * (this.nu + 1) + i, this.p.x, this.p.y, this.p.z);
    }
    pos.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}

const RED = new THREE.Color("#C8433C");
const DARK = new THREE.Color("#93262B");
const PALE = new THREE.Color("#FFE3D2");
const stripes = (c, x, a, b, n) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(x * n));
const ROWS = [[0.93, 0.5], [0.45, 0.07], [0.02, -0.34], [-0.39, -0.99]];
const half = (g) => 0.045 + g * 0.27;

function sheets() {
  const all = {};
  all.front = [-1, 1].flatMap((s) =>
    ROWS.map(([y1, y0], row) =>
      new Sheet(
        16,
        12,
        (p, u, v, k, g) => {
          const y = y1 + (y0 - y1) * v;
          const low = row === 3 ? v : 0;
          const w = 0.56 - low * 0.26;
          const a = half(g) * (1 - low * 0.55) + w * u;
          const [x, z] = [2 * u - 1, 2 * v - 1];
          const puff = 0.015 + 0.085 * Math.sqrt(Math.max(0, (1 - x ** 4) * (1 - z ** 6)));
          wall(p, y, s * a, k, puff);
        },
        (c, u, v) => {
          stripes(c, u, RED, DARK, 44);
          c.lerp(PALE, 0.75 * Math.max(0, Math.abs(2 * v - 1) - 0.8) * 5 * 0.6);
        },
      ),
    ),
  );
  // the thin sheet in the middle, wider when the gap is
  all.gap = [
    new Sheet(
      14,
      76,
      (p, u, v, k, g) => {
        const y = 0.93 - v * 1.92;
        const low = Math.max(0, (v - 0.69) / 0.31);
        const h = half(g) * (1 - low * 0.55) + 0.03;
        wall(p, y, (2 * u - 1) * h, k, 0.012 + g * 0.05 * k * (1 - (2 * u - 1) ** 2));
      },
      (c, u, v) => c.set("#E9A58C").lerp(new THREE.Color("#FFF3E4"), 0.62 + 0.38 * Math.sin(v * 120 + Math.sin(u * 7) * 1.6)),
    ),
  ];
  all.walls = [
    new Sheet(
      90,
      26,
      (p, u, v, k, g) => {
        wall(p, 0.93 - v * 1.9, u * 2 * PI, k, -0.035);
      },
      (c, u, v) => stripes(c.set("#fff"), v, new THREE.Color("#E8705F"), new THREE.Color("#B63B3F"), 120),
    ),
  ];
  all.lid = [
    new Sheet(
      84,
      22,
      (p, u, v, k) => {
        const a = u * 2 * PI;
        wall(p, 0.92, a, k, -0.03);
        const back = 0.5 - 0.5 * Math.cos(a);
        const lobes = 1 - 0.13 * bump(v * Math.sin(a), 0.22) * v;
        p.set(p.x * v, 0.9 - back * 0.1 * v + 0.62 * (1 - k * 0.66) * (1 - v ** 2.5) * lobes, p.z * v);
      },
      (c, u, v) => {
        stripes(c, u, RED, DARK, 210);
        c.lerp(PALE, 0.9 * (1 - THREE.MathUtils.smoothstep(v + 0.1 * Math.sin(u * 2 * PI * 3), 0.34, 0.52)));
      },
    ),
  ];
  all.floor = [
    new Sheet(
      84,
      18,
      (p, u, v, k) => {
        wall(p, -0.98, u * 2 * PI, 0, -0.05);
        p.set(p.x * v, -0.98 - (0.06 + 0.24 * k) * (1 - v * v), p.z * v);
      },
      (c, u, v) => {
        stripes(c, u, new THREE.Color("#D4577A"), new THREE.Color("#9E2F55"), 170);
        c.lerp(PALE, 0.55 * bump(Math.sin(u * PI) * v, 0.1));
      },
    ),
  ];
  return all;
}

/* ─── bones ────────────────────────────────────────────────────────────── */
function spine() {
  const v = (r, y) => new THREE.Vector2(r, y);
  const body = new THREE.LatheGeometry([v(0, -0.1), v(0.15, -0.1), v(0.17, -0.085), v(0.145, 0), v(0.17, 0.085), v(0.15, 0.1), v(0, 0.1)], 36).scale(1, 1, 0.82);
  const disc = new THREE.LatheGeometry([v(0, -0.035), v(0.15, -0.035), v(0.172, 0), v(0.15, 0.035), v(0, 0.035)], 36).scale(1, 1, 0.82);
  const back = new THREE.CapsuleGeometry(0.035, 0.17, 6, 14).rotateX(PI / 2 - 0.45).scale(0.8, 1.35, 1).translate(0, -0.045, -0.24);
  const sides = new THREE.CapsuleGeometry(0.03, 0.4, 6, 14).rotateZ(PI / 2).translate(0, 0.01, -0.12);
  return { body, disc, back, sides };
}
/** The lower ribs: each runs round from the spine to the margin that climbs to the breastbone. */
function ribs() {
  const p = new THREE.Vector3();
  const margin = (s) => new THREE.CatmullRomCurve3([[0.07, 1.5, 0.6], [0.2, 1.3, 0.62], [0.42, 0.98, 0.52], [0.64, 0.7, 0.33], [0.77, 0.6, 0.08]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
  const list = [-1, 1].flatMap((s) => {
    const m = margin(s);
    const from = [0.86, 1.14, 1.42, 1.7, 1.96];
    const joins = [1, 0.72, 0.46, 0.2, 0];
    return [
      new THREE.TubeGeometry(m, 60, 0.045, 12),
      ...from.map((y0, i) => {
        const end = m.getPointAt(joins[i]);
        if (i === 4) end.set(0.07 * s, 1.78, 0.58);
        const a1 = Math.atan2(Math.abs(end.x), end.z);
        const a0 = Math.PI - 0.14;
        const pts = Array.from({ length: 30 }, (_, j) => {
          const u = j / 29;
          wall(p, 0.94, a0 + (a1 - a0) * u, 0, 0.05 - i * 0.035);
          const v = new THREE.Vector3(p.x * s, y0 + (end.y - y0) * u - (0.2 + i * 0.03) * Math.sin(Math.PI * u) ** 1.2, p.z);
          return v.lerp(end, THREE.MathUtils.smoothstep(u, 0.72, 1));
        });
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.043, 12);
      }),
    ];
  });
  // the breastbone
  const bone = new THREE.CapsuleGeometry(0.085, 0.46, 8, 20).scale(1, 1, 0.42).rotateX(-0.12).translate(0, 1.72, 0.6);
  return [...list, bone];
}
const rim = (a) => -1.19 + 0.12 * Math.sin(a) ** 2;
function hips() {
  const p = new THREE.Vector3();
  const wing = (s) => {
    const [nu, nv] = [40, 16];
    const pos = [];
    const index = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [u, v] = [i / nu, j / nv];
      const a = 2.72 - u * 1.82;
      const crest = Math.sin(PI * Math.min(1, 0.16 + u * 0.8)) ** 0.7;
      wall(p, -1, a, 0, 0.1 + v * v * 0.2 * Math.sin(PI * (0.15 + u * 0.75)));
      pos.push(p.x * s, rim(a) + v * (0.1 + 0.62 * crest), p.z);
      if (i < nu && j < nv) {
        const q = j * (nu + 1) + i;
        index.push(...(s > 0 ? [q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2] : [q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  };
  // the ring that joins them, front and back, and the rolled crest on top
  const loop = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * 2 * PI;
    wall(p, -1, a, 0, 0.09);
    loop.push(new THREE.Vector3(p.x, rim(a), p.z));
  }
  const crest = (s) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        Array.from({ length: 24 }, (_, i) => {
          const u = i / 23;
          wall(p, -1, 2.72 - u * 1.82, 0, 0.1 + 0.2 * Math.sin(PI * (0.15 + u * 0.75)));
          return new THREE.Vector3(p.x * s, rim(2.72 - u * 1.82) + 0.1 + 0.62 * Math.sin(PI * Math.min(1, 0.16 + u * 0.8)) ** 0.7, p.z);
        }),
      ),
      60,
      0.046,
      12,
    );
  return [wing(1), wing(-1), crest(1), crest(-1), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 120, 0.07, 14, true)];
}

const GLOW = { lid: "#4C8DFF", walls: "#FF8A5C", floor: "#FF6FA5", front: "#FF8A5C", gap: "#FFD27A" };

/** `solid`: no see-through parts, for when it sits inside the glass figure. */
export function Core({ breath, gap, part = null, bones = false, solid = false, lit = 1 }) {
  const made = useMemo(() => {
    const all = sheets();
    const mats = Object.fromEntries(
      Object.keys(all).map((k) => [
        k,
        new THREE.MeshPhysicalMaterial({
          vertexColors: true,
          roughness: 0.42,
          clearcoat: 0.55,
          clearcoatRoughness: 0.35,
          side: THREE.DoubleSide,
          emissive: GLOW[k],
          emissiveIntensity: 0,
          ...(!solid && k === "walls" && { transparent: true, opacity: 0.8 }),
          ...(!solid && k === "gap" && { transparent: true, opacity: 0.72, roughness: 0.3 }),
        }),
      ]),
    );
    return { all, mats, sp: spine(), rb: bones ? ribs() : [], hp: bones ? hips() : [], bone: new THREE.MeshPhysicalMaterial({ color: "#F3E4CB", roughness: 0.55, clearcoat: 0.2, side: THREE.DoubleSide }), disc: new THREE.MeshPhysicalMaterial({ color: "#A9C4E8", roughness: 0.35, clearcoat: 0.5 }) };
  }, [bones, solid]);
  useEffect(
    () => () => {
      Object.values(made.all).flat().forEach((s) => s.geo.dispose());
      [...Object.values(made.mats), ...Object.values(made.sp), ...made.rb, ...made.hp, made.bone, made.disc].forEach((x) => x.dispose());
    },
    [made],
  );
  const cage = useRef();
  const was = useRef({ k: -1, g: -1 });
  useFrame((_, raw) => {
    const dt = Math.min(raw, 1 / 30);
    const k = breath();
    const g = gap();
    if (Math.abs(k - was.current.k) > 0.002 || Math.abs(g - was.current.g) > 0.002) {
      was.current = { k, g };
      Object.values(made.all).flat().forEach((s) => s.move(k, g));
      if (cage.current) cage.current.scale.set(1 + k * 0.05, 1, 1 + k * 0.05);
    }
    // the part that's working glows: the lid going down, the floor and walls coming in
    const work = { lid: 0.1 + k * 0.32, floor: 0.08 + (1 - k) * 0.34, walls: 0.05 + (1 - k) * 0.12, front: 0.03 + (1 - k) * 0.05, gap: 0.12 };
    for (const id in made.mats) {
      const on = part ? (part === id || (part === "walls" && id === "front") ? 0.62 : 0.02) : work[id] * lit;
      made.mats[id].emissiveIntensity = ease(made.mats[id].emissiveIntensity, on, dt, 7);
    }
  });
  return (
    <group>
      {Object.entries(made.all).map(([id, list]) => list.map((s, i) => <mesh key={`${id}${i}`} geometry={s.geo} material={made.mats[id]} frustumCulled={false} renderOrder={id === "walls" ? 1 : id === "gap" ? 2 : 0} />))}
      <group position={[0, 0, -0.6]}>
        {Array.from({ length: bones ? 10 : 9 }, (_, i) => {
          const y = -1.02 + i * 0.27;
          return (
            <group key={i} position={[0, y, 0.05 * Math.sin(i * 0.75 - 0.6)]} scale={1.02 - i * 0.018}>
              <mesh geometry={made.sp.body} material={made.bone} />
              <mesh geometry={made.sp.back} material={made.bone} />
              <mesh geometry={made.sp.sides} material={made.bone} />
              <mesh geometry={made.sp.disc} material={made.disc} position={[0, 0.135, 0]} />
            </group>
          );
        })}
      </group>
      {bones && (
        <>
          <group ref={cage}>
            {made.rb.map((geo, i) => (
              <mesh key={i} geometry={geo} material={made.bone} />
            ))}
          </group>
          {made.hp.map((geo, i) => (
            <mesh key={i} geometry={geo} material={made.bone} />
          ))}
        </>
      )}
    </group>
  );
}
