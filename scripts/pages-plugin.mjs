// Vite plugin: one HTML file per page (about.html, app.html, …), each with its
// own title, description and preview tags, plus one per recipe and article
// (content/), 404.html and sitemap.xml. Each file already holds the page's
// words, so it can be read before, or without, the scripts.
// GitHub Pages serves about.html at /about.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { COLLECTIONS, PAGES, SITE, pathFor, routeFor } from "../src/lib/routes.js";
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

const APP_LD = {
  "@context": "https://schema.org",
  "@type": "MobileApplication",
  name: "Transformica",
  operatingSystem: "ANDROID",
  applicationCategory: "HealthApplication",
  url: `${SITE}/app`,
  publisher: { "@type": "Organization", name: "Novablitz Smart Fitness Pvt Ltd" },
};

/** What Google needs to show a recipe as a recipe. */
function recipeLd(r) {
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: r.title,
    description: r.summary,
    ...(r.photo ? { image: [`${SITE}${r.photo}`] } : {}),
    totalTime: `PT${r.minutes}M`,
    recipeYield: `${r.serves} servings`,
    recipeCategory: r.meals.join(", "),
    ...(r.region ? { recipeCuisine: "Indian" } : {}),
    recipeIngredient: r.ingredients.map((i) => [i.amount, i.text].filter(Boolean).join(" ")),
    recipeInstructions: r.steps.map((s) => ({ "@type": "HowToStep", text: s.text })),
    nutrition: { "@type": "NutritionInformation", calories: `${r.per.kcal} calories`, proteinContent: `${r.per.protein} g` },
  };
}
const articleLd = (a) => ({
  "@context": "https://schema.org",
  "@type": "Article",
  headline: a.title,
  description: a.summary,
  datePublished: a.date,
  author: { "@type": "Organization", name: "Transformica", url: SITE },
  publisher: { "@type": "Organization", name: "Transformica", logo: `${SITE}/logo.png` },
});

/** Every recipe and article as a page: its address, title and description. */
function items() {
  const all = readContent({ drafts: !!process.env.SHOW_DRAFTS });
  return Object.keys(COLLECTIONS).flatMap((id) =>
    all[COLLECTIONS[id].list].map((x) => ({
      id,
      slug: x.slug,
      picture: id === "recipe" ? (x.photo ?? `/recipes/art/${x.art}-big.webp`) : undefined,
      path: pathFor(id, x.slug),
      title: id === "recipe" ? `${x.title}: ${x.per.protein} g protein in ${x.minutes} minutes | Transformica` : `${x.title} | Transformica`,
      description: x.summary,
      hidden: x.draft,
      ld: id === "recipe" ? recipeLd(x) : articleLd(x),
    })),
  );
}

function head(p) {
  const url = SITE + p.path;
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}" />`,
    `<meta name="robots" content="${p.hidden ? "noindex" : "index, follow"}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="Transformica" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}/share.jpg" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Transformica: coach-made plans for real Indian life" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(p.title)}" />`,
    `<meta name="twitter:description" content="${esc(p.description)}" />`,
    `<meta name="twitter:image" content="${SITE}/share.jpg" />`,
    p.ld ? `<script type="application/ld+json">${JSON.stringify(p.ld).replaceAll("<", "\\u003c")}</script>` : "",
  ]
    .filter(Boolean)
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
  return COLLECTIONS[page] ? { ...COLLECTIONS[page], path: pathFor(page, slug) } : PAGES[page];
};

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
        if (slug) collect(from(`\0virtual:${COLLECTIONS[id].list}/${slug}`), need);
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
      const all = items();
      const { render, done } = await drawer(root);
      const write = async (name, p, extra = "") => {
        const file = path.join(outDir, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const words = NOT_DRAWN.has(p.id) ? "" : await render(p.path);
        fs.writeFileSync(
          file,
          html
            .replace(SLOT, () => `${head(p)}${fonts}${extra}`.trimStart())
            .replace("</head>", () => `${styles(p.id, p.slug)}</head>`)
            .replace('<div id="root"></div>', () => `<div id="root">${words}</div>`),
        );
      };
      // an empty list isn't worth showing to anyone who searches
      const empty = (id) => Object.entries(COLLECTIONS).some(([, c]) => c.list === id && !all.some((p) => p.path.startsWith(`${PAGES[id].path}/`)));
      const list = Object.entries(PAGES).map(([id, p]) => ({ id, ...p, hidden: p.hidden || empty(id), ld: id === "app" ? APP_LD : undefined }));
      for (const p of list) {
        const extra = `\n${p.id === "home" ? preload : early(p.id)}`;
        await write(p.id === "home" ? "index.html" : `${p.path.slice(1)}.html`, p, extra);
        // /recipes is a page and a folder: a copy inside answers "/recipes/" too
        if (Object.values(COLLECTIONS).some((c) => c.list === p.id)) await write(`${p.path.slice(1)}/index.html`, p, extra);
      }
      for (const p of all) {
        const picture = p.picture ? `\n    <link rel="preload" as="image" href="${p.picture}" fetchpriority="high" />` : "";
        await write(`${p.path.slice(1)}.html`, p, `${picture}\n${early(p.id, p.slug)}`);
      }
      done();
      const urls = [...list, ...all].filter((p) => !p.hidden);
      fs.writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`)
          .join("\n")}\n</urlset>\n`,
      );
    },
  };
}
