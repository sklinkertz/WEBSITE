// Browser-Tests für Übersicht, Projektseiten und Reel.
// Laufen in Chrome, Firefox und WebKit (Safari-Engine), siehe playwright.config.js.
import { test, expect } from '@playwright/test';

const isPlaying = (loc) => loc.evaluate((v) => !v.paused && v.currentTime > 0);

test.describe('Übersicht', () => {
  test('Hover-Scrubbing auf einer Karte', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/');
    const card = page.locator('.sk-card').first();
    const box = await card.boundingBox();
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    // Standbilder werden im Hintergrund gezogen
    await expect.poll(() => card.evaluate((e) => e._skFrames ? e._skFrames.count : 0), { timeout: 20000 }).toBeGreaterThan(2);
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    await expect(card).toHaveClass(/sk-scrubbing/);
    const bar = await card.locator('.sk-card-bar').evaluate((e) => parseFloat(e.style.width));
    expect(bar).toBeGreaterThan(50);
    expect(bar).toBeLessThan(70);
  });

  test('Kurzes Drüberfahren lädt keinen Film', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/');
    const card = page.locator('.sk-card').nth(3);
    const box = await card.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.mouse.move(box.x + 20, box.y + box.height + 200);
    await page.waitForTimeout(500);
    expect(await card.evaluate((e) => e._skFrames.count)).toBe(0);
  });
});

test.describe('Kategorie-Seiten', () => {
  for (const cat of ['commercial', 'music-video', 'fashion', 'car']) {
    test(`Hover-Scrubbing auf ${cat}`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
      await page.goto(`/#${cat}`);
      const card = page.locator('.sk-card[data-scrub-src]').first();
      await expect(card).toBeVisible();
      const box = await card.boundingBox();
      await page.mouse.move(box.x + 10, box.y + box.height / 2);
      await expect.poll(() => card.evaluate((e) => e._skFrames ? e._skFrames.count : 0), { timeout: 20000 }).toBeGreaterThan(2);
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
      await expect(card).toHaveClass(/sk-scrubbing/);
    });
  }

  test('Karte ohne Film (Dyson) bleibt unverändert', async ({ page }) => {
    await page.goto('/#commercial');
    const dyson = page.locator('.sk-card[href="#dyson"]');
    await expect(dyson).toBeVisible();
    expect(await dyson.locator('.sk-card-scrub').count()).toBe(0);
  });
});

test.describe('Projektseite', () => {
  test('Player startet beim direkten Öffnen automatisch (ggf. stumm)', async ({ page }) => {
    await page.goto('/#neon-rain');
    const video = page.locator('.sk-project .cp .cp-video');
    await expect(page.locator('.sk-project .cp')).toHaveCount(1);
    await expect.poll(() => isPlaying(video), { timeout: 10000 }).toBe(true);
    const muted = await video.evaluate((v) => v.muted);
    test.info().annotations.push({ type: 'Ton beim direkten Öffnen', description: muted ? 'stumm (Browser blockt Ton)' : 'mit Ton' });
  });

  test('Nach Klick auf der Übersicht startet der Film', async ({ page }) => {
    await page.goto('/');
    await page.locator('.sk-card').first().click();
    const video = page.locator('.sk-project .cp .cp-video');
    await expect.poll(() => isPlaying(video), { timeout: 10000 }).toBe(true);
    const muted = await video.evaluate((v) => v.muted);
    test.info().annotations.push({ type: 'Ton nach Klick', description: muted ? 'stumm' : 'mit Ton' });
  });

  test('Vollbild-Button ist vorhanden', async ({ page }) => {
    await page.goto('/#neon-rain');
    await expect(page.locator('.sk-project .cp-fs')).toBeVisible();
  });
});

