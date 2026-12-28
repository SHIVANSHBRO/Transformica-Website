// The first time a shader or a picture is used, the graphics card stops to get
// it ready. Before a scene is shown, everything in it is used once out of sight,
// one thing at a time, and the next waits until the card has caught up. So the
// page doesn't freeze, and the scene moves smoothly from its first frame.
import { scrolling } from "../../lib/oneAtATime.js";

const wait = (ms) => new Promise((go) => setTimeout(go, ms));

/** Resolves when the graphics card has done everything asked of it so far. */
async function caughtUp(gl) {
  const x = gl.getContext();
  const mark = x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!mark) return; // the context is gone
  x.flush();
  const until = performance.now() + 1500;
  do await wait(4);
  while (!x.isContextLost() && x.getSyncParameter(mark, x.SYNC_STATUS) !== x.SIGNALED && performance.now() < until);
  x.deleteSync(mark);
}

const ALONE = 31; // a layer that nothing else uses

/**
 * For a scene that isn't shown yet, with everything in one group.
 *   go(wanted, whole) goes through whatever is in the group by then and hasn't
 *     had its turn; with `whole`, the shadows and a drawing of it all as well.
 *     It stops early when `wanted()` says so.
 *   ahead(mesh) asks for the shaders of something that isn't in the group yet.
 */
export function rehearsal(gl, scene, camera, group) {
  const had = new Set();
  const asked = new Set(); // materials whose shaders are being made
  let requests = 0;
  let line = Promise.resolve();

  /** Shaders are made for the lights that can be seen, so everything is switched on for a moment. */
  function seen(work) {
    const root = group.current;
    const was = root.visible;
    root.visible = true;
    work();
    root.visible = was;
  }
  const ask = (what) =>
    seen(() => {
      requests++;
      for (const m of gl.compile(what, camera, scene)) asked.add(m);
    });
  const shader = (m) => gl.properties.get(m).currentProgram;
  const allMade = () => {
    for (const m of asked) if (shader(m)?.isReady() ?? true) asked.delete(m);
    return !asked.size;
  };

  /** Draws one thing in one of its materials, with the scene's own lights, even if it's hidden for now, and leaves everything as it was. */
  function draw({ o, i }, lights, shadow) {
    const [mask, cull, layers] = [camera.layers.mask, o.frustumCulled, o.layers.mask];
    const parts = Array.isArray(o.material) ? o.material : [];
    const shown = parts.map((m) => m.visible);
    const hidden = [];
    for (let q = o; q; q = q.parent) if (!q.visible) hidden.push(q);
    for (const q of hidden) q.visible = true;
    for (const m of parts) m.visible = m === parts[i];
    for (const l of lights) l.layers.enable(ALONE);
    o.layers.enable(ALONE);
    o.frustumCulled = false;
    camera.layers.set(ALONE);
    gl.shadowMap.autoUpdate = shadow;
    try {
      gl.render(scene, camera);
    } finally {
      gl.shadowMap.autoUpdate = true;
      for (const q of hidden) q.visible = false;
      camera.layers.mask = mask;
      o.frustumCulled = cull;
      o.layers.mask = layers;
      for (const l of lights) l.layers.disable(ALONE);
      parts.forEach((m, k) => (m.visible = shown[k]));
    }
  }

  async function run(wanted, whole) {
    if (!wanted()) return;
    ask(scene);
    const turns = [];
    const shadows = [];
    const pictures = [];
    const lights = [];
    const once = (list, key, x) => !had.has(key) && (had.add(key), list.push([key, x]));
    seen(() => scene.traverseVisible((o) => o.isLight && lights.push(o)));
    scene.traverse((o) => {
      if (!o.material || !o.geometry) return;
      [o.material].flat().forEach((m, i) => {
        if (!m.visible) return;
        for (const v of Object.values(m)) if (v?.isTexture && v.image) once(pictures, v, v);
        once(turns, shader(m) ?? m, { o, i, m });
        if (whole && o.castShadow) once(shadows, [o.isSkinnedMesh, o.isInstancedMesh, m.side, m.alphaTest > 0].join(), { o, i });
      });
    });
    // whichever shader is made goes first; pictures fill the time in between.
    // Shadows make shaders of their own while they're drawn, so they go last.
    while (turns.length || pictures.length || shadows.length) {
      const before = requests;
      await caughtUp(gl);
      while (scrolling() && wanted()) await wait(40); // the card is needed for the page itself
      if (!wanted()) {
        for (const [key] of [...turns, ...pictures, ...shadows]) had.delete(key);
        return;
      }
      if (requests !== before) continue; // a drawing would wait for what was asked for meanwhile
      const k = turns.findIndex(([, t]) => shader(t.m)?.isReady() ?? true);
      if (k >= 0) draw(turns.splice(k, 1)[0][1], lights, false);
      else if (pictures.length) {
        const from = performance.now();
        do gl.initTexture(pictures.pop()[1]);
        while (pictures.length && performance.now() - from < 8);
      } else if (!turns.length && allMade()) draw(shadows.pop()[1], lights, true);
      else await wait(8);
    }
    if (!whole) return;
    do await caughtUp(gl);
    while (scrolling());
    if (!wanted()) return;
    seen(() => gl.render(scene, camera));
    await caughtUp(gl);
  }

  return { ahead: ask, go: (wanted, whole) => (line = line.then(() => run(wanted, whole)).catch((e) => import.meta.env.DEV && console.warn(e))) };
}
