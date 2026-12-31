// A material that can turn to glass, so what's behind it shows: used where one
// part of a joint or a muscle is picked out from the rest.
import * as THREE from "three";

/** `fade`: [from, to] along y in the mesh's own measure, where it melts away; `sky`: the same by height in the scene, for everything at once. Set `mat.userData.ghost.value` from 0 (solid) to 1 (glass). */
export function ghostly(mat, { rim = "#9CC9FF", fade, sky } = {}) {
  const u = { uGhost: { value: 0 }, uRimC: { value: new THREE.Color(rim) }, uFadeY: { value: new THREE.Vector2(...(fade ?? [1e6, 2e6])) }, uSky: { value: new THREE.Vector2(...(sky ?? [1e6, 2e6])) } };
  mat.transparent = true;
  mat.userData.ghost = u.uGhost;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = vec2(abs(position.y), (modelMatrix * vec4(position, 1.0)).y);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAlong; uniform float uGhost; uniform vec3 uRimC; uniform vec2 uFadeY; uniform vec2 uSky;").replace(
      "#include <tonemapping_fragment>",
      `float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
       gl_FragColor.rgb = mix(gl_FragColor.rgb, uRimC * (0.25 + edge * 1.15), uGhost);
       gl_FragColor.a *= mix(1.0, 0.045 + 0.62 * edge, uGhost) * (1.0 - smoothstep(uFadeY.x, uFadeY.y, vAlong.x)) * (1.0 - smoothstep(uSky.x, uSky.y, vAlong.y));
       #include <tonemapping_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => "ghost";
  return mat;
}

/** Turns it a step towards `to`. While it's glass it no longer hides what's behind. */
export function haunt(mesh, to, k, order = 0) {
  const m = mesh.material;
  const g = m.userData.ghost;
  g.value += (to - g.value) * k;
  m.depthWrite = g.value < 0.3;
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
