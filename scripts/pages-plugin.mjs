// Vite plugin: one HTML file per page (about.html, app.html, …), each with its
// own title, description and preview tags, plus one per recipe and article
// (content/), 404.html and sitemap.xml. Each file already holds the page's
// words, so it can be read before, or without, the scripts.
// GitHub Pages serves about.html at /about.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { COMPANY, GRIEVANCE, OFFICES } from "../src/data/company.js";
import { GOAL_PAGES } from "../src/data/goalPages.js";
import { listOf } from "../src/data/recipeLists.js";
import { EMAIL, PHONES } from "../src/lib/contact.js";
import { articleMeta, recipeMeta } from "../src/lib/itemMeta.js";
import { COLLECTIONS, PAGES, RECIPE_LISTS, SITE, metaOf, pathFor, routeFor } from "../src/lib/routes.js";
import { CHECKOUT, GA4, META_PIXEL } from "../src/lib/switches.js";
import { readContent } from "./content.mjs";

const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

// Only this site's own files run here; pictures and data may also come from
// the shop's database. Browsers refuse anything else, except the services that
// are turned on in src/lib/switches.js.
export function policy({ checkout = CHECKOUT, meta = !!META_PIXEL, google = !!GA4 } = {}) {
  const razorpay = checkout ? " https://*.razorpay.com" : "";
  return [
    "default-src 'self'",
    `script-src 'self'${checkout ? " https://checkout.razorpay.com" : ""}${meta ? " https://connect.facebook.net" : ""}${google ? " https://www.googletagmanager.com" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob: https:",
    `connect-src 'self' blob: data: https://*.supabase.co wss://*.supabase.co${razorpay}${meta ? " https://www.facebook.com" : ""}${google ? " https://*.google-analytics.com https://*.analytics.google.com" : ""}`,
    ...(checkout ? [`frame-src 'self'${razorpay}`] : []),
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    // inside Instagram and Facebook, Razorpay's script posts the payment to our server from this page
    `form-action 'self'${razorpay}${checkout ? " https://*.supabase.co" : ""}`,
  ].join("; ");
}

/* What each page tells search engines about itself (schema.org). */
const US = { "@id": `${SITE}/#us` };
const WHO = {
  "@type": "Organization",
  "@id": US["@id"],
  name: "Transformica",
  legalName: COMPANY,
  url: `${SITE}/`,
  logo: `${SITE}/logo.png`,
  image: `${SITE}/share.jpg`,
  description: "One-on-one online fitness coaching in India: diet and workout plans made by a coach around Indian food, a fitness app and supplements picked by coaches.",
  founder: { "@type": "Person", name: GRIEVANCE.name, jobTitle: "Founder and coach" },
  email: EMAIL,
  telephone: PHONES[0],
  contactPoint: PHONES.map((telephone) => ({ "@type": "ContactPoint", contactType: "customer service", telephone, email: EMAIL, areaServed: "IN" })),
  address: OFFICES.map(({ city, line }) => {
    const [streetAddress, addressRegion] = line.split(", ");
    return { "@type": "PostalAddress", streetAddress, addressLocality: city, addressRegion, addressCountry: "IN" };
  }),
  areaServed: "IN",
};
const SITE_LD = { "@type": "WebSite", "@id": `${SITE}/#site`, name: "Transformica", alternateName: ["Transformica fitness", "transformica.in"], url: `${SITE}/`, inLanguage: "en-IN", publisher: US };
const APP_LD = { "@type": "MobileApplication", name: "Transformica", operatingSystem: "ANDROID", applicationCategory: "HealthApplication", url: `${SITE}/app`, publisher: US };

/** Home, then the pages above this one, then this one. */
const trail = (...steps) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"], ...steps].map(([name, at], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + at })),
});
const SHORT = {
  ...Object.fromEntries(GOAL_PAGES.map((g) => [g.page, g.label])),
  app: "The app", "protein-calculator": "Protein calculator", "calorie-calculator": "Calorie calculator", recipes: "Recipes", articles: "Diet charts and guides", supplements: "Supplements", about: "About us", "fitness-test": "Fitness test", contact: "Contact", refunds: "Refunds", delivery: "Delivery", privacy: "Privacy", terms: "Terms",
};
const listLd = (path, list) => ({ "@type": "ItemList", numberOfItems: list.length, itemListElement: list.map((r, i) => ({ "@type": "ListItem", position: i + 1, name: r.title, url: SITE + path(r) })) });

