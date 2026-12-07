#!/usr/bin/env bash
# Renders public/og-image.png (1200x630) for link previews.
# Requires ImageMagick. Run from the repository root: bash scripts/make-og-image.sh
set -euo pipefail

OUT="public/og-image.png"
SERIF="/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_BOLD="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

PAPER="#fbfaf8"
INK="#241f1b"
MUTED="#6b625a"
OXBLOOD="#7a1f2b"
HAIR="#d8d1c7"

# Measure rendered text so nothing overlaps.
width() { convert -font "$1" -pointsize "$2" -kerning "${3:-0}" label:"$4" -format "%w" info:; }

MARK_PT=96
INIT_PT=70
MARK_W=$(width "${SERIF}" ${MARK_PT} 0 "Ubuntu")
INIT_W=$(width "${SANS}" ${INIT_PT} 11 "NEWS")
LEFT=80
INIT_X=$((LEFT + MARK_W + 26))
KICKER_W=$(width "${SANS_BOLD}" 20 3 "LIVE WORLD COVERAGE")

convert -size 1200x630 "xc:${PAPER}" \
  -fill "${OXBLOOD}" -draw "rectangle 0,0 1200,10" \
  -font "${SANS_BOLD}" -pointsize 20 -fill "${MUTED}" -kerning 3 \
  -annotate +${LEFT}+78 "LIVE WORLD COVERAGE" \
  -fill "${OXBLOOD}" -draw "circle $((LEFT + KICKER_W + 26)),71 $((LEFT + KICKER_W + 33)),71" \
  -font "${SERIF}" -pointsize ${MARK_PT} -fill "${INK}" -kerning 0 \
  -gravity northwest -annotate +${LEFT}+112 "Ubuntu" \
  -font "${SANS}" -pointsize ${INIT_PT} -fill "${OXBLOOD}" -kerning 11 \
  -gravity northwest -annotate +${INIT_X}+140 "NEWS" \
  -gravity northwest \
  -fill "${INK}" -draw "rectangle ${LEFT},250 1120,252" \
  -font "${SERIF}" -pointsize 60 -fill "${INK}" -kerning 0 \
  -annotate +${LEFT}+392 "World news, live." \
  -font "${SANS}" -pointsize 26 -fill "${MUTED}" \
  -annotate +${LEFT}+462 "Headlines, photography and video from open news indexes," \
  -annotate +${LEFT}+500 "updated continuously. Every story links to its source." \
  -fill "${HAIR}" -draw "rectangle ${LEFT},534 1120,535" \
  -font "${SANS_BOLD}" -pointsize 18 -fill "${INK}" -kerning 2 \
  -annotate +${LEFT}+556 "WORLD    POLITICS    BUSINESS    TECHNOLOGY" \
  -font "${SANS}" -pointsize 18 -fill "${MUTED}" -kerning 2 \
  -annotate +${LEFT}+588 "SCIENCE    SPORT    CULTURE    ENVIRONMENT    VIDEO" \
  -gravity northeast \
  -font "${SANS_BOLD}" -pointsize 19 -fill "${INK}" -kerning 0 \
  -annotate +${LEFT}+556 "news500.netlify.app" \
  -font "${SANS}" -pointsize 17 -fill "${MUTED}" -kerning 0 \
  -annotate +${LEFT}+588 "Open news index · licensed photography" \
  -strip -define png:compression-level=9 \
  "${OUT}"

echo "wrote ${OUT} ($(identify -format '%wx%h, %b' "${OUT}"))"
echo "wordmark: Ubuntu ${MARK_W}px wide, NEWS starts at x=${INIT_X}"
