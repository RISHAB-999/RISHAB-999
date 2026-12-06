// Vercel serverless function: GET /api/hero
// Renders the hero with the sky for the current time in Rishab's timezone and a random portrait.
// No caching, so every refresh gets the live sky (and possibly a different photo).
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { renderHero } from '../lib/hero.js';

const DIR = path.join(process.cwd(), 'portraits');

export default async function handler(req, res) {
  const files = (await readdir(DIR)).filter((f) => /^portrait-\d+\.svg$/.test(f));
  const pick = files[Math.floor(Math.random() * files.length)];
  const portraitSvg = pick ? await readFile(path.join(DIR, pick), 'utf8') : '';
  const svg = renderHero({ now: new Date(), portraitSvg });
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.status(200).send(svg);
}