/** What Google needs to show a recipe as a recipe. */
const RECIPES_FROM = "2026-12-28"; // the day the recipes went up
const SUITS = { veg: ["VegetarianDiet"], vegan: ["VeganDiet", "VegetarianDiet"] };
const FOREIGN = /shakshuka|French toast|garlic butter|skillet|Sheet-pan|smoothie|overnight oats|cold coffee|oatmeal|power bowl|yogurt bowl|tofu bites|breast salad|scrambled/i;
function recipeLd(r) {
  const diets = (SUITS[r.diet] ?? []).map((d) => `https://schema.org/${d}`);
  return {
    "@type": "Recipe",
    name: r.title,
    description: r.summary,
    image: [pictureOf(r), ownShare("recipe", r.slug)].filter(Boolean).map((at) => SITE + at),
    author: US,
    publisher: US,
    datePublished: r.date ?? RECIPES_FROM,
    inLanguage: "en-IN",
    totalTime: `PT${r.minutes}M`,
    recipeYield: [String(r.serves), `${r.serves} ${r.serves === 1 ? "serving" : "servings"}`],
    recipeCategory: r.meals.map((m) => m[0].toUpperCase() + m.slice(1)).join(", "),
    ...(FOREIGN.test(r.title) ? {} : { recipeCuisine: "Indian" }),
    keywords: [`${r.title} recipe`, ...(r.per.protein >= 18 ? ["high protein"] : []), ...(r.per.kcal <= 350 ? ["low calorie"] : []), ...(r.goodFor.includes("pcos") ? ["PCOS"] : []), ...(r.jain ? ["Jain"] : []), `${r.per.protein} g protein`].join(", "),
    ...(diets.length ? { suitableForDiet: diets } : {}),
    recipeIngredient: r.ingredients.map((i) => [i.amount, i.text].filter(Boolean).join(" ")),
    recipeInstructions: r.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, text: s.text })),
    nutrition: { "@type": "NutritionInformation", servingSize: "1 serving", calories: `${r.per.kcal} calories`, proteinContent: `${r.per.protein} g` },
  };
}
const articleLd = (a) => ({
  "@type": "Article",
  headline: a.title,
  description: a.summary,
  image: [`${SITE}${shareOf("article", a.slug)}`],
  datePublished: a.date,
  dateModified: a.updated ?? a.date,
  inLanguage: "en-IN",
  mainEntityOfPage: SITE + pathFor("article", a.slug),
  author: US,
  publisher: US,
});

const pictureOf = (r) => r.photo ?? `/recipes/art/${r.art}-big.webp`;
/** The picture a shared link shows: public/share/<page>.jpg, 1200 × 630, or the site's own. */
const PUBLIC = path.resolve(import.meta.dirname, "../public");
const ownShare = (id, slug) => {
  const at = `/share/${slug ? `${id}-${slug}` : id}.jpg`;
  return fs.existsSync(path.join(PUBLIC, at)) ? at : null;
};
const shareOf = (id, slug) => ownShare(id, slug) ?? "/share.jpg";

/** Every recipe, article and list of recipes as a page: its address, title and description. */
function items() {
  const all = readContent({ drafts: !!process.env.SHOW_DRAFTS });
  const recipe = (x) => ({ picture: pictureOf(x), ...recipeMeta(x), image: pictureOf(x), ld: [recipeLd(x), trail(["Recipes", "/recipes"], [x.title, pathFor("recipe", x.slug)])] });
  const article = (x) => ({ ...articleMeta(x), type: "article", changed: x.updated ?? x.date, ld: [articleLd(x), trail([SHORT.articles, "/articles"], [x.title, pathFor("article", x.slug)])] });
  const pages = Object.entries({ recipe, article }).flatMap(([id, more]) => all[COLLECTIONS[id].list].map((x) => ({ id, slug: x.slug, path: pathFor(id, x.slug), hidden: x.draft, ...more(x) })));
  const lists = Object.keys(RECIPE_LISTS).map((slug) => {
    const { list, name } = listOf(slug, all.recipes);
    const at = pathFor("recipe-list", slug);
    return { id: "recipe-list", slug, ...metaOf("recipe-list", slug), picture: pictureOf(list[0]), hidden: !list.length, ld: [listLd((r) => pathFor("recipe", r.slug), list), trail(["Recipes", "/recipes"], [name, at])] };
  });
  const ld = {
    recipes: listLd((r) => pathFor("recipe", r.slug), all.recipes.filter((r) => !r.draft)),
    articles: listLd((a) => pathFor("article", a.slug), all.articles.filter((a) => !a.draft)),
  };
  return { all: [...pages, ...lists], ld };
}

