// Reads the recipes and articles in content/, checks them and works out each
// recipe's protein and calories from its ingredients. Used by the build only.
//
//   content/recipes/moong-dal-chilla.json   →  /recipes/moong-dal-chilla
//   content/articles/how-much-protein.md    →  /articles/how-much-protein
//
// See content/README.md for what goes in each file. Anything marked as a draft
// shows on this computer (npm run dev) and is left out of the live site.
import fs from "node:fs";
import path from "node:path";
import { FOODS, nutrition } from "../src/data/foods.js";
import { PORTION } from "../src/data/portions.js";
import { ARTICLE_TOPICS, DIETS, GOOD_FOR, MADE_WITH, MEALS, STAND_IN } from "../src/data/recipeFilters.js";

const DIR = path.resolve("content");
const PHOTOS = path.resolve("public/recipes");
const ids = (list) => list.map((x) => x.id);

function list(sub, ext) {
  const dir = path.join(DIR, sub);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext) && !f.startsWith("_"))
    .map((f) => ({ slug: f.slice(0, -ext.length), file: path.join(dir, f), text: fs.readFileSync(path.join(dir, f), "utf8") }));
}

const problem = (file, what) => new Error(`${path.relative(process.cwd(), file)}: ${what}`);
const need = (file, data, keys) => {
  for (const k of keys) if (data[k] == null || data[k] === "" || (Array.isArray(data[k]) && !data[k].length)) throw problem(file, `"${k}" is missing`);
};
const oneOf = (file, key, values, allowed) => {
  for (const v of values) if (!allowed.includes(v)) throw problem(file, `"${key}" can't be "${v}". Use: ${allowed.join(", ")}`);
};
const goodSlug = (file, slug) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw problem(file, "use only small letters, numbers and dashes in the file name");
};

/** The picture for a recipe: a photo in public/recipes/ named after it, or its 3D dish in public/recipes/art/. */
function picture(file, slug, made) {
  for (const ext of ["webp", "jpg", "jpeg", "png"]) {
    const photo = path.join("public/recipes", `${slug}.${ext}`);
    if (!fs.existsSync(photo)) continue;
    const kb = Math.round(fs.statSync(photo).size / 1024);
    if (kb > 500) throw problem(file, `the photo ${slug}.${ext} is ${kb} KB. Make it 1200 px wide and save it under 500 KB, or phones on mobile data will wait for it`);
    return { photo: `/recipes/${slug}.${ext}` };
  }
  return { art: fs.existsSync(path.join("public/recipes/art", `${slug}.webp`)) ? slug : STAND_IN[made] };
}

function recipe({ slug, file, text }) {
  goodSlug(file, slug);
  let r;
  try {
    r = JSON.parse(text);
  } catch (e) {
    throw problem(file, `isn't valid JSON (${e.message})`);
  }
  need(file, r, ["title", "summary", "made", "meals", "diet", "minutes", "serves", "ingredients", "steps"]);
  oneOf(file, "meals", r.meals, ids(MEALS));
  oneOf(file, "diet", [r.diet], ids(DIETS));
  oneOf(file, "goodFor", r.goodFor ?? [], ids(GOOD_FOR));
  oneOf(file, "made", [r.made], ids(MADE_WITH));
  if (!(r.minutes > 0) || !(r.serves > 0)) throw problem(file, '"minutes" and "serves" must be numbers, without quotes');
  for (const i of r.ingredients) if (!i.text) throw problem(file, 'every ingredient needs a "text"');
  let per = r.per;
  if (!per) {
    try {
      const n = nutrition(r.ingredients.filter((i) => i.food).map((i) => [i.food, i.grams]));
      per = { protein: Math.round(n.protein / r.serves), kcal: Math.round(n.kcal / r.serves / 10) * 10 };
    } catch (e) {
      throw problem(file, e.message);
    }
  }
  if (!(per.protein > 0) || !(per.kcal > 0)) throw problem(file, 'needs its protein and calories: give "per", or a "food" and "grams" for the main ingredients');
  const steps = r.steps.map((s) => (typeof s === "string" ? { text: s } : s));
  const uses = [...new Set([...(r.uses ?? []), ...r.ingredients.filter((i) => i.food).map((i) => FOODS[i.food].name.toLowerCase())])];
  return { ...r, slug, per, steps, uses, ...picture(file, slug, r.made), goodFor: r.goodFor ?? [], draft: !!r.draft };
}

