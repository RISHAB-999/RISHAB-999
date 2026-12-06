// Vercel serverless function: GET /api/projects
// Featured projects in a new random order on every request (no caching).
// Repo details (description, stars, forks, last push, topics) come from projects.json, which the
// GitHub Action refreshes on the "output" branch every 30 min; falls back to the built-in list.
import { PROJECTS, shuffle, renderProjects } from '../lib/projects.js';
import { stamp } from '../lib/theme.js';

const LIVE = 'https://raw.githubusercontent.com/RISHAB-999/RISHAB-999/output/projects.json';

export default async function handler(req, res) {
  let projects = PROJECTS;
  try {
    const r = await fetch(LIVE, { signal: AbortSignal.timeout(2500) });
    if (r.ok) projects = await r.json();
  } catch { /* use built-in list */ }
  const svg = renderProjects(shuffle(projects), { sync: stamp() });
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.status(200).send(svg);
}
