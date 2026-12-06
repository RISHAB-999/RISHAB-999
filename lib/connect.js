import { C, FONT_HEAD, FONT_MONO, FONT_BODY, esc, corners, svgOpen } from './theme.js';

// GitHub renders README SVGs as flat <img>, so links inside an SVG are never clickable.
// The contact module is therefore ONE panel cut into 4 pieces that join seamlessly in README.md:
//   connect.svg (top: title, 999 wide)  +  3 channel slices (333 wide each), each wrapped in its own <a href>.
// README shows them at 99% / 33% width with align="top", so they line up edge to edge with no gaps.
export const CHANNELS = [
  { id: 'EMAIL', file: 'connect-email.svg', value: 'rishabn090@gmail.com', href: 'mailto:rishabn090@gmail.com', action: 'SEND MAIL', color: C.teal },
  { id: 'PORTFOLIO', file: 'connect-portfolio.svg', value: 'rishab-folio.runs-on.dev', href: 'https://rishab-folio.runs-on.dev/', action: 'OPEN SITE', color: C.blue },
  { id: 'LINKEDIN', file: 'connect-linkedin.svg', value: 'in/rishabnegi30', href: 'https://www.linkedin.com/in/rishabnegi30', action: 'CONNECT', color: C.purple },
];

const PW = 999;   // full panel width
const SW = 333;   // slice width
const TOP_H = 128;
const SLICE_H = 118;
const R = 18;     // outer corner radius
const EDGE = `stroke="${C.teal}" stroke-opacity=".5" stroke-width="1.5" fill="none"`;

// shared background layers, positioned in panel coordinates so slices continue each other exactly
function panelBg(w, h, ox, oy, extra = '') {
  return `
  <defs>
    <pattern id="pg" x="${-ox % 24}" y="${-oy % 24}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#FFFFFF" stroke-opacity=".035"/></pattern>
    <pattern id="ps" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" fill-opacity=".22"/></pattern>
    <radialGradient id="g1" cx="${900 - ox}" cy="${-oy}" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.blue}" stop-opacity=".18"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="${60 - ox}" cy="${TOP_H + SLICE_H - oy}" r="320" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.orange}" stop-opacity=".12"/><stop offset="1" stop-color="${C.orange}" stop-opacity="0"/></radialGradient>
    ${extra}
  </defs>
  <rect width="${w}" height="${h}" fill="${C.bg}"/>
  <rect width="${w}" height="${h}" fill="url(#g1)"/>
  <rect width="${w}" height="${h}" fill="url(#g2)"/>
  <rect width="${w}" height="${h}" fill="url(#pg)"/>`;
}

// Top piece: title, live status, lead line. Open at the bottom so the slices continue the frame.
export function renderConnect({ sync = '' } = {}) {
  const W = PW, H = TOP_H;
  const clip = `M0 ${H}V${R}A${R} ${R} 0 0 1 ${R} 0H${W - R}A${R} ${R} 0 0 1 ${W} ${R}V${H}Z`;
  return `${svgOpen(W, H, 'Contact')}
  <title>Let's talk about the next build</title>
  <clipPath id="cl"><path d="${clip}"/></clipPath>
  <style>
    .code{font:600 11px ${FONT_MONO};fill:${C.teal};letter-spacing:.14em}
    .title{font:700 24px ${FONT_HEAD};fill:${C.text};letter-spacing:-.2px}
    .meta{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .live{font:700 10.5px ${FONT_MONO};fill:${C.teal};letter-spacing:.14em}
    .lead{font:400 14px ${FONT_BODY};fill:#ADA494}
    .brk{fill:none;stroke:${C.teal};stroke-width:1.6;stroke-opacity:.9}
    .led{animation:led 1.6s ease-in-out infinite}
    @keyframes led{50%{opacity:.25}}
    .sw{animation:sw 7s linear infinite}
    @keyframes sw{from{transform:translateX(-400px)}to{transform:translateX(${W + 400}px)}}
  </style>
  <g clip-path="url(#cl)">
    ${panelBg(W, H, 0, 0, `<linearGradient id="swg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${C.teal}" stop-opacity="0"/><stop offset=".5" stop-color="${C.teal}" stop-opacity=".07"/><stop offset="1" stop-color="${C.teal}" stop-opacity="0"/></linearGradient>`)}
    <rect class="sw" width="400" height="${H}" fill="url(#swg)"/>
    <rect width="${W}" height="${H}" fill="url(#ps)"/>
  </g>
  <path d="M.75 ${H}V${R}A${R - 0.75} ${R - 0.75} 0 0 1 ${R} .75H${W - R}A${R - 0.75} ${R - 0.75} 0 0 1 ${W - 0.75} ${R}V${H}" ${EDGE}/>
  <path class="brk" d="M10 24V10H24 M${W - 24} 10H${W - 10}V24"/>
  <text x="36" y="40" class="code">MOD-05 // UPLINK</text>
  <text x="36" y="70" class="title">Let's talk about the next build</text>
  <circle class="led" cx="${W - 128}" cy="36" r="3.5" fill="${C.teal}"/>
  <text x="${W - 118}" y="40" class="live">LIVE · SYNCED</text>
  <text x="${W - 36}" y="60" text-anchor="end" class="meta">${esc(sync)}</text>
  <line x1="36" y1="86" x2="${W - 36}" y2="86" stroke="${C.border}"/>
  <line x1="36" y1="86" x2="140" y2="86" stroke="${C.teal}" stroke-width="1.5"/>
  <text x="36" y="114" class="lead">Open to thoughtful teams, ambitious products and useful engineering work. Channels below are open.</text>
</svg>`;
}

