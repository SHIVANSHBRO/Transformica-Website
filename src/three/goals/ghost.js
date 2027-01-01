// A material that can turn to glass, so what's behind it shows: used where one
// part of a joint or a muscle is picked out from the rest.
import * as THREE from "three";

/** `fade`: [from, to] along y in the mesh's own measure, where it melts away; `sky`: the same by height in the scene, for everything at once; `far`: the same by how far it is from `mid`; `zones`: `userData.lit` and `userData.clear` (x, y, z, radius in the mesh's own measure) keep the glow and the glass to one part of it. Set `mat.userData.ghost.value` from 0 (solid) to 1 (glass) to 2 (gone). */
export function ghostly(mat, { rim = "#9CC9FF", fade, sky, far, mid, zones } = {}) {
  const u = { uGhost: { value: 0 }, uRimC: { value: new THREE.Color(rim) }, uFadeY: { value: new THREE.Vector2(...(fade ?? [1e6, 2e6])) }, uSky: { value: new THREE.Vector2(...(sky ?? [1e6, 2e6])) }, uFar: { value: new THREE.Vector2(...(far ?? [1e6, 2e6])) }, uMid: { value: mid ?? new THREE.Vector3() } };
  mat.transparent = true;
  if (zones) Object.assign(u, { uLit: { value: new THREE.Vector4(0, 0, 0, 9) }, uClear: { value: new THREE.Vector4(0, 0, 0, 9) } });
  if (zones) Object.assign(mat.userData, { lit: u.uLit.value, clear: u.uClear.value });
  mat.userData.ghost = u.uGhost;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAlong; uniform vec3 uMid;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec3 inScene = (modelMatrix * vec4(position, 1.0)).xyz; vAlong = vec3(abs(position.y), inScene.y, length(inScene - uMid));");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAlong; uniform vec2 uFar; uniform float uGhost; uniform vec3 uRimC; uniform vec2 uFadeY; uniform vec2 uSky;").replace(
      "#include <tonemapping_fragment>",
      `float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
       gl_FragColor.rgb = mix(gl_FragColor.rgb, uRimC * (0.25 + edge * 1.15), min(1.0, uGhost));
       gl_FragColor.a *= mix(1.0, 0.045 + 0.62 * edge, min(1.0, uGhost)) * clamp(2.0 - uGhost, 0.0, 1.0) * (1.0 - smoothstep(uFadeY.x, uFadeY.y, vAlong.x)) * (1.0 - smoothstep(uSky.x, uSky.y, vAlong.y)) * (1.0 - smoothstep(uFar.x, uFar.y, vAlong.z));
       #include <tonemapping_fragment>`,
    );
    if (!zones) return;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOwn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOwn = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vOwn; uniform vec4 uLit; uniform vec4 uClear;\nfloat inZone(vec4 z) { return 1.0 - smoothstep(z.w * 0.8, z.w, distance(vOwn, z.xyz)); }")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= inZone(uLit);")
      .replaceAll("min(1.0, uGhost)", "min(1.0, uGhost * inZone(uClear))")
      .replace("2.0 - uGhost", "2.0 - uGhost * inZone(uClear)");
  };
  mat.customProgramCacheKey = () => (zones ? "ghost-zones" : "ghost");
  return mat;
}

/** Turns it a step towards `to`. While it's glass it no longer hides what's behind. */
export function haunt(mesh, to, k, order = 0) {
  const m = mesh.material;
  const g = m.userData.ghost;
  g.value += (to - g.value) * k;
  m.depthWrite = g.value < 0.3;
  mesh.visible = g.value < 1.98;
  mesh.renderOrder = order + (g.value < 0.3 ? 0 : 20);
}

/* ─── cutting part of someone away ────────────────────────────────────── */
/** Leaves out the points where `hide` is true. `head` is GLSL that `hide` needs; `vRest` is the point on the figure at rest. */
export function cutAway(mat, { uniforms, head = "", hide, glow = "", key }) {
  const before = mat.onBeforeCompile;
  const was = mat.customProgramCacheKey?.() ?? "";
  mat.onBeforeCompile = (s, gl) => {
    before?.call(mat, s, gl);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vRest;\n${head}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (${hide}) discard;`)
      .replace("#include <tonemapping_fragment>", `${glow}\n#include <tonemapping_fragment>`);
  };
  mat.customProgramCacheKey = () => `${was}-${key}`;
  return mat;
}

/** What's left of the part cut away: a pale outline of its clothes and skin. */
export function outline({ uniforms, head = "", hide, color = "#7CC0FF", strong = 1, swell = "" }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...uniforms, uC: { value: new THREE.Color(color) }, uStrong: { value: strong } },
    vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vE; varying vec3 vRest;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  ${swell}
  #include <skinning_vertex>
  #include <project_vertex>
  vN = normalize(transformedNormal); vE = -mvPosition.xyz; vRest = position;
}`,
    fragmentShader: `${head}
varying vec3 vN; varying vec3 vE; varying vec3 vRest; uniform vec3 uC; uniform float uStrong;
void main(){
  if (${hide}) discard;
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vE))), 2.0);
  gl_FragColor = vec4(uC * (0.35 + f * 0.9), (0.07 + f * 0.6) * uStrong);
  #include <colorspace_fragment>
}`,
  });
}
