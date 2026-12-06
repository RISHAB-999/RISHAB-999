import { FONT_HEAD, FONT_BODY, FONT_MONO, esc } from './theme.js';

// Tech-style hero whose sky follows the clock in YOUR timezone:
// night → dawn → sunrise → morning → noon → afternoon → golden hour → sunset → dusk → night.
// The sun (or moon) rises on the left, peaks overhead and sets on the right in real time.
export const OWNER_TZ = 'Asia/Kolkata';
export const OWNER_TZ_LABEL = 'IST';
export const OWNER_PLACE = 'DELHI, INDIA'; // shown on the hero; the clock itself uses the official zone id OWNER_TZ

// hour → [sky top, sky at horizon, ground tint]
const SKY = [
  [0, '#050509', '#12121C', '#060608'],
  [4.5, '#07070D', '#1C1A26', '#070709'],
  [5.75, '#1B1A2C', '#6E4E52', '#0C0A0C'],
  [6.5, '#33405A', '#D49A6A', '#120E0E'],
  [8, '#4A6A8C', '#CFC6B4', '#0E1014'],
  [12, '#3E6488', '#B8C6CF', '#0E1116'],
  [15.5, '#46688A', '#CCC2AE', '#0E1014'],
  [17.4, '#3F4560', '#D99A62', '#130E0C'],
  [18.5, '#2A2236', '#B9604A', '#100A0A'],
  [19.6, '#131220', '#4A3542', '#08080A'],
  [21, '#07070D', '#15141E', '#060608'],
  [24, '#050509', '#12121C', '#060608'],
];

const PHASES = [
  [5, 'NIGHT'], [6.5, 'DAWN'], [8, 'SUNRISE'], [11.5, 'MORNING'], [14, 'NOON'],
  [17, 'AFTERNOON'], [18.5, 'GOLDEN HOUR'], [19.5, 'SUNSET'], [21, 'DUSK'], [24, 'NIGHT'],
];

const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex2(a).map((v, i) => Math.round(v + (hex2(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');

function skyAt(h) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, ...c0] = SKY[i];
    const [h1, ...c1] = SKY[i + 1];
    if (h >= h0 && h <= h1) {
      const t = (h - h0) / (h1 - h0);
      return c0.map((c, k) => mix(c, c1[k], t));
    }
  }
  return SKY[0].slice(1);
}

export function localClock(now, tz) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short', day: '2-digit', month: 'short' })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  );
  const hour = Number(parts.hour) + Number(parts.minute) / 60;
  return { hour, hhmm: `${parts.hour}:${parts.minute}`, h: +parts.hour, m: +parts.minute, s: +parts.second, date: `${parts.weekday} ${parts.day} ${parts.month}` };
}