// One clickable slice of the bottom of the panel, holding one channel card.
export function renderChannel(ch, i) {
  const W = SW, H = SLICE_H, ox = i * SW, oy = TOP_H;
  const first = i === 0, last = i === CHANNELS.length - 1;
  // card geometry in panel coordinates (equal cards, none crosses a slice edge)
  const cardW = 291, cardY = 8, cardH = 82;
  const cardX = [36, (PW - cardW) / 2, PW - 36 - cardW][i] - ox;

  // outer frame: sides only on the end slices, bottom everywhere, rounded bottom corners on the ends
  let clip, edge;
  if (first) {
    clip = `M0 0H${W}V${H}H${R}A${R} ${R} 0 0 1 0 ${H - R}Z`;
    edge = `M.75 0V${H - R}A${R - 0.75} ${R - 0.75} 0 0 0 ${R} ${H - 0.75}H${W}`;
  } else if (last) {
    clip = `M0 0H${W}V${H - R}A${R} ${R} 0 0 1 ${W - R} ${H}H0Z`;
    edge = `M0 ${H - 0.75}H${W - R}A${R - 0.75} ${R - 0.75} 0 0 0 ${W - 0.75} ${H - R}V0`;
  } else {
    clip = `M0 0H${W}V${H}H0Z`;
    edge = `M0 ${H - 0.75}H${W}`;
  }
  const brk = first ? `<path class="brk" d="M10 ${H - 24}V${H - 10}H24"/>` : last ? `<path class="brk" d="M${W - 24} ${H - 10}H${W - 10}V${H - 24}"/>` : '';
  const ticks = [];
  for (let gx = 40; gx < PW - 40; gx += 20) {
    const lx = gx - ox;
    if (lx < 0 || lx > W) continue;
    const k = (gx - 40) / 20;
    ticks.push(`<line x1="${lx}" y1="${H - 8}" x2="${lx}" y2="${H - (k % 5 ? 11 : 15)}"/>`);
  }

  return `${svgOpen(W, H, `${ch.id}: ${ch.value}`)}
  <title>${esc(ch.id)} · ${esc(ch.value)}</title>
  <clipPath id="cl"><path d="${clip}"/></clipPath>
  <style>
    .cid{font:700 10.5px ${FONT_MONO};letter-spacing:.14em}
    .cval{font:600 16px ${FONT_HEAD};fill:${C.text}}
    .act{font:700 10px ${FONT_MONO};letter-spacing:.14em}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .brk{fill:none;stroke:${C.teal};stroke-width:1.6;stroke-opacity:.9}
    .tk line{stroke:${C.dim};stroke-width:1}
    .led{animation:led 1.6s ease-in-out infinite}
    @keyframes led{50%{opacity:.25}}
    .csw{animation:csw 5s linear infinite;animation-delay:${(i * 1.2).toFixed(1)}s}
    @keyframes csw{from{transform:translateX(-160px)}to{transform:translateX(${cardW + 160}px)}}
    .ar{animation:ar 1.4s ease-in-out infinite}
    @keyframes ar{50%{transform:translateX(3px)}}
  </style>
  <g clip-path="url(#cl)">
    ${panelBg(W, H, ox, oy, `<linearGradient id="cg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ch.color}" stop-opacity="0"/><stop offset=".5" stop-color="${ch.color}" stop-opacity=".09"/><stop offset="1" stop-color="${ch.color}" stop-opacity="0"/></linearGradient><clipPath id="cc"><rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="12"/></clipPath>`)}
    <rect width="${W}" height="${H}" fill="url(#ps)"/>
    <g class="tk">${ticks.join('')}</g>
  </g>
  <path d="${edge}" ${EDGE}/>
  ${brk}
  <rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="12" fill="${C.card}" fill-opacity=".92" stroke="${C.border}"/>
  <g clip-path="url(#cc)"><rect class="csw" x="${cardX}" y="${cardY}" width="160" height="${cardH}" fill="url(#cg)"/></g>
  ${corners(cardX + 5, cardY + 5, cardW - 10, cardH - 10, 7, 'cb')}
  <circle cx="${cardX + 22}" cy="${cardY + 26}" r="3.5" fill="${ch.color}" class="led" style="animation-delay:${i * 0.4}s"/>
  <text x="${cardX + 34}" y="${cardY + 30}" class="cid" fill="${ch.color}">CH-0${i + 1} · ${esc(ch.id)}</text>
  <text x="${cardX + 20}" y="${cardY + 62}" class="cval">${esc(ch.value)}</text>
  <text x="${cardX + cardW - 36}" y="${cardY + 30}" text-anchor="end" class="act" fill="${ch.color}">${esc(ch.action)}</text>
  <g class="ar"><path d="M${cardX + cardW - 28} ${cardY + 22} l7 4 l-7 4" fill="none" stroke="${ch.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>`;
}
