import { C, FONT_HEAD, FONT_MONO, esc, techFrame, svgOpen } from './theme.js';

// Contribution grid as a target field: an interceptor glides along a rail, locks onto every day
// you contributed (left → right), fires a laser and shatters it. When the field is clear it re-arms and loops.
// calendar: GitHub GraphQL contributionCalendar
export function renderShooter(calendar, { sync }) {
  const W = 1000, H = 410;
  const weeks = calendar.weeks;
  const cols = weeks.length;
  const cell = 12, step = 15;
  const labelW = 34; // weekday labels on the left, like GitHub's calendar
  const gridW = cols * step - (step - cell);
  const x0 = Math.round((W - (gridW + labelW)) / 2 + labelW);
  const y0 = 152;
  const shipY = 350; // ship centre

  // Same 4 intensity buckets GitHub uses on your profile (quartiles), with a fallback for older data.
  const QUART = { NONE: -1, FIRST_QUARTILE: 0, SECOND_QUARTILE: 1, THIRD_QUARTILE: 2, FOURTH_QUARTILE: 3 };
  const max = Math.max(1, ...weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount)));
  const level = (d) => QUART[d.contributionLevel] ?? (d.contributionCount <= 0 ? -1 : Math.min(3, Math.floor(((d.contributionCount - 1) / max) * 4)));
  const cells = [];
  weeks.forEach((w, c) => w.contributionDays.forEach((d) => {
    const x = x0 + c * step, y = y0 + d.weekday * step;
    cells.push({ x, y, cx: x + cell / 2, cy: y + cell / 2, n: d.contributionCount, lvl: level(d), date: d.date });
  }));

  // month labels above the first week of each month (skip ones that would collide)
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const months = [];
  let lastM = -1, lastCol = -9;
  weeks.forEach((w, c) => {
    const m = +w.contributionDays[0].date.slice(5, 7) - 1;
    if (m !== lastM) {
      if (c - lastCol >= 3) { months.push(`<text x="${x0 + c * step}" y="${y0 - 10}" class="mo">${MONTHS[m]}</text>`); lastCol = c; }
      lastM = m;
    }
  });
  const days = [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']].map(([r, t]) => `<text x="${x0 - 10}" y="${y0 + r * step + cell - 2}" text-anchor="end" class="mo">${t}</text>`).join('');
  const lx = W - 36 - (5 * 15 - 3) - 36;
  const legend = `<text x="${lx - 8}" y="128" text-anchor="end" class="mo">Less</text>${[C.empty, ...C.levels].map((c, k) => `<rect x="${lx + k * 15}" y="118" width="12" height="12" rx="2.5" fill="${c}"/>`).join('')}<text x="${lx + 5 * 15 + 5}" y="128" class="mo">More</text>`;
  const targets = cells.filter((c) => c.lvl >= 0);
  const N = targets.length;
  const HUD = y0 + 7 * step + 34;

  // timeline (s)
  const intro = 1.2;
  const per = Math.max(0.07, Math.min(0.42, 24 / Math.max(1, N)));
  const outro = 3.2;
  const total = intro + N * per + outro;
  const p = (t) => `${Math.max(0, Math.min(100, (t / total) * 100)).toFixed(4)}%`;
  const e = total * 0.00015;
  const T = (i) => {
    const a = intro + i * per;
    return { a, lock: a + per * 0.25, fire: a + per * 0.5, hit: a + per * 0.62 };
  };

  const css = [];
  const els = [];
  const fx = [];

  // ship path along the rail
  const startX = targets[0]?.cx ?? W / 2;
  const rk = [`0%,${p(intro * 0.6)}{transform:translateX(${startX}px)}`];
  targets.forEach((t, i) => { const k = T(i); rk.push(`${p(k.lock)},${p(k.hit + per * 0.1)}{transform:translateX(${t.cx}px)}`); });
  rk.push(`${p(total - outro + 0.8)}{transform:translateX(${targets.at(-1)?.cx ?? startX}px)}`, `${p(total - 0.3)},100%{transform:translateX(${startX}px)}`);
  css.push(`@keyframes ship{${rk.join('')}}`);

  for (const c of cells) if (c.lvl < 0) els.push(`<rect x="${c.x}" y="${c.y}" width="${cell}" height="${cell}" rx="2.5" fill="${C.empty}"/>`);

  targets.forEach((t, i) => {
    const { lock, fire, hit } = T(i);
    const col = C.levels[t.lvl];
    // target cell: lit → white flash → destroyed (dim outline)
    css.push(`@keyframes c${i}{0%,${p(hit)}{fill:${col};opacity:1}${p(hit + 0.04)}{fill:#FFFFFF;opacity:1}${p(hit + 0.25)},${p(total - 0.35)}{fill:${C.empty};opacity:.55}100%{fill:${col};opacity:1}}`);
    els.push(`<rect x="${t.x}" y="${t.y}" width="${cell}" height="${cell}" rx="2.5" fill="${col}" class="a" style="animation-name:c${i}"><title>${t.n} contribution${t.n > 1 ? 's' : ''} · ${esc(t.date)}</title></rect>`);

    // lock-on reticle
    css.push(`@keyframes r${i}{0%,${p(lock)}{opacity:0;transform:scale(1.8)}${p(lock + 0.08)}{opacity:1;transform:scale(1)}${p(hit + 0.1)}{opacity:1;transform:scale(1)}${p(hit + 0.18)},100%{opacity:0;transform:scale(.6)}}`);
    const s = 11;
    fx.push(`<path class="a ret" style="animation-name:r${i}" d="M${t.cx - s} ${t.cy - s + 4}V${t.cy - s}H${t.cx - s + 4} M${t.cx + s - 4} ${t.cy - s}H${t.cx + s}V${t.cy - s + 4} M${t.cx + s} ${t.cy + s - 4}V${t.cy + s}H${t.cx + s - 4} M${t.cx - s + 4} ${t.cy + s}H${t.cx - s}V${t.cy + s - 4}"/>`);

    // laser beam
    css.push(`@keyframes l${i}{0%,${p(fire)}{opacity:0}${p(fire + e)}{opacity:1}${p(hit + 0.03)}{opacity:1}${p(hit + 0.12)},100%{opacity:0}}`);
    fx.push(`<g class="a" style="animation-name:l${i}"><line x1="${t.cx}" y1="${shipY - 22}" x2="${t.cx}" y2="${t.cy + 6}" class="beamG"/><line x1="${t.cx}" y1="${shipY - 22}" x2="${t.cx}" y2="${t.cy + 6}" class="beam"/></g>`);

    // shatter particles
    css.push(`@keyframes x${i}{0%,${p(hit)}{opacity:0;transform:scale(.3)}${p(hit + 0.04)}{opacity:1;transform:scale(.8)}${p(hit + 0.45)},100%{opacity:0;transform:scale(2.6)}}`);
    const parts = [[-6, -5], [6, -6], [-7, 4], [7, 5], [0, -8], [0, 8]].map(([dx, dy]) => `<rect x="${(t.cx + dx - 1.5).toFixed(1)}" y="${(t.cy + dy - 1.5).toFixed(1)}" width="3" height="3" fill="${C.cyan}"/>`).join('');
    fx.push(`<g class="a sh" style="animation-name:x${i};transform-origin:${t.cx}px ${t.cy}px">${parts}</g>`);
  });

  // hit counter (one text per value, each visible during its own window)
  const pad = (n) => String(n).padStart(3, '0');
  const counters = [];
  for (let i = 0; i <= N; i++) {
    const from = i === 0 ? 0 : T(i - 1).hit;
    const to = i === N ? total - e * 2 : T(i).hit;
    css.push(`@keyframes n${i}{0%{opacity:0}${i === 0 ? '' : `${p(from)}{opacity:0}`}${p(from + e)}{opacity:1}${p(to)}{opacity:1}${p(to + e)},100%{opacity:0}}`);
    counters.push(`<text x="472" y="${HUD}" class="a hv" style="animation-name:n${i}">${pad(i)}</text>`);
  }
  css.push(`@keyframes clear{0%,${p(total - outro + 0.4)}{opacity:0}${p(total - outro + 0.8)},${p(total - 0.5)}{opacity:1}100%{opacity:0}}`);

  const f = techFrame({
    w: W, h: H, code: 'MOD-03 // COMMIT.DEFENSE', title: 'Contribution activity', sync,
    glows: [{ x: 900, y: 0, r: 380, color: C.teal, o: 0.14 }, { x: 80, y: H, r: 380, color: C.blue, o: 0.16 }],
  });

  const ship = `
    <g class="bob">
      <ellipse cx="-4" cy="17" rx="2.4" ry="7" fill="${C.cyan}" class="thr"/>
      <ellipse cx="4" cy="17" rx="2.4" ry="7" fill="${C.cyan}" class="thr" style="animation-delay:.06s"/>
      <ellipse cx="0" cy="14" rx="9" ry="4" fill="${C.cyan}" opacity=".25"/>
      <path d="M0 -22 L5 -8 L22 5 L22 10 L7 7 L5 13 L-5 13 L-7 7 L-22 10 L-22 5 L-5 -8 Z" fill="#121014" stroke="${C.cyan}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M0 -22 L5 -8 L0 -4 L-5 -8 Z" fill="${C.cyan}" fill-opacity=".18"/>
      <path d="M0 -14 L2.6 -7 L0 -4 L-2.6 -7 Z" fill="${C.cyan}"/>
      <path d="M-22 5 L-26 9 L-22 10 M22 5 L26 9 L22 10" stroke="${C.cyan}" stroke-width="1.2" fill="none"/>
      <circle cx="-24" cy="9" r="1.6" fill="${C.pink}" class="tip"/>
      <circle cx="24" cy="9" r="1.6" fill="${C.teal}" class="tip" style="animation-delay:.5s"/>
    </g>`;

  const rail = Array.from({ length: 47 }, (_, i) => `<line x1="${40 + i * 20}" y1="${shipY + 26}" x2="${40 + i * 20}" y2="${shipY + (i % 5 ? 29 : 33)}"/>`).join('');

  return `${svgOpen(W, H, 'Contribution activity')}
  <title>${calendar.totalContributions} contributions in the last year · ${N} active days</title>
  <defs>${f.defs}</defs>
  <style>${f.css}
    .a{animation-duration:${total.toFixed(2)}s;animation-iteration-count:infinite;animation-timing-function:linear;animation-fill-mode:both}
    .ret{fill:none;stroke:${C.pink};stroke-width:1.5;transform-box:fill-box;transform-origin:center;opacity:0}
    .beam{stroke:#FFF6E4;stroke-width:1.6}
    .beamG{stroke:${C.cyan};stroke-width:6;stroke-opacity:.3}
    .sh{opacity:0}
    .shipx{animation:ship ${total.toFixed(2)}s infinite cubic-bezier(.45,0,.2,1)}
    .bob{animation:bob 1.4s ease-in-out infinite alternate}
    @keyframes bob{from{transform:translateY(${shipY - 2}px)}to{transform:translateY(${shipY + 2}px)}}
    .thr{transform-box:fill-box;transform-origin:top;animation:thr .09s linear infinite alternate}
    @keyframes thr{from{transform:scaleY(.65);opacity:.6}to{transform:scaleY(1.15);opacity:1}}
    .tip{animation:tfLed .9s steps(1) infinite}
    .hk{font:600 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.14em}
    .hv{font:700 13px ${FONT_MONO};fill:${C.cyan};letter-spacing:.1em;opacity:0}
    .hs{font:700 13px ${FONT_MONO};fill:${C.text};letter-spacing:.1em}
    .clr{font:700 12px ${FONT_MONO};fill:${C.teal};letter-spacing:.3em;animation:clear ${total.toFixed(2)}s linear infinite}
    .rail line{stroke:${C.dim}}
    .tot{font:600 15px ${FONT_HEAD};fill:${C.text}}
    .mo{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.04em}
    ${css.join('\n    ')}
  </style>
  ${f.bg}
  ${els.join('')}
  ${fx.join('')}
  <text x="36" y="128" class="tot">${calendar.totalContributions.toLocaleString('en-US')} contributions in the last year</text>
  ${legend}
  ${months.join('')}${days}
  <text x="36" y="${HUD}" class="hk">ACTIVE DAYS</text><text x="132" y="${HUD}" class="hs">${pad(N)}</text>
  <text x="190" y="${HUD}" class="hk">CONTRIBUTIONS</text><text x="312" y="${HUD}" class="hs">${calendar.totalContributions}</text>
  <text x="420" y="${HUD}" class="hk">HITS</text>${counters.join('')}
  <text x="${W - 36}" y="${HUD}" text-anchor="end" class="clr">SECTOR CLEARED · RE-ARMING</text>
  <line x1="36" y1="${shipY + 26}" x2="${W - 36}" y2="${shipY + 26}" stroke="${C.border}"/>
  <g class="rail">${rail}</g>
  <g class="shipx">${ship}</g>
</svg>`;
}