// A clock that keeps ticking in the image: each digit is a clipped strip of glyphs stepped by CSS,
// started from the build time via negative animation delays (GitHub can't run real code in a README).
function tickingClock(x, y, { h, m, s }, suffix) {
  const cw = 7.4, LH = 14;
  const cols = [
    { vals: Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')), period: 86400, at: h * 3600 + m * 60 + s, w: 2 },
    { fixed: ':' },
    { vals: '012345'.split(''), period: 3600, at: m * 60 + s },
    { vals: '0123456789'.split(''), period: 600, at: (m % 10) * 60 + s },
    { fixed: ':' },
    { vals: '012345'.split(''), period: 60, at: s },
    { vals: '0123456789'.split(''), period: 10, at: s % 10 },
  ];
  let cx = x;
  const css = [], els = [];
  cols.forEach((c, k) => {
    const w = (c.w || 1) * cw;
    if (c.fixed) els.push(`<text x="${cx.toFixed(1)}" y="${y}" class="h-clk h-colon">${c.fixed}</text>`);
    else {
      const N = c.vals.length;
      css.push(`@keyframes hck${k}{to{transform:translateY(${-N * LH}px)}}`);
      els.push(`<g clip-path="url(#hClk${k})"><g style="animation:hck${k} ${c.period}s steps(${N},end) infinite;animation-delay:-${c.at}s">${c.vals.map((v, i) => `<text x="${cx.toFixed(1)}" y="${y + i * LH}" class="h-clk">${v}</text>`).join('')}</g></g>`);
      els.push(`<clipPath id="hClk${k}"><rect x="${cx.toFixed(1)}" y="${y - 10}" width="${w.toFixed(1)}" height="${LH - 1}"/></clipPath>`);
    }
    cx += w;
  });
  els.push(`<text x="${(cx + 5).toFixed(1)}" y="${y}" class="h-clk">${suffix}</text>`);
  return { css: css.join(' ') + ' .h-colon{animation:hBlink 1s steps(1) infinite} @keyframes hBlink{50%{opacity:.35}}', svg: els.join('') };
}

// Embed a portrait SVG inside the hero, scoping its CSS so it can't restyle the hero.
function embedPortrait(svg, x, y, w, h) {
  if (!svg) return '';
  return svg
    .replace(/<svg [^>]*?viewBox="([^"]+)"[^>]*>/, (_m, vb) => `<svg id="pt" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}">`)
    .replace(/\btext\{/g, '#pt text{')
    .replace(/<title>[\s\S]*?<\/title>/, '');
}

export function renderHero({ now = new Date(), tz = OWNER_TZ, tzLabel = OWNER_TZ_LABEL, place = OWNER_PLACE, portraitSvg = '' } = {}) {
  const W = 1000, H = 460, HZ = 352; // horizon y
  const clockParts = localClock(now, tz);
  const { hour, hhmm, date } = clockParts;
  const clk = tickingClock(148, 364, clockParts, esc(tzLabel));
  const [top, horizon, ground] = skyAt(hour);
  const phase = PHASES.find(([h]) => hour < h)?.[1] ?? 'NIGHT';

  // sun 06:00 → 18:00, moon 18:00 → 06:00 on the same arc
  const isDay = hour >= 6 && hour < 18;
  const t = isDay ? (hour - 6) / 12 : (((hour - 18) + 24) % 24) / 12;
  const bx = 70 + t * 860;
  const by = HZ - Math.sin(Math.PI * t) * 290;
  const elev = Math.round(Math.sin(Math.PI * t) * 90);
  // how dark it is (0 = full day, 1 = night): drives stars + window lights
  const dark = hour < 5 || hour >= 20.5 ? 1 : hour < 7 ? (7 - hour) / 2 : hour > 18 ? (hour - 18) / 2.5 : 0;

  // deterministic stars
  let s = 42; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const stars = Array.from({ length: 90 }, (_, i) =>
    `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * (HZ - 40)).toFixed(1)}" r="${(0.5 + r() * 1.1).toFixed(2)}" fill="#fff" class="h-tw" style="animation-delay:${(r() * 3).toFixed(2)}s;opacity:${(0.35 + r() * 0.65).toFixed(2)}"/>`
  ).join('');

  // skyline of server towers / buildings with window lights
  let bxPos = 0; const towers = [];
  while (bxPos < W) {
    const w = 26 + Math.floor(r() * 46); const h = 18 + Math.floor(r() * 64);
    towers.push(`<rect x="${bxPos}" y="${HZ - h}" width="${w}" height="${h}" fill="#060608"/>`);
    for (let wy = HZ - h + 6; wy < HZ - 4; wy += 7) for (let wx = bxPos + 4; wx < bxPos + w - 4; wx += 6)
      if (r() > 0.72) towers.push(`<rect x="${wx}" y="${wy}" width="2.5" height="2.5" fill="${r() > 0.5 ? '#E9C98F' : '#F4DDB0'}" opacity="${(dark * 0.9).toFixed(2)}"${r() > 0.8 ? ` class="h-win" style="animation-delay:${(r() * 4).toFixed(2)}s"` : ''}/>`);
    bxPos += w + 2;
  }

  // perspective grid floor (vanishing point at centre of horizon)
  const floor = [];
  for (let i = -20; i <= 20; i++) floor.push(`<line x1="${500 + i * 14}" y1="${HZ}" x2="${500 + i * 90}" y2="${H}"/>`);
  // horizontal floor lines scroll toward the viewer (accelerating, like flying over the grid)
  const FL = 8, FD = 2.8;
  for (let k = 0; k < FL; k++) floor.push(`<line x1="0" y1="${HZ}" x2="${W}" y2="${HZ}" class="h-fl" style="animation-delay:-${((k / FL) * FD).toFixed(2)}s"/>`);
  // data pulses racing out of the vanishing point along the floor rays
  const pulseCss = [];
  const pulses = [-14, -9, -5, -2, 3, 6, 10, 15].map((i, k) => {
    const dx = i * 76, dy = H - HZ;
    pulseCss.push(`@keyframes hp${k}{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(${dx}px,${dy}px);opacity:0}}`);
    return `<circle cx="${500 + i * 14}" cy="${HZ}" r="2.2" fill="#F4DDB0" class="h-pk" style="animation-name:hp${k};animation-duration:${(2.2 + (k % 3) * 0.7).toFixed(1)}s;animation-delay:${(k * 0.55).toFixed(2)}s"/>`;
  }).join('');
  const light = 1 - dark;
  // drifting clouds (daylight) — soft, blurred
  const clouds = [[120, 70, 1.0, 70], [520, 40, 0.8, 95], [820, 110, 1.2, 80]].map(([cx, cy, sc, dur], k) =>
    `<g class="h-cloud" style="animation-duration:${dur}s;animation-delay:-${k * 23}s"><g transform="translate(${cx} ${cy}) scale(${sc})" filter="url(#hBlur)" fill="#FFFFFF" fill-opacity=".55"><ellipse cx="0" cy="10" rx="70" ry="16"/><ellipse cx="-24" cy="2" rx="30" ry="18"/><ellipse cx="18" cy="-2" rx="36" ry="22"/></g></g>`
  ).join('');
  // shooting stars (night)
  const meteors = [[180, 40, 9], [560, 20, 13], [760, 70, 17]].map(([mx, my, dur], k) =>
    `<g class="h-met" style="animation-duration:${dur}s;animation-delay:${k * 3.3}s"><line x1="${mx}" y1="${my}" x2="${mx - 70}" y2="${my - 26}" stroke="url(#hMet)" stroke-width="1.6"/></g>`
  ).join('');
  // aircraft crossing the sky with nav lights
  const plane = `<g class="h-plane"><circle cx="0" cy="54" r="1.6" fill="#FF5F57" class="h-nav"/><circle cx="9" cy="54" r="1.6" fill="#FFFFFF" class="h-nav" style="animation-delay:.5s"/><line x1="-2" y1="54" x2="11" y2="54" stroke="#DCD4C4" stroke-opacity=".5"/></g>`;
  // slowly rotating sun corona
  const rays = isDay ? `<g class="h-rays" style="transform-origin:${bx}px ${by}px">${Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return `<line x1="${(bx + Math.cos(a) * 42).toFixed(1)}" y1="${(by + Math.sin(a) * 42).toFixed(1)}" x2="${(bx + Math.cos(a) * (k % 2 ? 62 : 78)).toFixed(1)}" y2="${(by + Math.sin(a) * (k % 2 ? 62 : 78)).toFixed(1)}"/>`; }).join('')}</g>` : '';

  const body = isDay
    ? `<circle cx="${bx}" cy="${by}" r="190" fill="url(#hSunGlow)"/><circle cx="${bx}" cy="${by}" r="30" fill="#FFE7A3"/><circle cx="${bx}" cy="${by}" r="30" fill="none" stroke="#FFF6D6" stroke-opacity=".6" class="h-pulse"/>`
    : `<circle cx="${bx}" cy="${by}" r="90" fill="url(#hMoonGlow)"/><circle cx="${bx}" cy="${by}" r="22" fill="#EEE9DF"/><circle cx="${bx + 9}" cy="${by - 6}" r="19" fill="${mix(top, horizon, Math.max(0, (by - 40) / (HZ - 40)) * 0.6)}"/>`;

  const dayPct = (hour / 24) * 100;
  const cornerPaths = (x, y, w, h, c = 14) =>
    `<path d="M${x} ${y + c}V${y}H${x + c} M${x + w - c} ${y}H${x + w}V${y + c} M${x + w} ${y + h - c}V${y + h}H${x + w - c} M${x + c} ${y + h}H${x}V${y + h - c}" class="h-brk"/>`;

  const PX = 662, PY = 26, PW = 270, PH = Math.round(270 * 616 / 432);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rishab Negi, Frontend and Full-Stack Engineer">