/* ─── articles: a small, safe subset of Markdown ──────────────────────────── */
function inline(s) {
  const out = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\((.+?)\)/g;
  let at = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > at) out.push(s.slice(at, m.index));
    if (m[1]) out.push({ b: m[1] });
    else if (m[2]) out.push({ i: m[2] });
    else if (/^(https:\/\/|\/)/.test(m[4])) out.push({ a: m[3], href: m[4] });
    else out.push(m[3]);
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* Tables that work themselves out, so a number in an article can't drift away
   from the recipes and the food tables:
     ::day Monday                       a day of meals, with its totals
     Breakfast: @paneer-bhurji, roti x2   @ is a recipe, the rest are portions.js
     ::dishes paneer-bhurji, adai       recipes, with time, protein and calories
     ::portions dal, roti x2            food in the amounts people count
     ::per100 paneer, soya              raw food, per 100 g
   and pictures, from src/assets/goals/:
     ::moves
     moves/pcos-row | Row | 3 sets of 10. Pull your elbow to your hip.          */
const EXTRA = Object.fromEntries(
  [
    ["sabzi", "Sabzi", "1 katori", [["beans", 50], ["carrot", 30], ["cauliflower", 60], ["oil", 5]]],
    ["salad", "Salad", "1 plate", [["cucumber", 100], ["tomato", 60], ["onion", 30]]],
    ["fruit", "Fruit", "1 apple or guava", [["apple", 150]]],
    ["banana", "Banana", "1 medium", [["banana", 90]]],
    ["chai", "Chai, no sugar", "1 cup", [["milk-toned", 100]]],
  ].map(([id, name, unit, mix]) => [id, { id, name, unit, ...nutrition(mix) }]),
);
const PLURAL = { roti: "rotis", egg: "eggs", idli: "idlis", "besan-chilla": "besan chillas", "moong-chilla": "moong dal chillas", "missi-roti": "missi rotis", "bajra-roti": "bajra rotis" };
/** A render in src/assets/goals/, or a dish in public/recipes/art/. The page imports it, see code(). */
const ROOT = path.resolve(DIR, "..");
function still(file, name) {
  if (fs.existsSync(path.join(ROOT, "public/recipes/art", `${name}-big.webp`))) return `/recipes/art/${name}-big.webp`;
  if (!fs.existsSync(path.join(ROOT, "src/assets/goals", `${name}.webp`))) throw problem(file, `there's no picture called "${name}"`);
  return `@@${name}@@`;
}
/** An item as a module, with its pictures imported, so the build gives each one its final address. */
function code(value, extra = "") {
  const found = [];
  const text = JSON.stringify(value).replace(/"@@([\w/-]+)@@"/g, (_, name) => {
    if (!found.includes(name)) found.push(name);
    return `pic${found.indexOf(name)}`;
  });
  return `${found.map((n, i) => `import pic${i} from "/src/assets/goals/${n}.webp";\n`).join("")}export default ${text};${extra}`;
}
const splitList = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);
function serving(file, word, recipes) {
  const [, at, id, times] = word.match(/^(@?)([a-z0-9-]+)(?: x(\d+(?:\.\d+)?))?$/) ?? [];
  const n = Number(times ?? 1);
  if (at) {
    const r = recipes.find((x) => x.slug === id);
    if (!r) throw problem(file, `there's no recipe called "${id}"`);
    return { label: [{ a: n === 1 ? r.title : `${n} × ${r.title}`, href: `/recipes/${id}` }], protein: r.per.protein * n, kcal: r.per.kcal * n, r };
  }
  const p = PORTION[id] ?? EXTRA[id];
  if (!p) throw problem(file, `"${word}" isn't a recipe or a portion. Write @recipe-name, or an id from src/data/portions.js`);
  const name = p.name.toLowerCase().replace(/, (toor|rohu|cow's|unsweetened|plain)$/, "");
  const label = PLURAL[id] ? `${n} ${n > 1 ? PLURAL[id] : p.name.toLowerCase()}` : n === 1 ? `${name} (${p.unit})` : `${n} × ${name} (${p.unit})`;
  return { label: [label], name: p.name, unit: p.unit, n, protein: p.protein * n, kcal: p.kcal * n };
}
const g = (x) => `${Math.round(x)} g`;
const kc = (x) => (Math.round(x / 5) * 5).toLocaleString("en-IN");
function worked(file, kind, rest, lines, recipes) {
  if (kind === "day") {
    const rows = lines.map((l) => {
      const i = l.indexOf(":");
      if (i < 1) throw problem(file, `"${l}" needs to look like "Lunch: @rajma-bowl, curd"`);
      const items = splitList(l.slice(i + 1)).map((w) => (/^".*"$/.test(w) ? { label: [w.slice(1, -1)], protein: 0, kcal: 0 } : serving(file, w, recipes)));
      const say = ([first, ...rest]) => [typeof first === "string" ? first[0].toUpperCase() + first.slice(1) : first, ...rest];
      return { when: l.slice(0, i).trim(), what: items.flatMap((x, k) => (k ? [", ", ...x.label] : say(x.label))), protein: items.reduce((s, x) => s + x.protein, 0), kcal: items.reduce((s, x) => s + x.kcal, 0) };
    });
    const sum = (k) => rows.reduce((s, r) => s + r[k], 0);
    return { t: "day", title: rest, protein: Math.round(sum("protein")), kcal: Math.round(sum("kcal") / 10) * 10, rows: rows.map((r) => [[r.when], r.what, [g(r.protein)], [kc(r.kcal)]]) };
  }
  const list = splitList([rest, ...lines].join(", "));
  if (kind === "dishes") {
    const rows = list.map((w) => serving(file, `@${w}`, recipes).r);
    return { t: "table", num: true, head: [["Dish"], ["Time"], ["Protein"], ["Calories"]], rows: rows.map((r) => [[{ a: r.title, href: `/recipes/${r.slug}` }], [`${r.minutes} min`], [g(r.per.protein)], [String(r.per.kcal)]]) };
  }
  if (kind === "portions") {
    const rows = list.map((w) => serving(file, w, recipes));
    return { t: "table", num: true, head: [["Food"], ["Portion"], ["Protein"], ["Calories"]], rows: rows.map((x) => [[x.name], [x.n === 1 ? x.unit : x.unit.replace(/^1/, String(x.n))], [`${x.protein.toFixed(x.protein < 10 ? 1 : 0)} g`], [kc(x.kcal)]]) };
  }
  if (kind === "per100") {
    const rows = list.map((id) => {
      if (!FOODS[id]) throw problem(file, `"${id}" isn't in src/data/foods.js`);
      return FOODS[id];
    });
    return { t: "table", num: true, head: [["Food, raw or as sold"], ["Protein in 100 g"], ["Calories in 100 g"], ["Protein for 100 calories"]], rows: rows.map((f) => [[f.name], [`${f.p.toFixed(1)} g`], [String(f.k)], [`${((f.p / f.k) * 100).toFixed(1)} g`]]) };
  }
  if (kind === "moves")
    return {
      t: "moves",
      items: lines.map((l) => {
        const [pic, name, text] = l.split("|").map((x) => x.trim());
        return { pic: still(file, pic), name, c: inline(text ?? "") };
      }),
    };
  throw problem(file, `"::${kind}" isn't one of ::day, ::dishes, ::portions, ::per100, ::moves`);
}

function markdown(text, file, recipes) {
  const blocks = [];
  for (const chunk of text.replace(/\r/g, "").split(/\n{2,}/)) {
    const lines = chunk.split("\n").filter((l) => l.trim());
    if (!lines.length) continue;
    const first = lines[0];
    if (first.startsWith("::")) {
      const [, kind, rest] = first.match(/^::(\w+)\s*(.*)$/) ?? [];
      blocks.push(worked(file, kind, rest, lines.slice(1), recipes));
      continue;
    }
    if (/^### /.test(first)) blocks.push({ t: "h3", text: first.slice(4) });
    else if (/^## /.test(first)) blocks.push({ t: "h2", text: first.slice(3), id: slugify(first.slice(3)) });
    if (/^##/.test(first)) lines.shift();
    if (!lines.length) continue;
    if (lines.every((l) => /^[-*] /.test(l))) blocks.push({ t: "ul", items: lines.map((l) => inline(l.slice(2))) });
    else if (lines.every((l) => /^\d+\. /.test(l))) blocks.push({ t: "ol", items: lines.map((l) => inline(l.replace(/^\d+\. /, ""))) });
    else if (lines.every((l) => /^> ?/.test(l))) blocks.push({ t: "note", c: inline(lines.map((l) => l.replace(/^> ?/, "")).join(" ")) });
    else if (lines.length > 2 && lines.every((l) => l.trim().startsWith("|"))) {
      const rows = lines.map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim())));
      blocks.push({ t: "table", head: rows[0], rows: rows.slice(2) });
    } else blocks.push({ t: "p", c: inline(lines.join(" ")) });
  }
  return blocks;
}

function article({ slug, file, text }, recipes) {
  goodSlug(file, slug);
  const m = text.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw problem(file, "must start with a --- block holding the title, summary, topic and date");
  const a = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) a[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  need(file, a, ["title", "summary", "topic", "date"]);
  oneOf(file, "topic", [a.topic], ids(ARTICLE_TOPICS));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date)) throw problem(file, "write the date as 2027-01-15");
  if (a.updated && !/^\d{4}-\d{2}-\d{2}$/.test(a.updated)) throw problem(file, "write \"updated\" as 2027-01-15");
  const words = m[2].split(/\s+/).length;
  return { ...a, slug, draft: a.draft === "true", minutes: Math.max(1, Math.round(words / 210)), blocks: markdown(m[2], file, recipes), pic: a.picture ? still(file, a.picture) : undefined };
}

