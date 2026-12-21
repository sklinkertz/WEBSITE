// Baut aus den Cargo-Bausteinen im Repository eine lokale Testseite (tests/.site),
// so wie Cargo sie zusammensetzt: Header + Seite + CSS + Player-Skript.
// Videos und Bilder werden durch lokale Testdateien ersetzt, der Player kommt
// aus tests/fixtures/player (Stand des Player-Repositorys, den das Skript lädt).
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'tests', '.site');
const read = (f) => readFileSync(join(root, f), 'utf8');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'media'), { recursive: true });
cpSync(join(root, 'tests/fixtures/sample.mp4'), join(out, 'media/sample.mp4'));
cpSync(join(root, 'tests/fixtures/thumb.jpg'), join(out, 'media/thumb.jpg'));
cpSync(join(root, 'tests/fixtures/sample-scrub.jpg'), join(out, 'media/sample-scrub.jpg'));
cpSync(join(root, 'assets/headshot-reel.jpg'), join(out, 'media/headshot.jpg'));
cpSync(join(root, 'assets/headshot-square.jpg'), join(out, 'media/headshot-square.jpg'));
cpSync(join(root, '1_Design-CSS.css'), join(out, 'site.css'));

const localize = (html) => html
  .replace(/href="\/([a-z0-9-]*)"/g, (_, p) => `href="#${p || 'work'}"`)
  .replace(/<img class="sk-reel-hero-img" src="[^"]+"/g, '<img class="sk-reel-hero-img" src="media/headshot.jpg"')
  .replace(/<img class="sk-reel-sign-img" src="[^"]+"/g, '<img class="sk-reel-sign-img" src="media/headshot-square.jpg"')
  .replace(/<img src="https:\/\/[^"]+"/g, '<img src="media/thumb.jpg"')
  .replace(/data-src="[^"]+"/g, 'data-src="media/sample.mp4"')
  .replace(/data-scrub-src="[^"]+"/g, 'data-scrub-src="media/sample.mp4"');

const pages = readdirSync(root)
  .filter((f) => f.endsWith('.html') && !/^\d/.test(f))
  .map((f) => [f.slice(0, -5), localize(read(f))]);

// Nur für Tests: Seite mit Sprite-Karten und einem Reel-Player mit Sprite
const sprite = 'data-scrub-sprite="media/sample-scrub.jpg" data-scrub-grid="10x10"';
pages.push(['test-sprite', `<div class="sk-grid">
  <a class="sk-card" href="#neon-rain" data-scrub-src="media/sample.mp4" ${sprite}><img src="media/thumb.jpg" alt=""><span class="sk-card-title">Sprite A</span></a>
  <a class="sk-card" href="#overdrive" ${sprite}><img src="media/thumb.jpg" alt=""><span class="sk-card-title">Sprite B</span></a>
</div>
<div class="sk-reel"><div class="sk-reel-grid"><section class="sk-reel-item">
  <div class="sk-player" data-cheesy-player data-scrub data-no-fullscreen ${sprite} data-src="media/sample.mp4"></div>
</section></div></div>`]);

// Das Skript lädt src/player.js und src/player.css relativ zu PLAYER_BASE
const loader = read('3_Player-Script.html').replace(/PLAYER_BASE = '[^']+'/, "PLAYER_BASE = './player/'");
mkdirSync(join(out, 'player', 'src'), { recursive: true });
cpSync(join(root, 'tests/fixtures/player/player.js'), join(out, 'player/src/player.js'));
cpSync(join(root, 'tests/fixtures/player/player.css'), join(out, 'player/src/player.css'));

// Wie Cargo: Seiten werden ohne Neuladen gewechselt (Hash = Seitenname).
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Website test</title><link rel="stylesheet" href="site.css"></head>
<body>
${read('2_Header.html')}
<main id="content"></main>
${pages.map(([n, h]) => `<template id="p-${n}">${h}</template>`).join('\n')}
${loader}
<script>
  function show() {
    var t = document.getElementById('p-' + (location.hash.slice(1) || 'work'));
    document.getElementById('content').replaceChildren(t ? t.content.cloneNode(true) : document.createTextNode('404'));
  }
  addEventListener('hashchange', show);
  show();
</script>
</body></html>`;
writeFileSync(join(out, 'index.html'), html);
console.log(`Testseite gebaut: ${pages.length} Seiten -> tests/.site`);
