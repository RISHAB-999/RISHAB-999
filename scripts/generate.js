// Fetches LIVE data from GitHub and writes every README widget to ./dist — nothing here is hard-coded:
//   hero.svg                 sky for the current time in IST + random animated portrait
//   stats.svg                contributions, commits, streaks, repos, PRs, stars, followers, 12-week activity
//   contribution-shooter.svg your real contribution calendar as a target field
//   language-stack.svg       languages measured from the code in your repos
//   projects.svg / .json     featured repos with live description, stars, forks, last push (shuffled)
//   connect*.svg             contact header + one clickable tile per channel
//   portrait.svg             random portrait
//
// Usage: GITHUB_TOKEN=... node scripts/generate.js
//   INCLUDE_PRIVATE=1 with a personal token (PROFILE_TOKEN secret) also counts private repos' languages.
import { mkdir, writeFile, readdir, copyFile, readFile } from 'node:fs/promises';
import { renderHero } from '../lib/hero.js';
import { renderShooter } from '../lib/shooter.js';
import { computeLanguages, renderLanguages, renderLanguagesTop, renderLanguageCell, langPct, langSize } from '../lib/languages.js';
import { PROJECTS, mergeLive, shuffle, renderProjects, renderProjectsTop, renderProjectCard } from '../lib/projects.js';
import { computeStats, renderStats } from '../lib/stats.js';
import { CHANNELS, renderConnect, renderChannel } from '../lib/connect.js';
import { stamp } from '../lib/theme.js';

const USER = process.env.GH_USER || 'RISHAB-999';
const TOKEN = process.env.GITHUB_TOKEN;
const PRIVATE = process.env.INCLUDE_PRIVATE === '1';
if (!TOKEN) throw new Error('GITHUB_TOKEN is required (the Action provides it automatically).');

const QUERY = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount contributionLevel date weekday } }
      }
    }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false${PRIVATE ? '' : ', privacy: PUBLIC'}, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        description
        stargazerCount
        forkCount
        pushedAt
        isPrivate
        primaryLanguage { name color }
        repositoryTopics(first: 6) { nodes { topic { name } } }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } }
      }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-widgets' },
  body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
});
const json = await res.json();
if (!res.ok || json.errors) throw new Error('GitHub API error: ' + JSON.stringify(json.errors ?? json));

const user = json.data.user;
const repos = user.repositories.nodes.filter((r) => r.name.toLowerCase() !== USER.toLowerCase());
const publicRepos = repos.filter((r) => !r.isPrivate);
const sync = stamp(new Date());

await mkdir('dist', { recursive: true });

const stats = computeStats(user, publicRepos);
await writeFile('dist/stats.svg', renderStats(stats, { sync }));
await writeFile('dist/contribution-shooter.svg', renderShooter(user.contributionsCollection.contributionCalendar, { sync }));
const langs = computeLanguages(repos);
await writeFile('dist/language-stack-full.svg', renderLanguages(langs, { repoCount: repos.length, sync })); // single-image version
await writeFile('dist/language-stack.svg', renderLanguagesTop(langs, { repoCount: repos.length, sync }));
const langSlots = langs.length % 2 ? [...langs, null] : langs; // pad to an even count so the frame closes
for (const [i, l] of langSlots.entries()) await writeFile(`dist/lang-${i + 1}.svg`, renderLanguageCell(l, i, langSlots.length));

const live = mergeLive(PROJECTS, publicRepos);
await writeFile('dist/projects.json', JSON.stringify(live, null, 2));
// README version: header piece + one linked card piece per slot, in a fresh random order each run
const order = shuffle(live);
await writeFile('dist/projects-full.svg', renderProjects(order, { user: USER, sync })); // single-image version (Vercel / previews)
await writeFile('dist/projects.svg', renderProjectsTop(order, { sync }));
for (const [i, p] of order.entries()) await writeFile(`dist/project-${i + 1}.svg`, renderProjectCard(p, i, order.length, { user: USER }));
await writeFile('dist/connect.svg', renderConnect({ sync }));
for (const [i, ch] of CHANNELS.entries()) await writeFile(`dist/${ch.file}`, renderChannel(ch, i));

