#!/usr/bin/env bash
# Erzeugt ein Scrub-Sprite: ein Bild mit allen Standbildern eines Films (Raster),
# damit das Hover-Scrubbing sofort und flüssig läuft, ohne den Film zu laden.
#
# Nutzung:  tools/make-scrub-sprite.sh FILM.mp4 [SPALTEN] [REIHEN] [BREITE]
#           Standard: 10 × 10 = 100 Standbilder, je 320 px breit.
# Ergebnis: FILM-scrub.jpg neben dem Film. In Cargo hochladen und an der Karte
#           bzw. am Reel-Player eintragen:
#             data-scrub-sprite="LINK-ZUM-BILD"  data-scrub-grid="10x10"
# Braucht ffmpeg und ffprobe (macOS: brew install ffmpeg).
set -euo pipefail

in="${1:?Nutzung: tools/make-scrub-sprite.sh FILM.mp4 [SPALTEN] [REIHEN] [BREITE]}"
cols="${2:-10}"
rows="${3:-10}"
width="${4:-320}"
n=$((cols * rows))
out="${in%.*}-scrub.jpg"

dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$in")
# Standbild k zeigt die Mitte des k-ten Abschnitts: t = (k + 0,5) / n * Dauer
fps=$(awk -v n="$n" -v d="$dur" 'BEGIN { printf "%.6f", n / d }')
offset=$(awk -v n="$n" -v d="$dur" 'BEGIN { printf "%.6f", d / n / 2 }')

ffmpeg -v error -y -ss "$offset" -i "$in" \
  -vf "fps=${fps},scale=${width}:-2:flags=lanczos,tile=${cols}x${rows}" \
  -frames:v 1 -q:v 4 "$out"

size=$(du -k "$out" | cut -f1)
echo "Fertig: $out (${size} KB, ${n} Standbilder)"
echo "Attribute:  data-scrub-sprite=\"LINK-ZU-$(basename "$out")\" data-scrub-grid=\"${cols}x${rows}\""
