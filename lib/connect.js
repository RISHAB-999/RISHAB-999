import { C, FONT_HEAD, FONT_MONO, FONT_BODY, esc, corners, techFrame, svgOpen } from './theme.js';

export const CHANNELS = [
  { id: 'EMAIL', value: 'rishabn090@gmail.com', color: C.teal },
  { id: 'PORTFOLIO', value: 'rishab-folio.runs-on.dev', color: C.blue },
  { id: 'LINKEDIN', value: 'in/rishabnegi30', color: C.purple },
];

export function renderConnect({ sync = '' } = {}) {
  const W = 1000, H = 250;
  const f = techFrame({
    w: W, h: H, code: 'MOD-05 // UPLINK', title: "Let's talk about the next build", sync,
    glows: [{ x: 900, y: 0, r: 380, color: C.blue, o: 0.18 }, { x: 60, y: H, r: 320, color: C.orange, o: 0.1 }],
  });
  const cw = (W - 72 - 32) / 3;
  const tiles = CHANNELS.map((ch, i) => {
    const x = 36 + i * (cw + 16), y = 134;
    const bars = [6, 10, 14, 18].map((h, k) => `<rect x="${x + cw - 54 + k * 7}" y="${y + 34 - h}" width="4" height="${h}" rx="1" fill="${ch.color}" class="sig" style="animation-delay:${(i * 0.2 + k * 0.15).toFixed(2)}s"/>`).join('');
    return `
    <rect x="${x}" y="${y}" width="${cw}" height="80" rx="12" fill="${C.card}" fill-opacity=".9" stroke="${C.border}"/>
    ${corners(x + 5, y + 5, cw - 10, 70, 7, 'cb')}
    <circle cx="${x + 22}" cy="${y + 26}" r="3.5" fill="${ch.color}" class="tf-led" style="animation-delay:${i * 0.4}s"/>
    <text x="${x + 34}" y="${y + 30}" class="cid" fill="${ch.color}">CH-0${i + 1} · ${ch.id}</text>
    ${bars}
    <text x="${x + 20}" y="${y + 60}" class="cval">${esc(ch.value)}</text>`;
  }).join('');

  return `${svgOpen(W, H, 'Contact')}
  <title>Let's talk about the next build — email rishabn090@gmail.com, portfolio rishab-folio.runs-on.dev, LinkedIn in/rishabnegi30</title>
  <defs>${f.defs}</defs>
  <style>${f.css}
    .lead{font:400 14px ${FONT_BODY};fill:#ADA494}
    .cid{font:700 10.5px ${FONT_MONO};letter-spacing:.14em}
    .cval{font:600 15px ${FONT_HEAD};fill:${C.text}}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .sig{animation:sig 1.6s ease-in-out infinite}
    @keyframes sig{0%,100%{opacity:.25}50%{opacity:1}}
  </style>
  ${f.bg}
  <text x="36" y="114" class="lead">Open to thoughtful teams, ambitious products and useful engineering work. Channels below are open.</text>
  ${tiles}
</svg>`;
}
