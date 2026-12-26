// Vite plugin: one HTML file per page (about.html, app.html, …), each with its
// own title, description and preview tags, plus 404.html and sitemap.xml.
// GitHub Pages serves about.html at /about.
import fs from "node:fs";
import path from "node:path";
import { PAGES, SITE, pageFor } from "../src/lib/routes.js";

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

function head(id) {
  const p = PAGES[id];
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
    id === "app" ? `<script type="application/ld+json">${JSON.stringify(APP_LD)}</script>` : "",
  ]
    .filter(Boolean)
    .map((l) => `    ${l}`)
    .join("\n");
}

const SLOT = "<!--page-head-->";

export function pages() {
  let outDir = "dist";
  let building = false;
  return {
    name: "transformica-pages",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
      building = c.command === "build";
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (building) return html.replace("<!--csp-->", `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
        return html.replace("<!--csp-->", "").replace(SLOT, head(pageFor((ctx.originalUrl ?? "/").split(/[?#]/)[0])));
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
      for (const id of Object.keys(PAGES)) {
        const name = id === "home" ? "index.html" : `${PAGES[id].path.slice(1)}.html`;
        fs.writeFileSync(path.join(outDir, name), html.replace(SLOT, `${head(id)}${id === "home" ? `\n${preload}` : ""}`.trimStart()));
      }
      const urls = Object.values(PAGES).filter((p) => !p.hidden);
      fs.writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`)
          .join("\n")}\n</urlset>\n`,
      );
    },
  };
}
