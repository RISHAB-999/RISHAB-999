import { C, langTone, FONT_HEAD, FONT_MONO, FONT_BODY, esc, wrap, corners, techFrame, svgOpen } from './theme.js';
import { panelPiece, panelHeader } from './panel.js';

// Which repos to feature. Everything else (description, language, stars, forks, last push)
// is filled in live from GitHub by mergeLive(). `stack` is only a fallback when a repo has no topics.
export const PROJECTS = [
  { repo: 'Therapiques', stack: 'React · WebRTC · Node.js', desc: 'Full-stack mental health platform with WebRTC video consultations.', lang: 'JavaScript', color: '#D8B47C' },
  { repo: 'page-pulse', stack: 'React 19 · Express · Cheerio', desc: 'Real-time web URL auditing and SEO scoring engine.', lang: 'JavaScript', color: '#D8B47C' },
  { repo: 'Portfolio', stack: 'React · Vite · Framer Motion', desc: 'Interactive pixel-art retro 3D & 2D developer portfolio.', lang: 'JavaScript', color: '#D8B47C' },
  { repo: 'Instagram_Homepage', stack: 'Flutter · Dart', desc: "Flutter implementation of Instagram's home feed.", lang: 'Dart', color: '#C9CDD4' },
];

export function mergeLive(projects, repoNodes) {
  const byName = new Map(repoNodes.map((r) => [r.name.toLowerCase(), r]));
  return projects.map((p) => {
    const r = byName.get(p.repo.toLowerCase());
    if (!r) return p;
    const topics = (r.repositoryTopics?.nodes ?? []).map((t) => t.topic.name).slice(0, 4);
    return {
      ...p,
      desc: r.description || p.desc,
      lang: r.primaryLanguage?.name || p.lang,
      color: langTone(r.primaryLanguage?.name || p.lang),
      stars: r.stargazerCount,
      forks: r.forkCount,
      pushedAt: r.pushedAt,
      stack: topics.length ? topics.join(' · ') : p.stack,
    };
  });
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function ago(iso, now = Date.now()) {
  if (!iso) return '';
  const d = Math.floor((now - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return 'PUSHED TODAY';
  if (d < 30) return `PUSHED ${d}D AGO`;
  if (d < 365) return `PUSHED ${Math.floor(d / 30)}MO AGO`;
  return `PUSHED ${Math.floor(d / 365)}Y AGO`;
}

export function renderProjects(projects, { user = 'RISHAB-999', sync = '' } = {}) {
  const W = 1000;
  const gap = 20, pad = 36;
  const cardW = (W - pad * 2 - gap) / 2;
  const cardH = 206;
  const rows = Math.ceil(projects.length / 2);
  const top = 108;
  const H = top + rows * cardH + (rows - 1) * gap + 34;
  const f = techFrame({
    w: W, h: H, code: 'MOD-04 // SELECTED.WORK', title: 'Featured projects', sync, accent: C.purple,
    glows: [{ x: 80, y: 0, r: 420, color: C.purple, o: 0.14 }, { x: 920, y: H, r: 400, color: C.blue, o: 0.14 }],
  });

  const cards = projects.map((p, i) => {
    const x = pad + (i % 2) * (cardW + gap);
    const y = top + Math.floor(i / 2) * (cardH + gap);
    const lines = wrap(p.desc, 64, 3).map((l, k) => `<tspan x="${x + 22}" dy="${k ? 20 : 0}">${esc(l)}</tspan>`).join('');
    const meta = [p.stars != null ? `★ ${p.stars}` : '', p.forks != null ? `FORKS ${p.forks}` : '', ago(p.pushedAt)].filter(Boolean).join('   ');
    return `
  <g class="card" style="animation-delay:${(i * 0.1).toFixed(2)}s">
    <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="12" fill="${C.card}" fill-opacity=".88" stroke="${C.border}"/>
    <rect x="${x}" y="${y}" width="3" height="${cardH}" rx="1.5" fill="${p.color}"/>
    ${corners(x + 5, y + 5, cardW - 10, cardH - 10, 8, 'cb')}
    <text x="${x + 22}" y="${y + 30}" class="code">REPO // ${String(i + 1).padStart(2, '0')}</text>
    <circle cx="${x + cardW - 110}" cy="${y + 26}" r="4" fill="${p.color}"/>
    <text x="${x + cardW - 100}" y="${y + 30}" class="code2">${esc((p.lang || '').toUpperCase())}</text>
    <text x="${x + 22}" y="${y + 62}" class="ptitle">${esc(p.repo)}</text>
    <text x="${x + 22}" y="${y + 92}" class="desc">${lines}</text>
    <text x="${x + 22}" y="${y + 162}" class="stack">${esc(p.stack || '')}</text>
    <line x1="${x + 22}" y1="${y + 174}" x2="${x + cardW - 22}" y2="${y + 174}" stroke="${C.border}" stroke-dasharray="2 4"/>
    <text x="${x + 22}" y="${y + 193}" class="meta">${esc(meta)}</text>
    <text x="${x + cardW - 22}" y="${y + 193}" text-anchor="end" class="link">/${esc(user)}/${esc(p.repo)} →</text>
  </g>`;
  }).join('');

  return `${svgOpen(W, H, 'Featured projects')}
  <title>Featured projects: ${esc(projects.map((p) => p.repo).join(', '))}</title>
  <defs>${f.defs}</defs>
  <style>${f.css}
    .code{font:600 10.5px ${FONT_MONO};fill:${C.purple};letter-spacing:.14em}
    .code2{font:600 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .ptitle{font:700 22px ${FONT_HEAD};fill:${C.text}}
    .desc{font:400 13.5px ${FONT_BODY};fill:#ADA494}
    .stack{font:500 11.5px ${FONT_MONO};fill:${C.soft}}
    .meta{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.08em}
    .link{font:600 11px ${FONT_MONO};fill:${C.blue}}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .card{animation:rise .6s cubic-bezier(.2,.8,.2,1) both}
    @keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  </style>
  ${f.bg}
  <text x="${W - 36}" y="78" text-anchor="end" class="tf-meta">ORDER SHUFFLED ON EVERY LOAD</text>
  ${cards}
</svg>`;
}

// ---- README version: one panel cut into a header + one linked slice per card (see lib/panel.js) ----

const PPW = 990, PSW = 495, PTOP = 100, ROW_H = 226, LAST_PAD = 26, PCARD_H = 206;

export function projectPanelSize(n) {
  const rows = Math.ceil(n / 2);
  return { rows, PH: PTOP + rows * ROW_H + LAST_PAD };
}

const projGlows = (PH) => [{ x: 80, y: 0, r: 420, color: C.purple, o: 0.14 }, { x: 920, y: PH, r: 400, color: C.blue, o: 0.14 }];

export function renderProjectsTop(projects, { sync = '' } = {}) {
  const { PH } = projectPanelSize(projects.length);
  const hd = panelHeader({ W: PPW, code: 'MOD-04 // SELECTED.WORK', title: 'Featured projects', sync, accent: C.purple });
  return panelPiece({
    PW: PPW, PH, ox: 0, oy: 0, w: PPW, h: PTOP, accent: C.purple, glows: projGlows(PH), label: 'Featured projects',
    css: hd.css,
    body: `${hd.body}\n  <text x="${PPW - 36}" y="78" text-anchor="end" class="p-meta">ORDER RESHUFFLES · CLICK A CARD TO OPEN IT</text>`,
  });
}

export function renderProjectCard(p, i, n, { user = 'RISHAB-999' } = {}) {
  const { rows, PH } = projectPanelSize(n);
  const col = i % 2, row = Math.floor(i / 2);
  const last = row === rows - 1;
  const h = ROW_H + (last ? LAST_PAD : 0);
  const cardW = PSW - 36 - 10;
  const x = col ? 10 : 36, y = 10;
  const lines = wrap(p.desc, 64, 3).map((l, k) => `<tspan x="${x + 22}" dy="${k ? 20 : 0}">${esc(l)}</tspan>`).join('');
  const meta = [p.stars != null ? `★ ${p.stars}` : '', p.forks != null ? `FORKS ${p.forks}` : '', ago(p.pushedAt)].filter(Boolean).join('   ');
  return panelPiece({
    PW: PPW, PH, ox: col * PSW, oy: PTOP + row * ROW_H, w: PSW, h, accent: C.purple, glows: projGlows(PH),
    label: `${p.repo}: ${p.desc}`, title: `${p.repo} — open on GitHub`,
    css: `
    .code{font:600 10.5px ${FONT_MONO};fill:${C.purple};letter-spacing:.14em}
    .code2{font:600 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .ptitle{font:700 22px ${FONT_HEAD};fill:${C.text}}
    .desc{font:400 13.5px ${FONT_BODY};fill:#ADA494}
    .stack{font:500 11.5px ${FONT_MONO};fill:${C.soft}}
    .meta{font:500 10.5px ${FONT_MONO};fill:${C.muted};letter-spacing:.08em}
    .link{font:600 11px ${FONT_MONO};fill:${C.teal}}
    .cb{fill:none;stroke:${C.dim};stroke-width:1}
    .ar{animation:ar 1.4s ease-in-out infinite}
    @keyframes ar{50%{transform:translateX(3px)}}`,
    body: `
  <rect x="${x}" y="${y}" width="${cardW}" height="${PCARD_H}" rx="12" fill="${C.card}" fill-opacity=".9" stroke="${C.border}"/>
  <rect x="${x}" y="${y}" width="3" height="${PCARD_H}" rx="1.5" fill="${p.color}"/>
  ${corners(x + 5, y + 5, cardW - 10, PCARD_H - 10, 8, 'cb')}
  <text x="${x + 22}" y="${y + 30}" class="code">REPO // ${String(i + 1).padStart(2, '0')}</text>
  <circle cx="${x + cardW - 110}" cy="${y + 26}" r="4" fill="${p.color}"/>
  <text x="${x + cardW - 100}" y="${y + 30}" class="code2">${esc((p.lang || '').toUpperCase())}</text>
  <text x="${x + 22}" y="${y + 62}" class="ptitle">${esc(p.repo)}</text>
  <text x="${x + 22}" y="${y + 92}" class="desc">${lines}</text>
  <text x="${x + 22}" y="${y + 162}" class="stack">${esc(p.stack || '')}</text>
  <line x1="${x + 22}" y1="${y + 174}" x2="${x + cardW - 22}" y2="${y + 174}" stroke="${C.border}" stroke-dasharray="2 4"/>
  <text x="${x + 22}" y="${y + 193}" class="meta">${esc(meta)}</text>
  <text x="${x + cardW - 34}" y="${y + 193}" text-anchor="end" class="link">OPEN REPO</text>
  <g class="ar"><path d="M${x + cardW - 27} ${y + 185} l7 4 l-7 4" fill="none" stroke="${C.teal}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  });
}
