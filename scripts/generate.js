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
import { computeLanguages, renderLanguages } from '../lib/languages.js';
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
await writeFile('dist/language-stack.svg', renderLanguages(computeLanguages(repos), { repoCount: repos.length, sync }));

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
const RAW = `https://raw.githubusercontent.com/${USER}/${USER}/output`;
const attr = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const rows = [];
for (let i = 0; i < order.length; i += 2) {
  rows.push(order.slice(i, i + 2).map((p, k) =>
    `<a href="https://github.com/${USER}/${p.repo}"><img src="${RAW}/project-${i + k + 1}.svg?v=${V}" width="49.5%" align="top" alt="${attr(`${p.repo} — ${p.desc}`)}" /></a>`).join(''));
}
const projectsBlock = `<!-- Featured projects: header + one linked card per image, reshuffled on every run. Keep each row on ONE line. -->
<p align="center">
<a href="https://github.com/${USER}?tab=repositories"><img src="${RAW}/projects.svg?v=${V}" width="99%" align="top" alt="Featured projects" /></a><br>${rows.join('<br>')}
</p>`;
const tpl = await readFile('README.tpl.md', 'utf8');
await writeFile('README.md', tpl.replaceAll('{{V}}', V).replace('{{PROJECTS}}', projectsBlock));

console.log(
  `Wrote dist/ (${sync}): ${stats.contributions} contributions, ${stats.commits} commits, streak ${stats.current}d, ${repos.length} repos.`
);