function head(p) {
  const url = SITE + p.path;
  const share = SITE + shareOf(p.id, p.slug);
  const graph = [...[p.ld ?? []].flat(), p.path === "/" ? SITE_LD : undefined, WHO].filter(Boolean);
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    `<meta name="robots" content="${p.hidden ? "noindex" : "index, follow, max-image-preview:large"}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${p.type ?? "website"}" />`,
    `<meta property="og:site_name" content="Transformica" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${share}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(p.title)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(p.title)}" />`,
    `<meta name="twitter:description" content="${esc(p.description)}" />`,
    `<meta name="twitter:image" content="${share}" />`,
    `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c")}</script>`,
  ]
    .map((l) => `    ${l}`)
    .join("\n");
}

/** The file each page's code comes from, read off the list the site itself uses. */
function pageFiles(root) {
  const list = path.join(root, "src/lib/pageLoaders.js");
  const found = fs.readFileSync(list, "utf8").matchAll(/^\s*"?([\w-]+)"?: \(\) => import\("(\.[^"]+)"\)/gm);
  return Object.fromEntries([...found].map(([, id, file]) => [id, path.resolve(path.dirname(list), file).replaceAll("\\", "/")]));
}

// goal pages open with src/assets/goals/<page>.webp, except
const OPENINGS = { "busy-professionals": "busy" };

const SLOT = "<!--page-head-->";

// Not the 404 file either: it also answers "/pcos/", where the page itself comes
// up a moment later, and shouldn't say "not here" first.
const NOT_DRAWN = new Set(["admin-supplements", "not-found"]);

