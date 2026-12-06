import { C, FONT_HEAD, FONT_MONO, esc, corners, techFrame, svgOpen } from './theme.js';

// user: GraphQL user node (see scripts/generate.js QUERY)
export function computeStats(user, repos) {
  const cc = user.contributionsCollection;
  const days = cc.contributionCalendar.weeks.flatMap((w) => w.contributionDays).sort((a, b) => a.date.localeCompare(b.date));

  // streaks (today may still be empty, so the current streak may end yesterday)
  let longest = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = days.length - 1;
  if (i >= 0 && days[i].contributionCount === 0) i--;
  let current = 0;
  for (; i >= 0 && days[i].contributionCount > 0; i--) current++;

  const weeks = cc.contributionCalendar.weeks.slice(-12).map((w) => w.contributionDays.reduce((s, d) => s + d.contributionCount, 0));
  const activeDays = days.filter((d) => d.contributionCount > 0).length;

  return {
    contributions: cc.contributionCalendar.totalContributions,
    commits: cc.totalCommitContributions,
    prs: cc.totalPullRequestContributions,
    issues: cc.totalIssueContributions,
    privateContrib: cc.restrictedContributionsCount,
    repos: user.repositories.totalCount,
    stars: repos.reduce((s, r) => s + (r.stargazerCount || 0), 0),
    followers: user.followers.totalCount,
    current,
    longest,
    activeDays,
    weeks,
  };
}

export function renderStats(st, { sync }) {
  const W = 1000, H = 336;
  const f = techFrame({
    w: W, h: H, code: 'MOD-01 // PROFILE.SIGNAL', title: 'Profile signal', sync,
    glows: [{ x: 120, y: 0, r: 420, color: C.blue, o: 0.16 }, { x: 900, y: H, r: 380, color: C.teal, o: 0.12 }],
  });

  const tiles = [
    ['CONTRIBUTIONS', st.contributions, 'LAST 365 DAYS', Math.min(1, st.contributions / 365), C.teal],
    st.privateContrib
      ? ['COMMITS + PRIVATE', st.commits + st.privateContrib, `${st.commits} PUBLIC · ${st.privateContrib} PRIVATE`, st.contributions ? (st.commits + st.privateContrib) / st.contributions : 0, C.cyan]
      : ['COMMITS', st.commits, 'LAST 365 DAYS', st.contributions ? st.commits / st.contributions : 0, C.cyan],
    ['CURRENT STREAK', `${st.current}d`, `LONGEST ${st.longest}d`, Math.min(1, st.current / 30), C.orange],
    ['PUBLIC REPOS', st.repos, `${st.activeDays} ACTIVE DAYS`, Math.min(1, st.repos / 30), C.purple],
  ];
  const tw = (W - 72 - 36) / 4;
  const SEG = 18;
  const tileSvg = tiles.map(([label, value, sub, ratio, col], i) => {
    const x = 36 + i * (tw + 12), y = 106;
    const segW = (tw - 40 - (SEG - 1) * 3) / SEG;
    const lit = Math.max(1, Math.round(ratio * SEG));
    const segs = Array.from({ length: SEG }, (_, k) =>
      `<rect x="${(x + 20 + k * (segW + 3)).toFixed(1)}" y="${y + 108}" width="${segW.toFixed(1)}" height="6" rx="1" fill="${k < lit ? col : '#1E1C1A'}" ${k < lit ? `class="seg" style="animation-delay:${(0.3 + i * 0.1 + k * 0.03).toFixed(2)}s"` : ''}/>`
    ).join('');
    return `
    <g>
      <rect x="${x}" y="${y}" width="${tw}" height="132" rx="12" fill="${C.card}" fill-opacity=".85" stroke="${C.border}"/>
      ${corners(x + 4, y + 4, tw - 8, 124, 8, 'tile-brk')}
      <text x="${x + 20}" y="${y + 30}" class="lbl">${label}</text>
      <circle cx="${x + tw - 22}" cy="${y + 26}" r="3" fill="${col}" class="tf-led" style="animation-delay:${i * 0.3}s"/>
      <text x="${x + 18}" y="${y + 78}" class="val" fill="${col}" style="animation-delay:${(0.15 + i * 0.1).toFixed(2)}s">${esc(value)}</text>
      <text x="${x + 20}" y="${y + 98}" class="sub">${esc(sub)}</text>
      ${segs}
    </g>`;
  }).join('');

  const mini = [['PULL REQUESTS', st.prs], ['STARS EARNED', st.stars], ['FOLLOWERS', st.followers], ['ISSUES', st.issues]];
  const miniSvg = mini.map(([l, v], i) => `
    <text x="${36 + i * 118}" y="276" class="sub">${l}</text>
    <text x="${36 + i * 118}" y="302" class="mval">${esc(v)}</text>`).join('');

  // sparkline: weekly totals, last 12 weeks
  const sx = 536, sw = 428, sy = 262, sh = 46;
  const max = Math.max(1, ...st.weeks);
  const pts = st.weeks.map((v, k) => [sx + (k / Math.max(1, st.weeks.length - 1)) * sw, sy + sh - (v / max) * sh]);
  const line = pts.map((p, k) => `${k ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${sx + sw} ${sy + sh} L${sx} ${sy + sh} Z`;
  const last = pts.at(-1);

  return `${svgOpen(W, H, 'Profile signal')}
  <title>Profile signal: ${st.contributions} contributions, ${st.commits} commits, ${st.current} day streak, ${st.repos} public repos</title>
  <defs>${f.defs}
    <linearGradient id="spA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.teal}" stop-opacity=".35"/><stop offset="1" stop-color="${C.teal}" stop-opacity="0"/></linearGradient>
  </defs>
  <style>${f.css}
    .lbl{font:600 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.14em}
    .sub{font:500 10px ${FONT_MONO};fill:${C.dim};letter-spacing:.12em}
    .val{font:700 42px ${FONT_HEAD};letter-spacing:-1px;animation:up .7s cubic-bezier(.2,.8,.2,1) both}
    .mval{font:700 20px ${FONT_HEAD};fill:${C.text}}
    .tile-brk{fill:none;stroke:${C.dim};stroke-width:1}
    .seg{animation:segOn .25s ease-out both}
    @keyframes segOn{from{opacity:0}to{opacity:1}}
    @keyframes up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
    .spark{stroke-dasharray:1200;stroke-dashoffset:1200;animation:draw 2s .4s ease-out forwards}
    @keyframes draw{to{stroke-dashoffset:0}}
    .ping{transform-box:fill-box;transform-origin:center;animation:ping 1.8s ease-out infinite}
    @keyframes ping{from{transform:scale(1);opacity:.9}to{transform:scale(3.2);opacity:0}}
  </style>
  ${f.bg}
  ${tileSvg}
  ${miniSvg}
  <text x="${sx}" y="252" class="sub">ACTIVITY · LAST 12 WEEKS</text>
  <text x="${sx + sw}" y="252" text-anchor="end" class="sub">PEAK ${max}/WK</text>
  <line x1="${sx}" y1="${sy + sh}" x2="${sx + sw}" y2="${sy + sh}" stroke="${C.border}"/>
  <path d="${area}" fill="url(#spA)"/>
  <path d="${line}" class="spark" fill="none" stroke="${C.teal}" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.5" fill="${C.cyan}"/>
  <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.5" fill="none" stroke="${C.cyan}" class="ping"/>
</svg>`;
}
