#!/usr/bin/env node
/*
 * Baut aus den Cargo-Bausteinen dieses Repositorys eine vollständige, statische Website im Ordner dist/.
 *
 * Eingabe (Repo-Wurzel):
 *   1_Design-CSS.css      -> dist/assets/site.<hash>.css
 *   2_Header.html         -> oben auf jeder Seite
 *   4_Footer.html         -> unten auf jeder Seite
 *   3_Player-Script.html  -> vor </body> auf jeder Seite
 *   work.html             -> Startseite "/"
 *   <name>.html           -> Seite "/<name>"
 *
 * Aufruf:  node build.js
 * Umgebungsvariablen (alle optional):
 *   SITE_URL    Adresse der Website, Standard https://klinkertzsimon.com (für sitemap.xml, og:url, canonical)
 *   SITE_INDEX  "1" = Suchmaschinen erlaubt. Ohne diese Variable setzt jede Seite "noindex".
 *               Erst beim Livegang mit der echten Domain in Cloudflare unter Variablen setzen.
 *
 * Kein npm-Paket nötig, nur Node.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const SITE_URL = (process.env.SITE_URL || 'https://klinkertzsimon.com').replace(/\/+$/, '');
const INDEXABLE = process.env.SITE_INDEX === '1';
const SITE_NAME = 'Simon Klinkertz';
const DEFAULT_TITLE = 'Simon Klinkertz – Film Editor, Berlin';
const DEFAULT_DESC = 'Portfolio of Simon Klinkertz, film editor based in Berlin. Commercials, music videos, fashion films and narratives.';

// Bausteine, die keine eigenen Seiten sind.
const NOT_PAGES = new Set(['2_Header.html', '3_Player-Script.html', '4_Footer.html', 'reel-template.html']);
// Die Startseite ("All") ist in Cargo die Seite work.
const HOME = 'work';
// Seiten ohne Menü-Eintrag, die trotzdem gebaut werden, aber nicht in die Sitemap sollen.
const NOT_IN_SITEMAP = new Set(['privacy', 'imprint']);

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const stripComments = (s) => s.replace(/<!--[\s\S]*?-->/g, '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const textOf = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// ---------- Eingaben lesen ----------
const css = read('1_Design-CSS.css');
const header = stripComments(read('2_Header.html')).trim();
const footer = stripComments(read('4_Footer.html')).trim();
const playerScript = read('3_Player-Script.html').replace(/^\s*<!--[\s\S]*?-->\s*/, '').trim();
if (!/<script[\s>]/.test(playerScript)) throw new Error('3_Player-Script.html enthält kein <script>.');

const pages = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith('.html') && !NOT_PAGES.has(f))
  .map((f) => f.replace(/\.html$/, ''))
  .sort();
if (!pages.includes(HOME)) throw new Error(`Startseite ${HOME}.html fehlt.`);

// ---------- Ausgabe vorbereiten ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });

const hash = crypto.createHash('sha256').update(css).digest('hex').slice(0, 10);
const cssName = `site.${hash}.css`;
fs.writeFileSync(path.join(OUT, 'assets', cssName), css);

// Lokale Dateien (Porträts, Thumbnails), falls Seiten sie relativ einbinden.
const assetsSrc = path.join(ROOT, 'assets');
if (fs.existsSync(assetsSrc)) fs.cpSync(assetsSrc, path.join(OUT, 'assets'), { recursive: true });