const portraits = (await readdir('portraits')).filter((f) => /^portrait-\d+\.svg$/.test(f));
if (portraits.length) {
  await copyFile(`portraits/${shuffle(portraits)[0]}`, 'dist/portrait.svg');
  const heroPortrait = await readFile(`portraits/${shuffle(portraits)[0]}`, 'utf8');
  await writeFile('dist/hero.svg', renderHero({ now: new Date(), portraitSvg: heroPortrait }));
}

// README.md is rendered from README.tpl.md: cache-busting version + project cards linked to their repos
const V = Date.now().toString(36);
// Every run's images also go to output/v/<V>/: a brand-new path is never served stale by
// raw.githubusercontent.com's 5-minute cache or GitHub's image proxy, so all pieces always match.
const RAW = `https://raw.githubusercontent.com/${USER}/${USER}/output/v/${V}`;
await mkdir(`dist/v/${V}`, { recursive: true });
for (const f of (await readdir('dist')).filter((f) => f.endsWith('.svg'))) await copyFile(`dist/${f}`, `dist/v/${V}/${f}`);
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const rows = [];
for (let i = 0; i < order.length; i += 2) {
  rows.push(order.slice(i, i + 2).map((p, k) =>
    `<a href="https://github.com/${USER}/${p.repo}" title="${attr(`${p.repo} — ${p.desc}${p.lang ? ` · ${p.lang}` : ''} · click to open the repo`)}"><img src="${RAW}/project-${i + k + 1}.svg" width="49.5%" align="top" alt="${attr(`${p.repo} — ${p.desc}`)}" title="${attr(`${p.repo} — ${p.desc}${p.lang ? ` · ${p.lang}` : ''} · click to open the repo`)}" /></a>`).join(''));
}
const projectsBlock = `<!-- Featured projects: header + one linked card per image, reshuffled on every run. Keep each row on ONE line. -->
<p align="center">
<a href="https://github.com/${USER}?tab=repositories"><img src="${RAW}/projects.svg" width="99%" align="top" alt="Featured projects" /></a><br>${rows.join('<br>')}
</p>`;
const lrows = [];
for (let i = 0; i < langSlots.length; i += 2) {
  lrows.push(langSlots.slice(i, i + 2).map((l, k) => {
    const img = (t) => `<img src="${RAW}/lang-${i + k + 1}.svg" width="49.5%" align="top" alt="${attr(l ? `${l.name} ${langPct(l)}%` : '')}"${t ? ` title="${attr(t)}"` : ''} />`;
    if (!l) return img('');
    const tip = `${l.name} — ${langPct(l)}% of my code · ${langSize(l.size)} across ${l.repos} repo${l.repos > 1 ? 's' : ''} · click to see them`;
    return `<a href="https://github.com/${USER}?tab=repositories&amp;language=${encodeURIComponent(l.name.toLowerCase())}" title="${attr(tip)}">${img(tip)}</a>`;
  }).join(''));
}
const languagesBlock = `<!-- Language stack: header + one piece per language (hover = details, click = repos in that language). Keep rows on ONE line. -->
<p align="center">
<img src="${RAW}/language-stack.svg" width="99%" align="top" alt="Language stack measured from the code in my repositories" title="Language stack — measured from the bytes of code in my repos, updated every 30 minutes" /><br>${lrows.join('<br>')}
</p>`;
const tpl = await readFile('README.tpl.md', 'utf8');
await writeFile('README.md', tpl.replaceAll('?v={{V}}', '').replaceAll(`/${USER}/output/`, `/${USER}/output/v/${V}/`).replace('{{PROJECTS}}', projectsBlock).replace('{{LANGUAGES}}', languagesBlock));

console.log(
  `Wrote dist/ (${sync}): ${stats.contributions} contributions, ${stats.commits} commits, streak ${stats.current}d, ${repos.length} repos.`
);
