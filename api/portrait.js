// Vercel serverless function: GET /api/portrait
// Serves one of the animated ASCII portraits in portraits/ at random, with no caching,
// so every page refresh can show a different photo.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'portraits');

export default async function handler(req, res) {
  const files = (await readdir(DIR)).filter((f) => /^portrait-\d+\.svg$/.test(f));
  const pick = files[Math.floor(Math.random() * files.length)];
  const svg = await readFile(path.join(DIR, pick), 'utf8');
  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.status(200).send(svg);
}
