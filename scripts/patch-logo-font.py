"""Gives AmazDooM's lower case i a square dot at the height of the other letters.

The font's i has its dot above the tops of the other letters, so "grid" in the site's title has a
dot floating over it. This redraws the i as its stem, shortened, under a square dot whose top lines
up with the other letters. It rebuilds the glyph each time, so running it again changes nothing.

Needs fontTools: `uv run --with fonttools python scripts/patch-logo-font.py`
"""

from pathlib import Path

from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

FONTS = Path(__file__).parent.parent / "src" / "site" / "fonts"

TOP = 900  # The top of the letters
WIDTH = 122  # The width of the i's stem
GAP = 26  # Between the stem and the dot, as in the original


def draw(pen, points):
    pen.moveTo(points[0])
    for point in points[1:]:
        pen.lineTo(point)
    pen.closePath()


def patch(path: Path, foot):
    font = TTFont(path)
    name = font.getBestCmap()[ord("i")]
    dot_bottom = TOP - WIDTH
    stem_top = dot_bottom - GAP
    pen = TTGlyphPen(font.getGlyphSet())
    # The stem keeps the original's slanted foot, which goes down on the left in one half and on the right in the other
    draw(pen, foot(stem_top))
    draw(pen, [(0, dot_bottom), (0, TOP), (WIDTH, TOP), (WIDTH, dot_bottom)])
    font["glyf"][name] = pen.glyph()
    font["hmtx"][name] = (font["hmtx"][name][0], 0)
    font.save(path)
    print(f"Patched the i in {path.name}")


# The feet, as in the original glyphs
patch(FONTS / "AmazDooMLeftPatched.ttf", lambda top: [(0, top), (WIDTH, top), (WIDTH, 398), (0, 309)])
patch(FONTS / "AmazDooMRightPatched.ttf", lambda top: [(WIDTH, 309), (0, 398), (0, top), (WIDTH, top)])
