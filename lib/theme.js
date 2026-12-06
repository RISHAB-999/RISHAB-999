// Shared "premium tech" look for every generated SVG.
// "Obsidian & Champagne" grading: warm near-black, champagne gold lead, platinum + copper support.
export const C = {
  bg: '#09090B',
  panel: '#0F0F12',
  card: '#131317',
  border: '#2A2620',
  text: '#F5F0E6',
  soft: '#DCD4C4',
  muted: '#948B7C',
  dim: '#575046',
  blue: '#8FA0B6',   // steel
  teal: '#D8B47C',   // champagne gold (primary accent)
  cyan: '#F4DDB0',   // pale gold highlight
  purple: '#C9CDD4', // platinum
  orange: '#C8875A', // copper
  pink: '#E2785E',   // ember (lock-on)
  empty: '#17161A',
  levels: ['#3B2F1D', '#755B33', '#B9925A', '#F4DDB0'],
  // ranked palette for languages / repo accents instead of GitHub's neon linguist colours
  lang: ['#D8B47C', '#C9CDD4', '#B0835A', '#8FA0B6', '#E8D2A8', '#7C746A', '#A6927A', '#5E6570'],
};

// Premium tone for a language name (stable across modules).
const LANG_TONE = { JavaScript: '#D8B47C', TypeScript: '#9DB0C4', Dart: '#C9CDD4', Python: '#B0835A', CSS: '#8FA0B6', HTML: '#C8875A', 'C++': '#7C746A', CMake: '#A6927A', Java: '#B0835A', Kotlin: '#C9CDD4', Swift: '#C8875A' };
export const langTone = (name, i = 0) => LANG_TONE[name] ?? C.lang[[...String(name)].reduce((a, ch) => a + ch.charCodeAt(0), i) % C.lang.length];

export const FONT_HEAD = "'Space Grotesk','Segoe UI',system-ui,-apple-system,sans-serif";
export const FONT_BODY = "Geist,'Segoe UI',system-ui,-apple-system,sans-serif";
export const FONT_MONO = "'Geist Mono','JetBrains Mono',ui-monospace,SFMono-Regular,Consolas,monospace";

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function wrap(text, maxChars, maxLines = 4) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) {
      lines.push(line.trim());
      line = w;
    } else line += ' ' + w;
  }
  if (line.trim()) lines.push(line.trim());
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].replace(/[\s,.;:—-]*\S*$/, '') + '…';
    return cut;
  }
  return lines;
}

// "07 DEC 2026 · 01:23:45 IST"
export function stamp(now = new Date(), tz = 'Asia/Kolkata', label = 'IST') {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  return `${p.day} ${p.month.toUpperCase()} ${p.year} · ${p.hour}:${p.minute}:${p.second} ${label}`;
}


