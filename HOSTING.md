# Hosting auf Cloudflare (Workers Builds)

`build.js` macht aus den Cargo-Bausteinen (`1_Design-CSS.css`, `2_Header.html`, `3_Player-Script.html`, `4_Footer.html`, `<seite>.html`) eine fertige Website im Ordner `dist/`. `wrangler.jsonc` sagt Cloudflare, dass `dist/` ausgeliefert wird.

- Startseite `/` = `work.html`, jede andere Datei `<name>.html` = Seite `/<name>`.
- `reel-template.html` ist nur eine Vorlage und wird nicht gebaut.
- Neue Seite = neue `.html`-Datei im Repo, Link darauf `/<name>`, pushen. Fertig.
- Lokal testen: `node build.js`, dann `npx wrangler dev`.

## Einrichtung in Cloudflare (einmalig)

1. dash.cloudflare.com → **Workers & Pages** → **Create application** → **Import a repository** → GitHub verbinden → `sklinkertz/WEBSITE`.
2. Worker-Name muss dem `name` in `wrangler.jsonc` entsprechen (derzeit `cloudflare-hosting`).
3. Produktions-Branch: zum Testen `cloudflare-hosting`, später `main`.
4. **Build command:** `node build.js`
5. **Deploy command:** Standard lassen (`npx wrangler deploy`).
6. Speichern und deployen. Die Seite liegt danach unter `https://simon-klinkertz-website.<konto>.workers.dev`.

## Vor dem Livegang

- Variable `SITE_INDEX` = `1` setzen (Workers → Einstellungen → Variablen und Geheimnisse, auch als Build-Variable). Ohne sie trägt jede Seite `noindex`, damit Suchmaschinen die Testadresse nicht aufnehmen. Mit ihr entstehen `sitemap.xml` und eine offene `robots.txt`.
- Optional `SITE_URL`, falls die Adresse nicht `https://klinkertzsimon.com` ist.
- Domain: erst nach erfolgreichem Test umstellen (siehe Chat).
