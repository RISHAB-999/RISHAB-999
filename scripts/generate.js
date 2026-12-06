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
import { PROJECTS, mergeLive, shuffle, renderProjects } from '../lib/projects.js';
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
await writeFile('dist/projects.svg', renderProjects(shuffle(live), { user: USER, sync }));
await writeFile('dist/connect.svg', renderConnect({ sync }));
for (const [i, ch] of CHANNELS.entries()) await writeFile(`dist/${ch.file}`, renderChannel(ch, i));

const portraits = (await readdir('portraits')).filter((f) => /^portrait-\d+\.svg$/.test(f));
if (portraits.length) {
  await copyFile(`portraits/${shuffle(portraits)[0]}`, 'dist/portrait.svg');
  const heroPortrait = await readFile(`portraits/${shuffle(portraits)[0]}`, 'utf8');
  await writeFile('dist/hero.svg', renderHero({ now: new Date(), portraitSvg: heroPortrait }));
}

console.log(
  `Wrote dist/ (${sync}): ${stats.contributions} contributions, ${stats.commits} commits, streak ${stats.current}d, ${repos.length} repos.`
);
