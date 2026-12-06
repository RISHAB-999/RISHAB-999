import { C, FONT_HEAD, FONT_MONO, FONT_BODY, esc, corners } from './theme.js';
import { panelPiece, panelHeader } from './panel.js';

// Contact module = ONE panel cut into a top piece + one linked slice per channel (see lib/panel.js).
export const CHANNELS = [
  { id: 'EMAIL', file: 'connect-email.svg', value: 'rishabn090@gmail.com', href: 'mailto:rishabn090@gmail.com', action: 'SEND MAIL', color: C.teal },
  { id: 'PORTFOLIO', file: 'connect-portfolio.svg', value: 'rishab-folio.runs-on.dev', href: 'https://rishab-folio.runs-on.dev/', action: 'OPEN SITE', color: C.blue },
  { id: 'LINKEDIN', file: 'connect-linkedin.svg', value: 'in/rishabnegi30', href: 'https://www.linkedin.com/in/rishabnegi30', action: 'CONNECT', color: C.purple },
];

const PW = 999, SW = 333, TOP_H = 128, SLICE_H = 118, PH = TOP_H + SLICE_H;
const GLOWS = [{ x: 900, y: 0, r: 380, color: C.blue, o: 0.18 }, { x: 60, y: PH, r: 320, color: C.orange, o: 0.12 }];

export function renderConnect({ sync = '' } = {}) {
  const hd = panelHeader({ W: PW, code: 'MOD-05 // UPLINK', title: "Let's talk about the next build", sync });
  return panelPiece({
    PW, PH, ox: 0, oy: 0, w: PW, h: TOP_H, glows: GLOWS, label: 'Contact', title: "Let's talk about the next build",
    css: `${hd.css}\n    .lead{font:400 14px ${FONT_BODY};fill:#ADA494}`,
    body: `${hd.body}\n  <text x="36" y="114" class="lead">Open to thoughtful teams, ambitious products and useful engineering work. Channels below are open.</text>`,
  });
}

export function renderChannel(ch, i) {
  const cardW = 291, y = 8, h = 82;
  const x = [36, (PW - cardW) / 2, PW - 36 - cardW][i] - i * SW; // equal cards, none crosses a slice edge
  return panelPiece({
    PW, PH, ox: i * SW, oy: TOP_H, w: SW, h: SLICE_H, glows: GLOWS, label: `${ch.id}: ${ch.value}`, title: `${ch.id} · ${ch.value}`,
    css: `
    .cid{font:700 10.5px ${FONT_MONO};letter-spacing:.14em}
    .cval{font:600 16px ${FONT_HEAD};fill:${C.text}}
    .act{font:700 10px ${FONT_MONO};letter-spacing:.14em}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .csw{animation:csw 5s linear infinite;animation-delay:${(i * 1.2).toFixed(1)}s}
    @keyframes csw{from{transform:translateX(-160px)}to{transform:translateX(${cardW + 160}px)}}
    .ar{animation:ar 1.4s ease-in-out infinite}
    @keyframes ar{50%{transform:translateX(3px)}}`,
    body: `
  <defs><clipPath id="cc"><rect x="${x}" y="${y}" width="${cardW}" height="${h}" rx="12"/></clipPath>
  <linearGradient id="cg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ch.color}" stop-opacity="0"/><stop offset=".5" stop-color="${ch.color}" stop-opacity=".09"/><stop offset="1" stop-color="${ch.color}" stop-opacity="0"/></linearGradient></defs>
  <rect x="${x}" y="${y}" width="${cardW}" height="${h}" rx="12" fill="${C.card}" fill-opacity=".92" stroke="${C.border}"/>
  <g clip-path="url(#cc)"><rect class="csw" x="${x}" y="${y}" width="160" height="${h}" fill="url(#cg)"/></g>
  ${corners(x + 5, y + 5, cardW - 10, h - 10, 7, 'cb')}
  <circle cx="${x + 22}" cy="${y + 26}" r="3.5" fill="${ch.color}" class="p-led" style="animation-delay:${i * 0.4}s"/>
  <text x="${x + 34}" y="${y + 30}" class="cid" fill="${ch.color}">CH-0${i + 1} · ${esc(ch.id)}</text>
  <text x="${x + cardW - 36}" y="${y + 30}" text-anchor="end" class="act" fill="${ch.color}">${esc(ch.action)}</text>
  <g class="ar"><path d="M${x + cardW - 28} ${y + 22} l7 4 l-7 4" fill="none" stroke="${ch.color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>
  <text x="${x + 20}" y="${y + 62}" class="cval">${esc(ch.value)}</text>`,
  });
}