// ---------- Seiten ----------
function meta(slug, body) {
  const h1 = body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1Text = h1 ? textOf(h1[1]) : '';
  let title = DEFAULT_TITLE;
  if (slug !== HOME && h1Text) title = `${h1Text} – ${SITE_NAME}`;
  else if (slug !== HOME) title = `${slug.charAt(0).toUpperCase() + slug.slice(1)} – ${SITE_NAME}`;

  let desc = DEFAULT_DESC;
  const dl = body.match(/<dl>([\s\S]*?)<\/dl>/i);
  if (dl && h1Text) {
    const pairs = [...dl[1].matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/gi)]
      .map((m) => `${textOf(m[1])}: ${textOf(m[2])}`);
    if (pairs.length) desc = `${h1Text}. ${pairs.join('. ')}. Edit by ${SITE_NAME}.`;
  }

  let image = '';
  const poster = body.match(/data-poster="([^"]+)"/i);
  const img = body.match(/<img[^>]+src="([^"]+)"/i);
  if (poster) image = poster[1];
  else if (img) image = img[1];
  else {
    const fallback = path.join(ROOT, 'assets', 'headshot-reel.jpg');
    if (fs.existsSync(fallback)) image = '/assets/headshot-reel.jpg';
  }
  if (image.startsWith('/')) image = SITE_URL + image;
  return { title, desc, image };
}

function render(slug, body) {
  const { title, desc, image } = meta(slug, body);
  const url = SITE_URL + (slug === HOME ? '/' : `/${slug}`);
  const lines = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    INDEXABLE ? '' : '<meta name="robots" content="noindex, nofollow">',
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${SITE_NAME}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    image ? `<meta property="og:image" content="${esc(image)}">` : '',
    image ? '<meta name="twitter:card" content="summary_large_image">' : '',
    // Grundregeln, die Cargo selbst mitbringt (Browser-Standard hat 8px Rand am body).
    '<style>*,*::before,*::after{box-sizing:border-box}html,body{margin:0}img{max-width:100%}</style>',
    `<link rel="stylesheet" href="/assets/${cssName}">`,
    '</head>',
    '<body>',
    header,
    '<main>',
    body.trim(),
    '</main>',
    footer,
    playerScript,
    '</body>',
    '</html>',
    '',
  ];
  return lines.filter((l) => l !== '').join('\n');
}

const written = [];
for (const slug of pages) {
  const body = stripComments(read(`${slug}.html`));
  const html = render(slug, body);
  const dir = slug === HOME ? OUT : path.join(OUT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  written.push(slug);
}

// 404-Seite
fs.writeFileSync(path.join(OUT, '404.html'), render('404', `<div class="sk-about"><h1>Page not found</h1><p class="sk-muted"><a href="/">Back to all work</a></p></div>`)
  .replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"'));

// Interne Links prüfen: jeder href="/xyz" muss eine gebaute Seite oder Datei sein.
const known = new Set(written.map((s) => (s === HOME ? '/' : `/${s}`)));
const broken = [];
for (const slug of written) {
  const html = fs.readFileSync(path.join(slug === HOME ? OUT : path.join(OUT, slug), 'index.html'), 'utf8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    const target = m[1].replace(/\/$/, '') || '/';
    if (target.startsWith('/assets/')) continue;
    if (!known.has(target)) broken.push(`${slug}: ${m[1]}`);
  }
}

// robots.txt, sitemap.xml
if (INDEXABLE) {
  const urls = written.filter((s) => !NOT_IN_SITEMAP.has(s)).map((s) => SITE_URL + (s === HOME ? '/' : `/${s}`));
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
} else {
  fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}

// Header-Regeln für Cloudflare (Datei _headers im Ausgabeordner)
fs.writeFileSync(path.join(OUT, '_headers'), [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  X-Frame-Options: SAMEORIGIN',
  '',
  '/assets/site.*.css',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/assets/*',
  '  Cache-Control: public, max-age=86400',
  '',
].join('\n'));

console.log(`Gebaut: ${written.length} Seiten + 404 -> ${path.relative(ROOT, OUT)}/  (CSS: assets/${cssName})`);
console.log(INDEXABLE ? `Suchmaschinen: ERLAUBT (SITE_URL=${SITE_URL}), sitemap.xml erzeugt.` : 'Suchmaschinen: GESPERRT (noindex). Zum Livegang SITE_INDEX=1 setzen.');
if (broken.length) {
  console.error(`\nDefekte interne Links (${broken.length}):\n  ` + broken.join('\n  '));
  process.exitCode = 1;
}
