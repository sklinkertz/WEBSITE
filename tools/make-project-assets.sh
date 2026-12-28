#!/usr/bin/env bash
# Erzeugt für EIN Projekt alle drei Dateien, die die Website braucht:
#   films/SLUG.mp4              Film   (1080p, H.264, faststart, ca. 6 Mbit/s)
#   posters/SLUG.jpg            Vorschaubild (1280 px breit, Standbild bei TIMECODE)
#   scrub/SLUG-scrub.jpg        Scrub-Bild (10 x 10 Standbilder, 320 px breit)
#
# Nutzung:  tools/make-project-assets.sh MASTER SLUG TIMECODE [ZIELORDNER]
#   MASTER      Masterdatei (.mov, .mp4, ProRes ...)
#   SLUG        Projektname wie in der Adresse, z. B. the-first-speech
#   TIMECODE    Standbild fürs Vorschaubild: Sekunden (12.5) oder MM:SS / HH:MM:SS
#   ZIELORDNER  Standard: ./upload (dort entstehen films/, posters/, scrub/)
# Beispiel: tools/make-project-assets.sh ~/Masters/First-Speech.mov the-first-speech 00:00:42
#
# Danach den Ordner ZIELORDNER komplett zu bunny.net hochladen (Ordner films, posters, scrub
# bleiben so erhalten). Braucht ffmpeg und ffprobe (macOS: brew install ffmpeg).
# Der Master wird nie verändert.
set -euo pipefail

in="${1:?Nutzung: tools/make-project-assets.sh MASTER SLUG TIMECODE [ZIELORDNER]}"
slug="${2:?SLUG fehlt, z. B. the-first-speech}"
tc="${3:?TIMECODE fehlt, z. B. 00:00:42 (Standbild fürs Vorschaubild)}"
dest="${4:-upload}"

[ -f "$in" ] || { echo "Datei nicht gefunden: $in" >&2; exit 1; }
case "$slug" in *[!a-z0-9-]*|"") echo "SLUG nur aus a-z, 0-9 und - (z. B. the-first-speech)" >&2; exit 1;; esac
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "ffmpeg fehlt: brew install ffmpeg" >&2; exit 1; }

mkdir -p "$dest/films" "$dest/posters" "$dest/scrub"
film="$dest/films/$slug.mp4"
poster="$dest/posters/$slug.jpg"
sprite="$dest/scrub/$slug-scrub.jpg"

# Bildrate -> Keyframe alle 2 Sekunden (wichtig fürs schnelle Springen im Film)
rate=$(ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of default=noprint_wrappers=1:nokey=1 "$in")
fps=$(awk -v r="$rate" 'BEGIN { split(r, a, "/"); f = (a[2] ? a[1] / a[2] : a[1]); printf "%.3f", f }')
gop=$(awk -v f="$fps" 'BEGIN { printf "%d", f * 2 + 0.5 }')

echo "1/3 Film ($fps fps, Keyframe alle $gop Bilder) ..."
# Nie hochskalieren: ein 720p-Master bleibt 720p. Tonspur optional.
ffmpeg -v error -stats -y -i "$in" -map 0:v:0 -map "0:a:0?" \
  -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p \
  -vf "scale='min(1920,iw)':-2:flags=lanczos" \
  -crf 20 -maxrate 8M -bufsize 12M -g "$gop" -keyint_min "$gop" -sc_threshold 0 \
  -c:a aac -b:a 160k -movflags +faststart "$film"

echo "2/3 Vorschaubild bei $tc ..."
ffmpeg -v error -y -ss "$tc" -i "$in" -frames:v 1 \
  -vf "scale=1280:-2:flags=lanczos" -q:v 3 "$poster"

echo "3/3 Scrub-Bild (10 x 10) ..."
dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$film")
sfps=$(awk -v d="$dur" 'BEGIN { printf "%.6f", 100 / d }')
off=$(awk -v d="$dur" 'BEGIN { printf "%.6f", d / 100 / 2 }')
ffmpeg -v error -y -ss "$off" -i "$film" \
  -vf "fps=${sfps},scale=320:-2:flags=lanczos,tile=10x10" -frames:v 1 -q:v 4 "$sprite"

kb() { du -k "$1" | cut -f1; }
echo
echo "Fertig für $slug:"
echo "  $film     $(kb "$film") KB   (ca. $(awk -v s="$(kb "$film")" -v d="$dur" 'BEGIN { printf "%.1f", s * 8 / 1000 / d }') Mbit/s)"
echo "  $poster   $(kb "$poster") KB"
echo "  $sprite   $(kb "$sprite") KB"
