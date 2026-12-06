"""Turn photos into animated, full-colour ASCII portraits (SVG) for the profile README.

Usage:
    python tools/make_portraits.py photo1.jpg photo2.jpg ...
Writes portraits/portrait-1.svg, portrait-2.svg, ... (one per photo, same order).

Each SVG: dense coloured characters (not sparse dots), a top-to-bottom "decode" reveal,
characters that keep flickering/re-decoding like the GitSkins portrait, and a scan line.
Crop boxes below are tuned for the current 4 photos; for a new photo add (left, top, width) as fractions,
or leave it out to use an automatic upper-centre crop.
"""
import random
import sys
from pathlib import Path
from xml.sax.saxutils import escape

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

COLS = 104
W, H = 432, 576            # portrait area (3:4)
BAR = 40                   # title bar height
CW = W / COLS              # cell width
ROWS = 76
LH = H / ROWS              # line height
RAMP = " .'`,:;-~^\"!il1|/\\(){}[]?tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
FONT = "'Geist Mono','JetBrains Mono',ui-monospace,SFMono-Regular,Consolas,monospace"

# (left, top, width) as fractions of the image; height = width * 4/3 (in pixels)
CROPS = {
    0: (0.10, 0.00, 0.80),
    1: (0.00, 0.10, 1.00),
    2: (0.12, 0.03, 0.76),
    3: (0.10, 0.02, 0.78),
}


def crop_box(im, idx):
    w, h = im.size
    l, t, cw = CROPS.get(idx, (0.1, 0.0, 0.8))
    cw_px = cw * w
    ch_px = min(cw_px * 4 / 3, h - t * h)
    cw_px = ch_px * 3 / 4
    return (int(l * w), int(t * h), int(l * w + cw_px), int(t * h + ch_px))


def hexc(rgb, step=20):
    r, g, b = (min(255, int(round(c / step) * step)) for c in rgb)
    return f"#{r:02X}{g:02X}{b:02X}"


def lift(rgb, lum):
    # recolour the pixel so its brightness matches the tone-mapped luminance, keeping its hue
    src = max(8, 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2])
    target = 70 + 175 * lum            # never too dark to read on the card
    k = target / src
    return tuple(min(240, int(c * k)) for c in rgb)


def build(path, idx, n_total, seed):
    rnd = random.Random(seed)
    im = Image.open(path).convert("RGB")
    im = im.crop(crop_box(im, idx))
    im = ImageOps.autocontrast(im, cutoff=1)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=120, threshold=2))
    col = im.resize((COLS, ROWS), Image.LANCZOS)
    g0 = ImageOps.grayscale(col)
    # half histogram-equalised: pulls faces out of backlit / low-key photos
    gray = Image.blend(ImageOps.autocontrast(g0, cutoff=1), ImageOps.equalize(g0), 0.5)
    gray = gray.point(lambda v: int(255 * (v / 255) ** 0.8))

    rows_svg = []
    cells = []
    for y in range(ROWS):
        runs = []  # (color, text)
        for x in range(COLS):
            lum = gray.getpixel((x, y)) / 255
            if lum < 0.07:
                ch, color = " ", None
            else:
                ch = RAMP[min(len(RAMP) - 1, int(lum * (len(RAMP) - 1)))]
                color = hexc(lift(col.getpixel((x, y)), lum))
                cells.append((x, y, lum, color))
            if runs and (runs[-1][0] == color or ch == " "):
                runs[-1][1].append(ch)
            else:
                runs.append([color, [ch]])
        ty = (y + 0.8) * LH + BAR
        spans = "".join(
            f'<tspan fill="{c or "#000"}">{escape("".join(t))}</tspan>' if c else escape("".join(t))
            for c, t in runs
        )
        rows_svg.append(
            f'<text x="0" y="{ty:.2f}" textLength="{W}" lengthAdjust="spacingAndGlyphs">{spans}</text>'
        )

    # flicker layer: random visible cells keep "re-decoding" into other glyphs
    # only mid/bright cells flicker, in their own (brightened) colour, a few in teal
    pool = [c for c in cells if c[2] > 0.25]
    flick = rnd.sample(pool, k=min(len(pool), int(len(cells) * 0.035)))
    groups = [[] for _ in range(6)]
    for i, (x, y, lum, color) in enumerate(flick):
        g = rnd.choice(RAMP[30:])
        fill = "#F4DDB0" if rnd.random() < 0.3 else "#FFFFFF"
        groups[i % 6].append(
            f'<text x="{(x + 0.5) * CW:.2f}" y="{(y + 0.8) * LH + BAR:.2f}" text-anchor="middle" fill="{fill}">{escape(g)}</text>'
        )
    flicker_svg = "".join(
        f'<g class="f" style="animation-duration:{1.1 + k * 0.37:.2f}s;animation-delay:{k * 0.29:.2f}s">{"".join(g)}</g>'
        for k, g in enumerate(groups)
    )

    total_h = H + BAR
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{total_h}" viewBox="0 0 {W} {total_h}" role="img" aria-label="Rishab Negi animated ASCII portrait">
<title>Rishab Negi — ASCII portrait {idx + 1} of {n_total}</title>
<defs>
  <clipPath id="card"><rect width="{W}" height="{total_h}" rx="18"/></clipPath>
  <linearGradient id="scan" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#D8B47C" stop-opacity="0"/><stop offset=".5" stop-color="#D8B47C" stop-opacity=".12"/><stop offset="1" stop-color="#D8B47C" stop-opacity="0"/>
  </linearGradient>
  <mask id="reveal"><rect class="rv" x="0" y="{BAR}" width="{W}" height="{H}" fill="#fff"/></mask>
