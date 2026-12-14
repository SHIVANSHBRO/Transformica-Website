import * as THREE from "three";

let ringMaterialId = 0;

/**
 * A glossy ring material that only draws the first `progress` (0–1) of a
 * torus, clockwise from 12 o'clock — the app's progress-ring behaviour.
 * The torus must lie in its local XY plane (THREE.TorusGeometry does).
 *
 * A soft glint runs along the filled arc every few seconds (uTime, offset by
 * `phase`), and uBoost (0–1) brightens the ring while it's hovered.
 */
export function makeRingMaterial(hex, phase = 0) {
  const color = new THREE.Color(hex);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    emissive: color.clone().multiplyScalar(0.22),
  });
  const uProgress = { value: 0 };
  const uTime = { value: 0 };
  const uBoost = { value: 0 };
  const uPhase = { value: phase };
  mat.userData.uProgress = uProgress;
  mat.userData.uTime = uTime;
  mat.userData.uBoost = uBoost;
  const key = `tx-ring-${ringMaterialId++}`;
  mat.customProgramCacheKey = () => key; // own program, so each ring keeps its own uniform
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uProgress = uProgress;
    shader.uniforms.uTime = uTime;
    shader.uniforms.uBoost = uBoost;
    shader.uniforms.uPhase = uPhase;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRingXY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRingXY = position.xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vRingXY;\nuniform float uProgress;\nuniform float uTime;\nuniform float uBoost;\nuniform float uPhase;")
      .replace(
        "void main() {",
        "void main() {\n  float ringT = mod(1.5707963 - atan(vRingXY.y, vRingXY.x), 6.2831853) / 6.2831853;\n  if (ringT > uProgress) discard;",
      )
      .replace(
        "#include <tonemapping_fragment>",
        `
        float cyc = fract(uTime / 6.5 + uPhase);
        float gpos = (cyc * 1.5 - 0.25) * uProgress;
        float glint = exp(-pow((ringT - gpos) / 0.035, 2.0)) * smoothstep(0.0, 0.08, cyc) * (1.0 - smoothstep(0.85, 1.0, cyc));
        gl_FragColor.rgb *= 1.0 + uBoost * 0.2;
        gl_FragColor.rgb += vec3(glint * (0.45 + uBoost * 0.35));
        #include <tonemapping_fragment>`,
      );
  };
  return mat;
}

/** Plain glossy material for the rounded ends of a progress ring. */
export function makeCapMaterial(hex) {
  const color = new THREE.Color(hex);
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    emissive: color.clone().multiplyScalar(0.22),
  });
}

/** Soft round blob texture (used for the rings' shadows on the screen). */
export function makeGlowTexture() {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** A centred rounded rectangle, for the phone body and screen. */
export function roundedRectShape(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Flat rounded-rect geometry whose UVs span 0–1 across its width and height. */
export function roundedPlaneGeometry(w, h, r, segments = 12) {
  const geo = new THREE.ShapeGeometry(roundedRectShape(w, h, r), segments);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}
