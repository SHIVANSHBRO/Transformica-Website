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

/** Aasha: a breathing orb in the brand blue → green (app gradient `aashaOrb`).
 *  `swirl` (0–1) adds slow drifting colour inside it, for orbs shown large. */
export function makeOrbMaterial(radius, swirl = 0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGlow: { value: 0 },
      uGreen: { value: new THREE.Color("#17C98F") },
      uBlue: { value: new THREE.Color("#2E5CF6") },
      uSky: { value: new THREE.Color("#8FB5FF") },
      uRadius: { value: radius },
      uSwirl: { value: swirl },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vLocal;
      void main() {
        vec3 p = position;
        float wobble = sin(p.y * 9.0 + uTime * 1.7) * 0.006 + sin(p.x * 7.0 - uTime * 1.3) * 0.006;
        p += normal * wobble;
        vLocal = position;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vViewDir = normalize(-mv.xyz);
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGlow;
      uniform float uRadius;
      uniform float uSwirl;
      uniform vec3 uGreen;
      uniform vec3 uBlue;
      uniform vec3 uSky;
      varying vec3 vNormalV;
      varying vec3 vViewDir;
      varying vec3 vLocal;
      void main() {
        vec3 q = vLocal / uRadius;
        float drift = sin(q.x * 3.1 + uTime * 0.55) * cos(q.z * 2.7 - uTime * 0.42) + 0.5 * sin(q.y * 4.3 + q.x * 1.7 - uTime * 0.35);
        float t = clamp(q.y * 0.5 + 0.5 + drift * 0.11 * uSwirl, 0.0, 1.0);
        vec3 col = mix(uGreen, uBlue, smoothstep(0.0, 0.55, t));
        col = mix(col, uSky, smoothstep(0.55, 1.0, t));
        vec3 n = normalize(vNormalV);
        float fres = pow(1.0 - max(dot(n, normalize(vViewDir)), 0.0), 2.4);
        col = mix(col, vec3(0.62, 1.0, 0.86), fres * 0.6);
        vec3 L = normalize(vec3(-0.45, 0.75, 0.55));
        vec3 H = normalize(L + normalize(vViewDir));
        col += pow(max(dot(n, H), 0.0), 70.0) * 0.55;
        col *= 1.0 + uGlow * 0.35;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

/** Aasha's halo: a back-facing shell that fades to nothing at its own edge,
 *  so it can never show a hard boundary. */
export function makeHaloMaterial(hex = "#22D3A0") {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(hex) }, uStrength: { value: 0.55 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float i = pow(clamp(-dot(normalize(vN), normalize(vV)), 0.0, 1.0), 3.0) * uStrength;
        gl_FragColor = vec4(uColor, i);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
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