test.describe('Reel', () => {
  test('Kopf (Projekttitel, Regie, Produktion), 6 Player, Abschluss, kein Menü, kein Vollbild', async ({ page }) => {
    await page.goto('/#reel-template');
    await expect(page.locator('.sk-reel .cp')).toHaveCount(6);
    await expect(page.locator('.sk-nav')).toBeHidden();
    await expect(page.locator('.sk-reel-title')).toBeVisible();
    await expect(page.locator('.sk-reel-credits span')).toHaveCount(2);
    await expect(page.locator('.sk-reel-sign-img')).toBeVisible();
    await expect(page.locator('.sk-reel-sign-text a')).toHaveCount(2);
    await expect(page.locator('.sk-reel-sign-text a').nth(1)).toHaveAttribute('href', /instagram\.com\/klinkewhoop/);
    const fsVisible = await page.locator('.sk-reel .cp-fs').evaluateAll((els) => els.some((e) => e.offsetParent !== null));
    expect(fsVisible).toBe(false);
  });

  test('Kein Autoplay im Reel', async ({ page }) => {
    await page.goto('/#reel-template');
    await page.waitForTimeout(2000);
    const playing = await page.locator('.sk-reel .cp .cp-video').evaluateAll((vs) => vs.filter((v) => !v.paused).length);
    expect(playing).toBe(0);
  });

  test('Hover-Scrubbing mit Standbildern, Klick spielt ab der Stelle', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#reel-template');
    const player = page.locator('.sk-reel .cp').first();
    await player.scrollIntoViewIfNeeded();
    const box = await player.boundingBox();
    const y = box.y + box.height * 0.4;
    await page.mouse.move(box.x + 10, y);
    await expect.poll(() => player.evaluate((e) => e._skFrames ? e._skFrames.count : 0), { timeout: 20000 }).toBeGreaterThan(2);
    await page.mouse.move(box.x + box.width * 0.5, y);
    await expect.poll(() => player.locator('.cp-video').evaluate((v) => v.currentTime), { timeout: 5000 }).toBeGreaterThan(10);
    await page.mouse.click(box.x + box.width * 0.5, y);
    await expect.poll(() => player.locator('.cp-video').evaluate((v) => !v.paused), { timeout: 5000 }).toBe(true);
  });

  test('Immer nur ein Film gleichzeitig', async ({ page }) => {
    await page.goto('/#reel-template');
    const videos = page.locator('.sk-reel .cp .cp-video');
    await videos.nth(0).evaluate((v) => { v.muted = true; return v.play(); });
    await videos.nth(1).evaluate((v) => { v.muted = true; return v.play(); });
    await page.waitForTimeout(500);
    expect(await videos.nth(0).evaluate((v) => v.paused)).toBe(true);
    expect(await videos.nth(1).evaluate((v) => v.paused)).toBe(false);
  });

  test('Handy: eine Spalte, Namen untereinander', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Nur auf dem Handy');
    await page.goto('/#reel-template');
    const cols = await page.locator('.sk-reel-grid').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(1);
  });
});

// ---------- Flüssigkeit des Scrubbings ----------
async function sweep(page, el, steps = 30) {
  const box = await el.boundingBox();
  const y = box.y + box.height * 0.4;
  const shown = new Set();
  for (let i = 0; i <= steps; i++) {
    await page.mouse.move(box.x + box.width * (i / steps) * 0.999, y);
    await page.waitForTimeout(20);
    const s = await el.evaluate((e) => e._skShown);
    if (typeof s === 'number') shown.add(s.toFixed(4));
  }
  return shown.size;
}

