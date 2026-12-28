// Vite plugin: one HTML file per page (about.html, app.html, …), each with its
// own title, description and preview tags, plus one per recipe and article
// (content/), 404.html and sitemap.xml.
// GitHub Pages serves about.html at /about.
import fs from "node:fs";
import path from "node:path";
import { COLLECTIONS, PAGES, SITE, pathFor, routeFor } from "../src/lib/routes.js";
import { readContent } from "./content.mjs";

const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

// Only this site's own files run here; pictures and data may also come from
// the shop's database. Browsers refuse anything else.
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' blob: data: https://*.supabase.co wss://*.supabase.co",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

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
const devPage = (pathname) => {
  const { page, slug } = routeFor(pathname);
  return COLLECTIONS[page] ? { ...COLLECTIONS[page], path: pathFor(page, slug) } : PAGES[page];
};

export function pages() {
  let outDir = "dist";
  let building = false;
  let root = ".";
  let early = () => ""; // tags that start loading a page's own code, and its opening picture, right away
  return {
    name: "transformica-pages",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
      root = c.root;
      building = c.command === "build";
    },
    generateBundle(_, bundle) {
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
      const opening = (id) => Object.values(bundle).find((f) => f.type === "asset" && f.originalFileNames?.some((n) => n.replaceAll("\\", "/").endsWith(`src/assets/goals/${OPENINGS[id] ?? id}.webp`)));
      early = (id, slug) => {
        const need = collect(from(files[id]), new Set());
        if (slug) collect(from(`\0virtual:${COLLECTIONS[id].list}/${slug}`), need);
        const js = [...need].filter((f) => !shipped.has(f));
        const css = [...new Set(js.flatMap((f) => [...(bundle[f].viteMetadata?.importedCss ?? [])]))];
        const picture = opening(id);
        return [
          ...(picture ? [`    <link rel="preload" as="image" href="/${picture.fileName}" fetchpriority="high" />`] : []),
          ...css.map((f) => `    <link rel="preload" as="style" crossorigin href="/${f}" />`),
          ...js.map((f) => `    <link rel="modulepreload" crossorigin href="/${f}" />`),
        ].join("\n");
      };
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (building) return html.replace("<!--csp-->", `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
        return html.replace("<!--csp-->", "").replace(SLOT, head(devPage((ctx.originalUrl ?? "/").split(/[?#]/)[0])));
      },
    },
    closeBundle() {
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
      const all = items();
      const write = (name, p, extra = "") => {
        const file = path.join(outDir, name);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, html.replace(SLOT, () => `${head(p)}${extra}`.trimStart()));
      };
      // an empty list isn't worth showing to anyone who searches
      const empty = (id) => Object.entries(COLLECTIONS).some(([, c]) => c.list === id && !all.some((p) => p.path.startsWith(`${PAGES[id].path}/`)));
      const list = Object.entries(PAGES).map(([id, p]) => ({ id, ...p, hidden: p.hidden || empty(id), ld: id === "app" ? APP_LD : undefined }));
      for (const p of list) {
        const extra = `\n${p.id === "home" ? preload : early(p.id)}`;
        write(p.id === "home" ? "index.html" : `${p.path.slice(1)}.html`, p, extra);
        // /recipes is a page and a folder: a copy inside answers "/recipes/" too
        if (Object.values(COLLECTIONS).some((c) => c.list === p.id)) write(`${p.path.slice(1)}/index.html`, p, extra);
      }
      for (const p of all) {
        const picture = p.picture ? `\n    <link rel="preload" as="image" href="${p.picture}" fetchpriority="high" />` : "";
        write(`${p.path.slice(1)}.html`, p, `${picture}\n${early(p.id, p.slug)}`);
      }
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