/** Builds src/entry-server.jsx, which draws any page as HTML, in a folder of its own. */
async function drawer(root) {
  const dir = path.join(root, "node_modules/.tx-pages");
  await build({ root, logLevel: "error", build: { ssr: "src/entry-server.jsx", outDir: dir, emptyOutDir: true, copyPublicDir: false } });
  const { render } = await import(pathToFileURL(path.join(dir, "entry-server.js")).href);
  return { render, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

const devPage = (pathname) => {
  const { page, slug } = routeFor(pathname);
  return { id: page, slug, ...metaOf(page, slug) };
};

/** Answers "/pcos/" by going to "/pcos", so a slash at the end isn't a dead end. */
const withoutSlash = (at) => `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8" />
<title>Transformica</title>
<link rel="canonical" href="${SITE}${at}" />
<script>location.replace("${at}" + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0; url=${at}" />
</head>
<body><a href="${at}">Open the page</a></body>
</html>
`;

export function pages() {
  let outDir = "dist";
  let building = false;
  let root = ".";
  let styles = () => "";
  let early = () => ""; // tags that start loading a page's own code, and its opening picture, right away
  return {
    name: "transformica-pages",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
      root = c.root;
      building = c.command === "build" && !c.build.ssr;
    },
    generateBundle(_, bundle) {
      if (!building) return;
      const chunks = Object.values(bundle).filter((c) => c.type === "chunk");
      const from = (id) => chunks.find((c) => c.facadeModuleId?.replaceAll("\\", "/") === id);
      const collect = (c, seen) => {
        if (!c || seen.has(c.fileName)) return seen;
        seen.add(c.fileName);
        c.imports.forEach((f) => collect(bundle[f], seen));
        return seen;
      };
      const shipped = collect(chunks.find((c) => c.isEntry), new Set());
      const files = pageFiles(root);
      const missing = Object.entries(files).filter(([, f]) => !from(f));
      if (missing.length) this.error(`No built file for these pages: ${missing.map(([id]) => id).join(", ")}`);
      const opening = (id, size = "") => Object.values(bundle).find((f) => f.type === "asset" && f.originalFileNames?.some((n) => n.replaceAll("\\", "/").endsWith(`src/assets/goals/${OPENINGS[id] ?? id}${size}.webp`)));
      const needs = (id, slug) => {
        const need = collect(from(files[id]), new Set());
        if (slug && COLLECTIONS[id]) collect(from(`\0virtual:${COLLECTIONS[id].list}/${slug}`), need);
        const js = [...need].filter((f) => !shipped.has(f));
        // styles: what a file borrows from others first, its own last, so a page can
        // change the shared ones. It's the order its code would have added them in.
        const css = new Set();
        const met = new Set();
        const walk = (f) => {
          if (met.has(f) || !need.has(f)) return;
          met.add(f);
          bundle[f].imports.forEach(walk);
          if (!shipped.has(f)) bundle[f].viteMetadata?.importedCss?.forEach((c) => css.add(c));
        };
        need.forEach(walk);
        return { js, css: [...css] };
      };
      // and the page's styles come after the site's
      styles = (id, slug) => (files[id] ? needs(id, slug).css.map((f) => `    <link rel="stylesheet" crossorigin href="/${f}">\n`).join("") : "");
      early = (id, slug) => {
        const { js } = needs(id, slug);
        const wide = opening(id);
        const tall = opening(id, "-tall"); // phones show this one, if the page has it
        const pictures = tall ? [[tall, "(max-width: 899px)"], [wide, "(min-width: 900px)"]] : [[wide]];
        return [
          ...pictures
            .filter(([f]) => f)
            .map(([f, media]) => `    <link rel="preload" as="image" href="/${f.fileName}"${media ? ` media="${media}"` : ""} fetchpriority="high" />`),
          ...js.map((f) => `    <link rel="modulepreload" crossorigin href="/${f}" />`),
        ].join("\n");
      };
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (building) return html.replace("<!--csp-->", `<meta http-equiv="Content-Security-Policy" content="${policy()}" />`);
        return html.replace("<!--csp-->", "").replace(SLOT, head(devPage((ctx.originalUrl ?? "/").split(/[?#]/)[0])));
      },
    },
    async closeBundle() {
      if (!building) return;
      const file = path.join(outDir, "index.html");
      if (!fs.existsSync(file)) return;
      const html = fs.readFileSync(file, "utf8");
      const files = fs.readdirSync(path.join(outDir, "assets"));
      const poster = (n) => files.find((f) => f.startsWith(n) && f.endsWith(".webp"));
      // the home page's largest picture starts loading before the scripts do
      const preload = [
        [poster("hero-compact"), "(max-width: 999px)"],
        [poster("hero-wide"), "(min-width: 1000px)"],
      ]
        .filter(([f]) => f)
        .map(([f, media]) => `    <link rel="preload" as="image" href="/assets/${f}" media="${media}" fetchpriority="high" />`)
        .join("\n");
      // and so do the two fonts, so words don't change shape after they show
      const fonts = ["sora-latin-wght", "manrope-latin-wght"]
        .map((n) => files.find((f) => f.startsWith(n) && f.endsWith(".woff2")))
        .filter(Boolean)
        .map((f) => `\n    <link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${f}" />`)
        .join("");
      const { all, ld } = items();
      const { render, done } = await drawer(root);
      const put = (name, text) => {
        const file = path.join(outDir, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
      };
      const write = async (name, p, extra = "") => {
        const words = NOT_DRAWN.has(p.id) ? "" : await render(p.path);
        put(
          name,
          html
            .replace(SLOT, () => `${head(p)}${fonts}${extra}`.trimStart())
            .replace("</head>", () => `${styles(p.id, p.slug)}</head>`)
            .replace('<div id="root"></div>', () => `<div id="root">${words}</div>`),
        );
      };
      // an empty list isn't worth showing to anyone who searches
      const empty = (id) => Object.entries(COLLECTIONS).some(([, c]) => c.list === id && !all.some((p) => p.path.startsWith(`${PAGES[id].path}/`)));
      const list = Object.entries(PAGES).map(([id, p]) => ({ id, ...p, hidden: p.hidden || empty(id), ld: [id === "app" ? APP_LD : [], ld[id] ?? [], SHORT[id] ? trail([SHORT[id], p.path]) : []].flat() }));
      for (const p of list) {
        const extra = `\n${p.id === "home" ? preload : early(p.id)}`;
        await write(p.id === "home" ? "index.html" : `${p.path.slice(1)}.html`, p, extra);
        // /recipes is a page and a folder: a copy inside answers "/recipes/" too
        if (Object.values(COLLECTIONS).some((c) => c.list === p.id)) await write(`${p.path.slice(1)}/index.html`, p, extra);
        else if (p.id !== "home" && p.id !== "not-found") put(`${p.path.slice(1)}/index.html`, withoutSlash(p.path));
      }
      for (const p of all) {
        const picture = p.picture ? `\n    <link rel="preload" as="image" href="${p.picture}" fetchpriority="high" />` : "";
        await write(`${p.path.slice(1)}.html`, p, `${picture}\n${early(p.id, p.slug)}`);
        put(`${p.path.slice(1)}/index.html`, withoutSlash(p.path));
      }
      done();
      const urls = [...list, ...all].filter((p) => !p.hidden);
      fs.writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls
          .map((p) => `  <url><loc>${SITE}${p.path}</loc>${p.changed ? `<lastmod>${p.changed}</lastmod>` : ""}${p.image ? `<image:image><image:loc>${SITE}${p.image}</image:loc></image:image>` : ""}</url>`)
          .join("\n")}\n</urlset>\n`,
      );
    },
  };
}