test.describe('Scrubbing: Flüssigkeit', () => {
  test('Sprite-Karte: sofort Bilder, jede Mausposition ein eigenes Standbild', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#test-sprite');
    const card = page.locator('.sk-card').first();
    await expect.poll(() => card.evaluate((e) => e._skFrames.state), { timeout: 5000 }).toBe('ready'); // schon beim Sichtbarwerden geladen
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    await expect(card).toHaveClass(/sk-scrubbing/, { timeout: 500 });
    expect(await sweep(page, card, 30)).toBeGreaterThanOrEqual(28);
  });

  test('Sprite ohne Film-Link funktioniert', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#test-sprite');
    const card = page.locator('.sk-card').nth(1);
    const box = await card.boundingBox();
    await page.mouse.move(box.x + 10, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
    await expect(card).toHaveClass(/sk-scrubbing/, { timeout: 3000 });
  });

  test('Sprite im Reel-Player: Standbild über dem Video, Timeline folgt', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#test-sprite');
    const player = page.locator('.sk-reel .cp').first();
    await player.scrollIntoViewIfNeeded();
    await expect.poll(() => player.evaluate((e) => e._skFrames.state), { timeout: 5000 }).toBe('ready');
    const box = await player.boundingBox();
    await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.4);
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.4);
    await expect(player.locator('.sk-scrub-frame')).toHaveClass(/sk-on/, { timeout: 1000 });
    const pos = await player.locator('.sk-scrub-frame').evaluate((e) => e.style.backgroundPosition);
    expect(pos).not.toBe('');
    expect(await sweep(page, player, 30)).toBeGreaterThanOrEqual(28);
  });

  test('Ohne Sprite: Zeitraffer liefert schnell Bilder aus dem ganzen Film', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/');
    const card = page.locator('.sk-card[data-scrub-src]').first();
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect.poll(() => card.evaluate((e) => e._skFrames.count), { timeout: 15000 }).toBeGreaterThan(20);
    // Bilder aus jedem Viertel des Films
    const quarters = await card.evaluate((e) => {
      const s = e._skFrames, q = [0, 0, 0, 0];
      s.frames.forEach((f, i) => { if (f) q[Math.min(3, Math.floor(i / s.n * 4))]++; });
      return q;
    });
    for (const n of quarters) expect(n).toBeGreaterThan(0);
    expect(await sweep(page, card, 30)).toBeGreaterThanOrEqual(15);
  });

  test('Speicher: höchstens 4 Filme halten Standbilder', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/');
    const cards = page.locator('.sk-card[data-scrub-src]');
    for (let i = 0; i < 6; i++) {
      const box = await cards.nth(i).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await expect.poll(() => cards.nth(i).evaluate((e) => e._skFrames.count), { timeout: 15000 }).toBeGreaterThan(0);
    }
    const holding = await cards.evaluateAll((els) => els.filter((e) => e._skFrames && e._skFrames.count > 0).length);
    expect(holding).toBeLessThanOrEqual(4);
  });

  test('Scrubben eines anderen Films pausiert den laufenden Film nicht', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#reel-template');
    const players = page.locator('.sk-reel .cp');
    await players.nth(0).locator('.cp-video').evaluate((v) => { v.muted = true; return v.play(); });
    await players.nth(1).scrollIntoViewIfNeeded();
    const box = await players.nth(1).boundingBox();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
    await expect.poll(() => players.nth(1).evaluate((e) => e._skFrames.count), { timeout: 15000 }).toBeGreaterThan(2);
    expect(await players.nth(0).locator('.cp-video').evaluate((v) => v.paused)).toBe(false);
  });
});

// ---------- Design: weißer Hintergrund, Schwarz als Signalfarbe, Pink beim Scrubben ----------
const rgb = (loc, prop) => loc.evaluate((e, p) => getComputedStyle(e)[p], prop);