export function readContent({ drafts = false } = {}) {
  const keep = (x) => drafts || !x.draft;
  const recipes = list("recipes", ".json").map(recipe).filter(keep).sort((a, b) => a.title.localeCompare(b.title));
  return {
    recipes,
    articles: list("articles", ".md").map((x) => article(x, recipes)).filter(keep).sort((a, b) => b.date.localeCompare(a.date) || (a.order ?? 99) - (b.order ?? 99)),
  };
}

/** What a card in the list needs. The rest loads with the recipe itself. */
const recipeCard = ({ slug, title, summary, made, meals, diet, jain, minutes, wait, goodFor, per, art, photo, draft, region, uses }) => ({ slug, title, summary, made, meals, diet, jain, minutes, wait, goodFor, per, art, photo, draft, region, uses });
const articleCard = ({ slug, title, summary, topic, goal, date, minutes, draft, pic }) => ({ slug, title, summary, topic, goal, date, minutes, draft, pic });

/** Vite plugin: `import cards from "virtual:recipes"`, and each item on demand. */
export function content() {
  let drafts = true;
  const NAMES = { "virtual:recipes": "recipes", "virtual:articles": "articles" };
  return {
    name: "transformica-content",
    configResolved(c) {
      drafts = c.command !== "build" || !!process.env.SHOW_DRAFTS;
    },
    resolveId: (id) => (id.startsWith("virtual:recipes") || id.startsWith("virtual:articles") || id === "virtual:counts" ? `\0${id}` : null),
    load(id) {
      if (!id.startsWith("\0virtual:")) return null;
      const name = id.slice(1);
      const all = readContent({ drafts });
      if (name === "virtual:counts") {
        // how many recipes suit each goal page, so a page only mentions them once there are some
        const goals = Object.fromEntries(ids(GOOD_FOR).map((g) => [g, all.recipes.filter((r) => r.goodFor.includes(g)).length]));
        return `export default ${JSON.stringify({ recipes: all.recipes.length, articles: all.articles.length, goals })}`;
      }
      if (NAMES[name]) {
        const kind = NAMES[name];
        const card = kind === "recipes" ? recipeCard : articleCard;
        const loaders = all[kind].map((x) => `${JSON.stringify(x.slug)}: () => import(${JSON.stringify(`${name}/${x.slug}`)})`);
        return code(all[kind].map(card), `\nexport const load = {${loaders.join(",")}};`);
      }
      const [, kind, slug] = name.match(/^virtual:(recipes|articles)\/(.+)$/);
      return code(all[kind].find((x) => x.slug === slug) ?? null);
    },
    configureServer(server) {
      const again = (f) => {
        if (![DIR, PHOTOS].some((d) => path.resolve(f).startsWith(d))) return;
        for (const m of server.moduleGraph.idToModuleMap.values()) if (m.id?.startsWith("\0virtual:")) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: "full-reload" });
      };
      server.watcher.add([DIR, PHOTOS]);
      for (const e of ["add", "change", "unlink"]) server.watcher.on(e, again);
    },
  };
}
