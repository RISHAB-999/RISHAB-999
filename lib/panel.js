import { C, FONT_HEAD, FONT_MONO, esc, corners, svgOpen, liveStamp } from './theme.js';

// "Sliced panel": GitHub shows README SVGs as flat <img>, so a link can only wrap a WHOLE image.
// To have several clickable areas inside one module, the module is drawn as one big panel (PW x PH)
// and cut into pieces. Every piece draws the full panel decoration shifted by (-ox, -oy), so its
// own viewport shows exactly its part, and the pieces join edge to edge in the README
// (same scale, align="top", no whitespace between the <img> tags).

const R = 18;

export function panelPiece({ PW, PH, ox, oy, w, h, accent = C.teal, glows = [], label, title = '', css = '', body = '' }) {
  const ticks = [];
  for (let gx = 40, k = 0; gx <= PW - 40; gx += 20, k++) {
    if (gx < ox - 2 || gx > ox + w + 2) continue; // only the ones visible in this piece
    ticks.push(`<line x1="${gx}" y1="${PH - 8}" x2="${gx}" y2="${PH - (k % 5 ? 11 : 15)}"/>`);
  }
  const glowDefs = glows.map((g, i) => `<radialGradient id="pg${i}" cx="${g.x}" cy="${g.y}" r="${g.r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${g.color}" stop-opacity="${g.o}"/><stop offset="1" stop-color="${g.color}" stop-opacity="0"/></radialGradient>`).join('');
  return `${svgOpen(w, h, label)}
  <title>${esc(title || label)}</title>
  <defs>
    <clipPath id="pclip"><rect width="${PW}" height="${PH}" rx="${R}"/></clipPath>
    <pattern id="pgrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#FFFFFF" stroke-opacity=".035"/></pattern>
    <pattern id="pscan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" fill-opacity=".22"/></pattern>
    <linearGradient id="psw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset=".5" stop-color="${accent}" stop-opacity=".07"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
    ${glowDefs}
  </defs>
  <style>
    .p-brk{fill:none;stroke:${accent};stroke-width:1.6;stroke-opacity:.9}
    .p-ticks line{stroke:${C.dim};stroke-width:1}
    .p-sw{animation:pSw 7s linear infinite}
    @keyframes pSw{from{transform:translateX(-400px)}to{transform:translateX(${PW + 400}px)}}
    .p-glow{animation:pDrift 7s ease-in-out infinite}
    @keyframes pDrift{0%,100%{transform:translate(0,0)}25%{transform:translate(70px,18px)}50%{transform:translate(20px,40px)}75%{transform:translate(-60px,12px)}}
    .p-led{animation:pLed 1.6s ease-in-out infinite}
    @keyframes pLed{50%{opacity:.25}}
    ${css}
  </style>
  <g transform="translate(${-ox} ${-oy})">
    <g clip-path="url(#pclip)">
      <rect width="${PW}" height="${PH}" fill="${C.bg}"/>
      ${glows.map((_, i) => `<rect x="-120" y="-60" width="${PW + 240}" height="${PH + 120}" fill="url(#pg${i})" class="p-glow" style="animation-delay:-${i * 3.5}s"/>`).join('')}
      <rect width="${PW}" height="${PH}" fill="url(#pgrid)"/>
      <rect class="p-sw" width="400" height="${PH}" fill="url(#psw)"/>
      <rect width="${PW}" height="${PH}" fill="url(#pscan)"/>
      <g class="p-ticks">${ticks.join('')}</g>
    </g>
    <rect x=".75" y=".75" width="${PW - 1.5}" height="${PH - 1.5}" rx="${R}" fill="none" stroke="${accent}" stroke-opacity=".5" stroke-width="1.5"/>
    ${corners(10, 10, PW - 20, PH - 20, 14, 'p-brk')}
  </g>
  ${body}
</svg>`;
}

// Standard module header (code, title, live status, sync time, divider) for the top piece.
export function panelHeader({ W, code, title, sync, accent = C.teal }) {
  const ls = liveStamp(sync, { xRight: W - 36, y: 60, cls: 'p-meta', id: 'phs' });
  return {
    css: `
    .p-code{font:600 11px ${FONT_MONO};fill:${accent};letter-spacing:.14em}
    .p-title{font:700 24px ${FONT_HEAD};fill:${C.text};letter-spacing:-.2px}
    .p-meta{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .p-live{font:700 10.5px ${FONT_MONO};fill:${accent};letter-spacing:.14em}
    ${ls.css}`,
    body: `
  <text x="36" y="40" class="p-code">${esc(code)}</text>
  <text x="36" y="70" class="p-title">${esc(title)}</text>
  <circle class="p-led" cx="${W - 128}" cy="36" r="3.5" fill="${accent}"/>
  <text x="${W - 118}" y="40" class="p-live">LIVE · SYNCED</text>
  ${ls.svg}
  <line x1="36" y1="86" x2="${W - 36}" y2="86" stroke="${C.border}"/>
  <line x1="36" y1="86" x2="140" y2="86" stroke="${accent}" stroke-width="1.5"/>`,
  };
}