test.describe('Design', () => {
  test('Weißer Hintergrund, schwarze Signalfarbe im Menü', async ({ page }) => {
    await page.goto('/');
    expect(await rgb(page.locator('body'), 'backgroundColor')).toBe('rgb(255, 255, 255)');
    expect(await rgb(page.locator('.sk-nav a').first(), 'color')).toBe('rgb(0, 0, 0)');
  });

  test('Scrub-Linie auf der Karte ist pink (#ff3d9a)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/');
    const card = page.locator('.sk-card[data-scrub-src]').first();
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    expect(await rgb(card.locator('.sk-card-bar'), 'backgroundColor')).toBe('rgb(255, 61, 154)');
  });

  test('Reel: Timeline pink beim Scrubben, weiß beim Abspielen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Kein Hover auf Touch-Geräten');
    await page.goto('/#reel-template');
    const player = page.locator('.sk-reel .cp').first();
    await player.scrollIntoViewIfNeeded();
    const box = await player.boundingBox();
    const y = box.y + box.height * 0.4;
    await page.mouse.move(box.x + box.width * 0.3, y);
    await page.mouse.move(box.x + box.width * 0.5, y);
    await expect(player).toHaveClass(/sk-scrubbing/);
    expect(await rgb(player.locator('.cp-tl-progress'), 'backgroundColor')).toBe('rgb(255, 61, 154)');
    await page.mouse.click(box.x + box.width * 0.5, y);
    await expect(player).not.toHaveClass(/sk-scrubbing/);
    expect(await rgb(player.locator('.cp-tl-progress'), 'backgroundColor')).toBe('rgb(255, 255, 255)');
  });
});

// ---------- Reel: Geometrie ----------
test.describe('Reel: Geometrie', () => {
  test('Logo, Titel, Filme und Abschluss beginnen auf derselben linken Kante, enden auf derselben rechten', async ({ page }) => {
    await page.goto('/#reel-template');
    const edges = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return {
        left: ['.sk-logo', '.sk-reel-title', '.sk-reel-grid', '.sk-reel-sign'].map((s) => Math.round(r(s).left)),
        right: ['.sk-reel-head', '.sk-reel-grid', '.sk-reel-sign'].map((s) => Math.round(r(s).right)),
      };
    });
    expect(new Set(edges.left).size).toBe(1);
    expect(new Set(edges.right).size).toBe(1);
  });

  test('Abstand zum Abschluss = Reihenabstand der Filme', async ({ page }) => {
    await page.goto('/#reel-template');
    const g = await page.evaluate(() => {
      const items = [...document.querySelectorAll('.sk-reel-item')].map((e) => e.getBoundingClientRect());
      const cols = getComputedStyle(document.querySelector('.sk-reel-grid')).gridTemplateColumns.split(' ').length;
      const sign = document.querySelector('.sk-reel-sign').getBoundingClientRect();
      return { rowGap: Math.round(items[cols].top - items[0].bottom), toSign: Math.round(sign.top - items[items.length - 1].bottom) };
    });
    expect(g.toSign).toBe(g.rowGap);
  });

  test('Abschluss: Foto so hoch wie der Textblock, E-Mail und Instagram in gleicher Schrift', async ({ page, browserName }) => {
    await page.goto('/#reel-template');
    const s = await page.evaluate(() => {
      const img = document.querySelector('.sk-reel-sign-img').getBoundingClientRect();
      const txt = document.querySelector('.sk-reel-sign-text').getBoundingClientRect();
      const st = [...document.querySelectorAll('.sk-reel-sign-text > *')].map((e) => {
        const c = getComputedStyle(e); return [c.fontFamily, c.fontSize, c.fontWeight, c.color].join('|');
      });
      return { imgTop: img.top, imgBottom: img.bottom, txtTop: txt.top, txtBottom: txt.bottom, styles: st };
    });
    expect(Math.abs(s.imgTop - s.txtTop)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(s.imgBottom - s.txtBottom)).toBeLessThanOrEqual(0.5);
    expect(new Set(s.styles).size).toBe(1);
    test.info().annotations.push({ type: 'Hinweis', description: browserName === 'firefox' ? 'Firefox beschneidet Zeilen nicht auf Großbuchstaben/Grundlinie (text-box), Buchstaben können bis 2 px abweichen' : 'Zeilen auf Großbuchstaben/Grundlinie beschnitten' });
  });
});
