import { C, FONT_HEAD, FONT_MONO, FONT_BODY, esc, corners, techFrame, svgOpen } from './theme.js';

// GitHub renders README SVGs as flat <img>, so links inside an SVG are never clickable.
// The contact module is therefore split: one header panel + one small SVG per channel,
// each wrapped in its own <a href> in README.md.
export const CHANNELS = [
  { id: 'EMAIL', file: 'connect-email.svg', value: 'rishabn090@gmail.com', href: 'mailto:rishabn090@gmail.com', action: 'SEND MAIL', color: C.teal },
  { id: 'PORTFOLIO', file: 'connect-portfolio.svg', value: 'rishab-folio.runs-on.dev', href: 'https://rishab-folio.runs-on.dev/', action: 'OPEN SITE', color: C.blue },
  { id: 'LINKEDIN', file: 'connect-linkedin.svg', value: 'in/rishabnegi30', href: 'https://www.linkedin.com/in/rishabnegi30', action: 'CONNECT', color: C.purple },
];

// Header panel: module title + lead line.
export function renderConnect({ sync = '' } = {}) {
  const W = 1000, H = 150;
  const f = techFrame({
    w: W, h: H, code: 'MOD-05 // UPLINK', title: "Let's talk about the next build", sync,
    glows: [{ x: 900, y: 0, r: 380, color: C.blue, o: 0.18 }, { x: 60, y: H, r: 320, color: C.orange, o: 0.1 }],
  });
  return `${svgOpen(W, H, 'Contact')}
  <title>Let's talk about the next build</title>
  <defs>${f.defs}</defs>
  <style>${f.css}
    .lead{font:400 14px ${FONT_BODY};fill:#ADA494}
    .hint{font:600 10.5px ${FONT_MONO};fill:${C.teal};letter-spacing:.14em}
  </style>
  ${f.bg}
  <text x="36" y="118" class="lead">Open to thoughtful teams, ambitious products and useful engineering work.</text>
  <text x="${W - 36}" y="118" text-anchor="end" class="hint">SELECT A CHANNEL ↓</text>
</svg>`;
}

// One clickable channel tile.
export function renderChannel(ch, i) {
  const W = 328, H = 96;
  const bars = [6, 10, 14, 18].map((h, k) => `<rect x="${W - 58 + k * 7}" y="${40 - h}" width="4" height="${h}" rx="1" fill="${ch.color}" class="sig" style="animation-delay:${(i * 0.2 + k * 0.15).toFixed(2)}s"/>`).join('');
  return `${svgOpen(W, H, `${ch.id}: ${ch.value}`)}
  <title>${esc(ch.id)} · ${esc(ch.value)}</title>
  <defs>
    <clipPath id="cc"><rect width="${W}" height="${H}" rx="14"/></clipPath>
    <linearGradient id="cbd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ch.color}" stop-opacity=".7"/><stop offset=".5" stop-color="${C.border}"/><stop offset="1" stop-color="${ch.color}" stop-opacity=".35"/></linearGradient>
    <radialGradient id="cgl" cx="${W}" cy="0" r="220" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${ch.color}" stop-opacity=".16"/><stop offset="1" stop-color="${ch.color}" stop-opacity="0"/></radialGradient>
    <linearGradient id="csw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ch.color}" stop-opacity="0"/><stop offset=".5" stop-color="${ch.color}" stop-opacity=".09"/><stop offset="1" stop-color="${ch.color}" stop-opacity="0"/></linearGradient>
    <pattern id="cgr" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#FFFFFF" stroke-opacity=".03"/></pattern>
  </defs>
  <style>
    .cid{font:700 10.5px ${FONT_MONO};letter-spacing:.14em}
    .cval{font:600 16px ${FONT_HEAD};fill:${C.text}}
    .act{font:700 10px ${FONT_MONO};letter-spacing:.14em}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .sig{animation:sig 1.6s ease-in-out infinite}
    @keyframes sig{0%,100%{opacity:.25}50%{opacity:1}}
    .led{animation:led 1.6s ease-in-out infinite}
    @keyframes led{50%{opacity:.25}}
    .sw{animation:sw 5s linear infinite;animation-delay:${(i * 1.2).toFixed(1)}s}
    @keyframes sw{from{transform:translateX(-200px)}to{transform:translateX(${W + 200}px)}}
    .ar{animation:ar 1.4s ease-in-out infinite}
    @keyframes ar{50%{transform:translateX(3px)}}
  </style>
  <g clip-path="url(#cc)">
    <rect width="${W}" height="${H}" fill="${C.bg}"/>
    <rect width="${W}" height="${H}" fill="url(#cgl)"/>
    <rect width="${W}" height="${H}" fill="url(#cgr)"/>
    <rect class="sw" width="200" height="${H}" fill="url(#csw)"/>
  </g>
  <rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="14" fill="none" stroke="url(#cbd)" stroke-width="1.5"/>
  ${corners(6, 6, W - 12, H - 12, 8, 'cb')}
  <circle cx="24" cy="30" r="3.5" fill="${ch.color}" class="led" style="animation-delay:${i * 0.4}s"/>
  <text x="36" y="34" class="cid" fill="${ch.color}">CH-0${i + 1} · ${esc(ch.id)}</text>
  ${bars}
  <text x="22" y="66" class="cval">${esc(ch.value)}</text>
  <text x="${W - 40}" y="${H - 16}" text-anchor="end" class="act" fill="${ch.color}">${esc(ch.action)}</text>
  <g class="ar"><path d="M${W - 32} ${H - 24} l8 4 l-8 4" fill="none" stroke="${ch.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>`;
}