// Right-aligned timestamp whose HH:MM:SS keeps ticking inside the image (GitHub can't run real code):
// every glyph sits on a fixed grid and each clock digit is a clipped strip stepped by CSS, started at
// the stamp's time with a negative animation delay. Falls back to plain text if there is no HH:MM:SS.
export function liveStamp(str, { xRight, y, cls, cw = 7.5, id = 'ls' }) {
  const m = String(str).match(/^(.*?)(\d\d):(\d\d):(\d\d)(.*)$/);
  if (!m) return { css: '', svg: `<text x="${xRight}" y="${y}" text-anchor="end" class="${cls}">${esc(str)}</text>` };
  const [, pre, H, M, S, post] = m;
  const h = +H, mi = +M, se = +S, LH = 13;
  const total = pre.length + 8 + post.length;
  let x = xRight - total * cw;
  const css = [], out = [];
  const glyph = (ch) => { if (ch !== ' ') out.push(`<text x="${x.toFixed(1)}" y="${y}" class="${cls}">${esc(ch)}</text>`); x += cw; };
  const strip = (k, vals, period, at, width = 1) => {
    const N = vals.length;
    css.push(`@keyframes ${id}${k}{to{transform:translateY(${-N * LH}px)}}`);
    out.push(`<clipPath id="${id}c${k}"><rect x="${x.toFixed(1)}" y="${y - 9}" width="${(width * cw).toFixed(1)}" height="${LH - 1}"/></clipPath>`);
    out.push(`<g clip-path="url(#${id}c${k})"><g style="animation:${id}${k} ${period}s steps(${N},end) infinite;animation-delay:-${at}s">${vals.map((v, i) => `<text x="${x.toFixed(1)}" y="${y + i * LH}" class="${cls}">${v}</text>`).join('')}</g></g>`);
    x += width * cw;
  };
  const colon = () => { out.push(`<text x="${x.toFixed(1)}" y="${y}" class="${cls} ${id}-col">:</text>`); x += cw; };
  [...pre].forEach(glyph);
  strip(0, Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')), 86400, h * 3600 + mi * 60 + se, 2);
  colon();
  strip(1, '012345'.split(''), 3600, mi * 60 + se);
  strip(2, '0123456789'.split(''), 600, (mi % 10) * 60 + se);
  colon();
  strip(3, '012345'.split(''), 60, se);
  strip(4, '0123456789'.split(''), 10, se % 10);
  [...post].forEach(glyph);
  css.push(`.${id}-col{animation:${id}Blink 1s steps(1) infinite}@keyframes ${id}Blink{50%{opacity:.35}}`);
  return { css: css.join(''), svg: out.join('') };
}

export const corners = (x, y, w, h, c = 12, cls = 'tf-brk') =>
  `<path class="${cls}" d="M${x} ${y + c}V${y}H${x + c} M${x + w - c} ${y}H${x + w}V${y + c} M${x + w} ${y + h - c}V${y + h}H${x + w - c} M${x + c} ${y + h}H${x}V${y + h - c}"/>`;

// Premium HUD module frame: gradient border, grid, glows, scan sweep, header with module id + live status.
export function techFrame({ w, h, code, title, sync, accent = C.teal, glows = [] }) {
  const glowDefs = glows
    .map((g, i) => `<radialGradient id="tg${i}" cx="${g.x}" cy="${g.y}" r="${g.r}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${g.color}" stop-opacity="${g.o}"/><stop offset="1" stop-color="${g.color}" stop-opacity="0"/></radialGradient>`)
    .join('');
  const ticks = Array.from({ length: Math.floor((w - 80) / 20) }, (_, i) => `<line x1="${40 + i * 20}" y1="${h - 8}" x2="${40 + i * 20}" y2="${h - (i % 5 ? 11 : 15)}"/>`).join('');
  const defs = `
  <clipPath id="tfClip"><rect width="${w}" height="${h}" rx="18"/></clipPath>
  <linearGradient id="tfBorder" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity=".9"/><stop offset=".45" stop-color="${C.blue}" stop-opacity=".25"/><stop offset="1" stop-color="${C.purple}" stop-opacity=".8"/></linearGradient>
  <linearGradient id="tfSweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset=".5" stop-color="${accent}" stop-opacity=".07"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></linearGradient>
  <pattern id="tfGrid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#FFFFFF" stroke-opacity=".035"/></pattern>
  <pattern id="tfScan" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#000" fill-opacity=".22"/></pattern>
  ${glowDefs}`;
  const ls = liveStamp(sync, { xRight: w - 36, y: 60, cls: 'tf-meta', id: 'tfs' });
  const css = `
    ${ls.css}
    .tf-code{font:600 11px ${FONT_MONO};fill:${accent};letter-spacing:.14em}
    .tf-title{font:700 24px ${FONT_HEAD};fill:${C.text};letter-spacing:-.2px}
    .tf-meta{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .tf-live{font:700 10.5px ${FONT_MONO};fill:${accent};letter-spacing:.14em}
    .tf-brk{fill:none;stroke:${accent};stroke-width:1.6;stroke-opacity:.9}
    .tf-ticks line{stroke:${C.dim};stroke-width:1}
    .tf-led{animation:tfLed 1.6s ease-in-out infinite}
    @keyframes tfLed{50%{opacity:.25}}
    .tf-glow{animation:tfDrift 7s ease-in-out infinite}
    @keyframes tfDrift{0%,100%{transform:translate(0,0)}25%{transform:translate(70px,18px)}50%{transform:translate(20px,40px)}75%{transform:translate(-60px,12px)}}
    .tf-sweep{animation:tfSweep 7s linear infinite}
    @keyframes tfSweep{from{transform:translateX(-400px)}to{transform:translateX(${w + 400}px)}}`;
  const bg = `
  <g clip-path="url(#tfClip)">
    <rect width="${w}" height="${h}" fill="${C.bg}"/>
    ${glows.map((_, i) => `<rect x="-120" y="-60" width="${w + 240}" height="${h + 120}" fill="url(#tg${i})" class="tf-glow" style="animation-delay:-${i * 3.5}s"/>`).join('')}
    <rect width="${w}" height="${h}" fill="url(#tfGrid)"/>
    <rect class="tf-sweep" x="0" y="0" width="400" height="${h}" fill="url(#tfSweep)"/>
    <rect width="${w}" height="${h}" fill="url(#tfScan)"/>
    <g class="tf-ticks">${ticks}</g>
  </g>
  <rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="18" fill="none" stroke="url(#tfBorder)" stroke-width="1.5"/>
  ${corners(10, 10, w - 20, h - 20, 14)}
  <text x="36" y="40" class="tf-code">${esc(code)}</text>
  <text x="36" y="70" class="tf-title">${esc(title)}</text>
  <circle class="tf-led" cx="${w - 128}" cy="36" r="3.5" fill="${accent}"/>
  <text x="${w - 118}" y="40" class="tf-live">LIVE · SYNCED</text>
  ${ls.svg}
  <line x1="36" y1="86" x2="${w - 36}" y2="86" stroke="${C.border}"/>
  <line x1="36" y1="86" x2="140" y2="86" stroke="${accent}" stroke-width="1.5"/>`;
  return { defs, css, bg };
}

export const svgOpen = (w, h, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">`;
