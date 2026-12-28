# Scrub-Sprites: flüssigstes Hover-Scrubbing

Ohne Sprite zieht der Browser die Standbilder beim ersten Hovern selbst aus dem Film.
Das klappt, braucht aber je nach Leitung einige Sekunden, bis das Scrubbing ganz flüssig ist,
und lädt dafür Teile des Films.

Mit Sprite ist das Scrubbing sofort flüssig: ein Bild (ca. 0,5 MB) mit 100 Standbildern,
das schon geladen wird, sobald die Karte bzw. der Player sichtbar ist.

## Sprite erzeugen

Einmal pro Film, auf dem Mac im Terminal (braucht ffmpeg: `brew install ffmpeg`):

```
tools/make-scrub-sprite.sh /Pfad/zum/Film.mp4
```

Ergebnis: `Film-scrub.jpg` neben dem Film.

## Eintragen

1. `Film-scrub.jpg` in Cargo hochladen und den Link kopieren.
2. An der Karte (Übersicht, Kategorie-Seiten) bzw. am Reel-Player ergänzen:

```html
<a class="sk-card" href="/neon-rain"
   data-scrub-src="https://…/film.mp4"
   data-scrub-sprite="https://…/Film-scrub.jpg" data-scrub-grid="10x10">
```

```html
<div class="sk-player" data-cheesy-player data-scrub data-no-fullscreen
     data-scrub-sprite="https://…/Film-scrub.jpg" data-scrub-grid="10x10"
     data-src="https://…/film.mp4"></div>
```

Ohne `data-scrub-sprite` funktioniert alles weiter wie bisher (Standbilder aus dem Film).

## Optionen

`tools/make-scrub-sprite.sh FILM.mp4 SPALTEN REIHEN BREITE`, Standard `10 10 320`.
Mehr Standbilder (z. B. `12 12`) = feiner, aber größere Datei. `data-scrub-grid` muss zu
SPALTEN × REIHEN passen.

## make-project-assets.sh (Mac)

Erzeugt pro Projekt Film, Vorschaubild und Scrub-Bild in einem Durchgang:

    tools/make-project-assets.sh MASTER SLUG TIMECODE [ZIELORDNER]
    tools/make-project-assets.sh ~/Masters/First-Speech.mov the-first-speech 00:00:42

Ergebnis (Standard: Ordner `upload/`): `films/SLUG.mp4`, `posters/SLUG.jpg`, `scrub/SLUG-scrub.jpg`.
Den ganzen Ordner `upload/` zu bunny.net hochladen, die Unterordner bleiben erhalten.
Voraussetzung: `brew install ffmpeg`. Der Master wird nicht verändert.