<title>Rishab Negi — Frontend &amp; Full-Stack Engineer. ${hhmm} ${tzLabel}, ${phase.toLowerCase()}.</title>
<defs>
  <clipPath id="hClip"><rect width="${W}" height="${H}" rx="20"/></clipPath>
  <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${horizon}"/></linearGradient>
  <linearGradient id="hGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ground}"/><stop offset="1" stop-color="#030304"/></linearGradient>
  <radialGradient id="hSunGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset=".35" stop-color="#FFB25E" stop-opacity=".3"/><stop offset="1" stop-color="#FF8A3D" stop-opacity="0"/></radialGradient>
  <radialGradient id="hMoonGlow"><stop offset="0" stop-color="#E6E0D2" stop-opacity=".35"/><stop offset="1" stop-color="#E6E0D2" stop-opacity="0"/></radialGradient>
  <pattern id="hGrid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#FFFFFF" stroke-opacity=".05"/></pattern>
  <pattern id="hScan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" fill-opacity=".18"/></pattern>
  <filter id="hBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <linearGradient id="hMet" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
</defs>
<style>
  .h-mono{font-family:${FONT_MONO}}
  .h-k{font:600 12px ${FONT_MONO};fill:#D8B47C;letter-spacing:.06em}
  .h-name{font:700 60px ${FONT_HEAD};fill:#F7F2E8;letter-spacing:-1px}
  .h-role{font:500 22px ${FONT_HEAD};fill:#DCD4C4}
  .h-bio{font:400 14.5px ${FONT_BODY};fill:#ADA494}
  .h-chip{font:600 12px ${FONT_MONO};fill:#E6DFD2}
  .h-hud{font:500 11px ${FONT_MONO};fill:#948B7C;letter-spacing:.08em}
  .h-hudv{font:600 11px ${FONT_MONO};fill:#F5F0E6;letter-spacing:.08em}
  .h-clk{font:600 11px ${FONT_MONO};fill:#F5F0E6}
  ${clk.css}
  .h-brk{fill:none;stroke:#D8B47C;stroke-width:2;stroke-opacity:.85}
  .h-caret{animation:hBlink 1s steps(1) infinite}
  @keyframes hBlink{50%{opacity:0}}
  .h-tw{animation:hTw 3s ease-in-out infinite}
  @keyframes hTw{50%{opacity:.15}}
  .h-pulse{transform-box:fill-box;transform-origin:center;animation:hPulse 3s ease-out infinite}
  @keyframes hPulse{from{transform:scale(1);opacity:.8}to{transform:scale(2.4);opacity:0}}
  .h-floor line{stroke:#D8B47C;stroke-opacity:.22}
  .h-sweep{animation:hSweep 6s linear infinite}
  @keyframes hSweep{from{transform:translateX(-200px)}to{transform:translateX(${W + 200}px)}}
  .h-fl{stroke:#D8B47C;stroke-opacity:.35;animation:hFl ${FD}s cubic-bezier(.55,0,1,.45) infinite}
  @keyframes hFl{from{transform:translateY(0);opacity:0}20%{opacity:1}to{transform:translateY(${H - HZ}px);opacity:1}}
  .h-pk{opacity:0;animation-iteration-count:infinite;animation-timing-function:cubic-bezier(.5,0,1,.6)}
  ${pulseCss.join(' ')}
  .h-win{animation:hWin 4s steps(1) infinite}
  @keyframes hWin{0%,70%{opacity:${(dark * 0.9).toFixed(2)}}71%,85%{opacity:0}}
  .h-cloud{animation-name:hCloud;animation-timing-function:linear;animation-iteration-count:infinite}
  @keyframes hCloud{from{transform:translateX(-${W}px)}to{transform:translateX(${W}px)}}
  .h-met{opacity:0;animation-name:hMet;animation-iteration-count:infinite;animation-timing-function:ease-out}
  @keyframes hMet{0%{opacity:0;transform:translate(0,0)}2%{opacity:1}9%{opacity:0;transform:translate(-220px,-80px) scale(1)}100%{opacity:0;transform:translate(-220px,-80px)}}
  .h-plane{animation:hPlane 46s linear infinite}
  @keyframes hPlane{from{transform:translate(-40px,30px)}to{transform:translate(${W + 40}px,-10px)}}
  .h-nav{animation:hBlink 1.2s steps(1) infinite}
  .h-rays line{stroke:#FFE7A3;stroke-opacity:.55;stroke-width:2;stroke-linecap:round}
  .h-rays{animation:hRot 40s linear infinite}
  @keyframes hRot{to{transform:rotate(360deg)}}
  .h-type{animation:hType 2.2s steps(22) .2s both}
  @keyframes hType{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
</style>
<g clip-path="url(#hClip)">
  <rect width="${W}" height="${HZ}" fill="url(#hSky)"/>
  <g opacity="${dark.toFixed(2)}">${stars}${meteors}</g>
  ${rays}
  ${body}
  <g opacity="${(0.06 + light * 0.94).toFixed(2)}">${clouds}</g>
  ${plane}
  <rect width="${W}" height="${HZ}" fill="url(#hGrid)"/>
  <rect y="${HZ}" width="${W}" height="${H - HZ}" fill="url(#hGround)"/>
  <g class="h-floor">${floor.join('')}</g>
  ${pulses}
  ${towers.join('')}
  <rect x="0" y="${HZ}" width="${W}" height="1.5" fill="#D8B47C" fill-opacity=".55"/>
  <rect class="h-sweep" x="0" y="${HZ - 1}" width="160" height="3" fill="#F4DDB0" fill-opacity=".7"/>

  <!-- glass terminal panel -->
  <rect x="36" y="34" width="568" height="392" rx="14" fill="#09090B" fill-opacity=".58" stroke="#D8B47C" stroke-opacity=".28"/>
  <rect x="36" y="34" width="568" height="34" rx="14" fill="#121114" fill-opacity=".9"/>
  <rect x="36" y="54" width="568" height="14" fill="#121114" fill-opacity=".9"/>
  <circle cx="58" cy="51" r="5" fill="#3B3732"/><circle cx="76" cy="51" r="5" fill="#3B3732"/><circle cx="94" cy="51" r="5" fill="#D8B47C" fill-opacity=".8"/>
  <text x="320" y="55" text-anchor="middle" class="h-hud">rishab@github: ~/profile</text>
  ${cornerPaths(36, 34, 568, 392)}

  <text x="64" y="104" class="h-k h-type">$ whoami --verbose</text>
  <rect x="206" y="93" width="8" height="14" fill="#D8B47C" class="h-caret"/>
  <text x="62" y="172" class="h-name">Rishab Negi</text>
  <text x="64" y="208" class="h-role">Frontend &amp; Full-Stack Engineer</text>
  <text x="64" y="244" class="h-bio">Building useful software and sharing the work in public —</text>
  <text x="64" y="266" class="h-bio">real-time video platforms, web audit tools, Flutter apps.</text>

  <g>
    <rect x="64" y="288" width="178" height="28" rx="14" fill="#D8B47C" fill-opacity=".12" stroke="#D8B47C" stroke-opacity=".55"/>
    <circle cx="82" cy="302" r="4" fill="#D8B47C" class="h-caret"/>
    <text x="94" y="306" class="h-chip">OPEN TO OPPORTUNITIES</text>
    <rect x="252" y="288" width="216" height="28" rx="14" fill="#151418" stroke="#2F2A22"/>
    <text x="270" y="306" class="h-chip">JS · DART · REACT · NODE</text>
  </g>

  <!-- HUD: local time + phase + day progress -->
  <line x1="64" y1="340" x2="576" y2="340" stroke="#2A2620"/>
  <text x="64" y="364" class="h-hud">LOCAL TIME</text>${clk.svg}
  <text x="250" y="364" class="h-hud">PHASE</text><text x="300" y="364" class="h-hudv">${phase}</text>
  <text x="420" y="364" class="h-hud">${isDay ? 'SUN' : 'MOON'} ALT</text><text x="490" y="364" class="h-hudv">${elev}°</text>
  <text x="64" y="388" class="h-hud">${esc(date.toUpperCase())}</text>
  <rect x="160" y="381" width="416" height="6" rx="3" fill="#1E1C1A"/>
  <rect x="160" y="381" width="${(416 * dayPct / 100).toFixed(1)}" height="6" rx="3" fill="#D8B47C"/>
  <circle cx="${(160 + 416 * dayPct / 100).toFixed(1)}" cy="384" r="5" fill="${isDay ? '#E9C98F' : '#EEE9DF'}"/>
  <text x="64" y="412" class="h-hud">SKY SYNCED TO RISHAB'S CLOCK · UPDATES THROUGH THE DAY</text>

  <!-- portrait module -->
  <rect x="${PX - 8}" y="${PY - 8}" width="${PW + 16}" height="${PH + 16}" rx="20" fill="#09090B" fill-opacity=".35"/>
  ${embedPortrait(portraitSvg, PX, PY, PW, PH)}
  ${cornerPaths(PX - 8, PY - 8, PW + 16, PH + 16)}
  <text x="${PX + PW / 2}" y="${PY + PH + 26}" text-anchor="middle" class="h-hud">ID://RISHAB-999 · ${esc(place)}</text>

  <rect width="${W}" height="${H}" fill="url(#hScan)"/>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="20" fill="none" stroke="#2A2620"/>
</svg>`;
}