</defs>
<style>
  text{{font-family:{FONT};font-size:{LH * 1.02:.2f}px;white-space:pre;font-weight:600}}
  .rv{{transform-box:fill-box;transform-origin:top;animation:rv 1.8s cubic-bezier(.3,.7,.2,1) both}}
  @keyframes rv{{from{{transform:scaleY(0)}}to{{transform:scaleY(1)}}}}
  .f{{opacity:0;animation-name:fl;animation-iteration-count:infinite;animation-timing-function:steps(1,end)}}
  @keyframes fl{{0%{{opacity:0}}40%{{opacity:1}}55%{{opacity:0}}70%{{opacity:1}}80%,100%{{opacity:0}}}}
  .scan{{animation:sc 4.2s linear infinite}}
  @keyframes sc{{from{{transform:translateY({BAR - 80}px)}}to{{transform:translateY({total_h}px)}}}}
  .lbl{{font-size:12px;font-weight:500;fill:#948B7C}}
  .live{{font-size:11px;font-weight:600;fill:#D8B47C}}
  .dot{{animation:pulse 1.4s ease-in-out infinite}}
  @keyframes pulse{{50%{{opacity:.3}}}}
</style>
<g clip-path="url(#card)">
  <rect width="{W}" height="{total_h}" fill="#0C0B0E"/>
  <rect width="{W}" height="{BAR}" fill="#131217"/>
  <text x="16" y="25" class="lbl">portrait.ascii · {idx + 1}/{n_total}</text>
  <rect x="{W - 78}" y="10" width="62" height="21" rx="10.5" fill="#D8B47C" fill-opacity=".12" stroke="#D8B47C" stroke-opacity=".5"/>
  <circle class="dot" cx="{W - 65}" cy="20.5" r="3" fill="#D8B47C"/>
  <text x="{W - 56}" y="24.5" class="live">LIVE</text>
  <g mask="url(#reveal)">
    {"".join(rows_svg)}
    {flicker_svg}
  </g>
  <rect class="scan" x="0" y="0" width="{W}" height="80" fill="url(#scan)"/>
</g>
<rect x=".5" y=".5" width="{W - 1}" height="{total_h - 1}" rx="18" fill="none" stroke="#2A2620"/>
</svg>"""


def main():
    photos = sys.argv[1:]
    if not photos:
        sys.exit(__doc__)
    out = Path(__file__).resolve().parent.parent / "portraits"
    out.mkdir(exist_ok=True)
    for i, p in enumerate(photos):
        svg = build(p, i, len(photos), seed=i + 1)
        dest = out / f"portrait-{i + 1}.svg"
        dest.write_text(svg, encoding="utf-8")
        print(f"{dest.name}: {len(svg) // 1024} KB")


if __name__ == "__main__":
    main()
