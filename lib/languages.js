import { C, langTone, FONT_HEAD, FONT_MONO, esc, techFrame, svgOpen } from './theme.js';

// repos: [{ name, languages: { edges: [{ size, node: { name, color } }] } }]
export function computeLanguages(repos, { top = 6, exclude = [] } = {}) {
  const totals = new Map();
  for (const repo of repos) {
    if (exclude.includes(repo.name)) continue;
    for (const { size, node } of repo.languages?.edges ?? []) {
      const cur = totals.get(node.name) ?? { name: node.name, color: langTone(node.name), size: 0, repos: 0 };
      cur.size += size;
      cur.repos += 1;
      totals.set(node.name, cur);
    }
  }
  const all = [...totals.values()].sort((a, b) => b.size - a.size);
  const sum = all.reduce((s, l) => s + l.size, 0) || 1;
  return all.slice(0, top).map((l) => ({ ...l, pct: (l.size / sum) * 100 }));
}

const kb = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export function renderLanguages(langs, { repoCount, sync }) {
  const W = 1000;
  const rows = Math.ceil(langs.length / 2);
  const H = 196 + rows * 64 + 28;
  const f = techFrame({
    w: W, h: H, code: 'MOD-02 // LANG.STACK', title: 'Language stack', sync, accent: C.cyan,
    glows: [{ x: 60, y: 0, r: 380, color: C.blue, o: 0.16 }, { x: 960, y: H, r: 360, color: C.purple, o: 0.14 }],
  });

  // spectrum bar (all languages stacked)
  const bx = 36, bw = W - 72, by = 132;
  let acc = 0;
  const spectrum = langs.map((l, i) => {
    const w = Math.max(2, (bw * l.pct) / 100);
    const s = `<rect x="${(bx + acc).toFixed(1)}" y="${by}" width="${w.toFixed(1)}" height="12" fill="${l.color}" class="spec" style="animation-delay:${(0.1 + i * 0.12).toFixed(2)}s"/>`;
    acc += w;
    return s;
  }).join('');

  const colW = (W - 72 - 40) / 2;
  const BLOCKS = 36;
  const blockW = (colW - (BLOCKS - 1) * 3) / BLOCKS;
  const legend = langs.map((l, i) => {
    const x = 36 + (i % 2) * (colW + 40);
    const y = 196 + Math.floor(i / 2) * 64;
    const lit = Math.max(1, Math.round((l.pct / 100) * BLOCKS * 1.0));
    const blocks = Array.from({ length: BLOCKS }, (_, k) =>
      `<rect x="${(x + k * (blockW + 3)).toFixed(1)}" y="${y + 16}" width="${blockW.toFixed(1)}" height="10" rx="1.5" fill="${k < lit ? l.color : '#1C1A18'}"${k < lit ? ` class="blk" style="animation-delay:${(0.5 + i * 0.08 + k * 0.035).toFixed(2)}s"` : ''}/>`
    ).join('');
    const pct = l.pct >= 10 ? l.pct.toFixed(0) : l.pct.toFixed(1);
    return `
    <g>
      <rect x="${x}" y="${y - 10}" width="6" height="6" fill="${l.color}"/>
      <text x="${x + 14}" y="${y - 3}" class="name">${esc(l.name)}</text>
      <text x="${x + colW}" y="${y - 3}" text-anchor="end" class="pct" fill="${l.color}">${pct}%</text>
      <text x="${x + colW - 58}" y="${y - 3}" text-anchor="end" class="meta">${kb(l.size)} · ${l.repos} REPO${l.repos > 1 ? 'S' : ''}</text>
      ${blocks}
    </g>`;
  }).join('');

  return `${svgOpen(W, H, 'Language stack')}
  <title>Language stack: ${esc(langs.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(', '))}</title>
  <defs>${f.defs}</defs>
  <style>${f.css}
    .name{font:600 15px ${FONT_HEAD};fill:${C.text}}
    .pct{font:700 13px ${FONT_MONO}}
    .meta{font:500 10px ${FONT_MONO};fill:${C.dim};letter-spacing:.1em}
    .cap{font:500 10px ${FONT_MONO};fill:${C.muted};letter-spacing:.12em}
    .spec{transform-box:fill-box;transform-origin:left;animation:grow .7s cubic-bezier(.2,.8,.2,1) both}
    @keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    .blk{animation:on .2s ease-out both}
    @keyframes on{from{opacity:0}to{opacity:1}}
    .cursor{animation:cur 3.2s ease-in-out infinite alternate}
    @keyframes cur{from{transform:translateX(0)}to{transform:translateX(${bw}px)}}
  </style>
  ${f.bg}
  <text x="36" y="118" class="cap">SPECTRUM · BYTES OF CODE ACROSS ${repoCount} REPOS</text>
  <text x="${W - 36}" y="118" text-anchor="end" class="cap">${langs.length} LANGUAGES</text>
  <rect x="${bx}" y="${by}" width="${bw}" height="12" fill="#18161A"/>
  ${spectrum}
  <rect class="cursor" x="${bx - 1}" y="${by - 4}" width="2" height="20" fill="#FFFFFF" fill-opacity=".85"/>
  <line x1="36" y1="166" x2="${W - 36}" y2="166" stroke="${C.border}" stroke-dasharray="2 4"/>
  ${legend}
</svg>`;
}
