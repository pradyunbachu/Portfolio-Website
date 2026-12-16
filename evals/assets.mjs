import { projects, experience } from '../src/data/content.js';

export const publicAssets = new Set([
  '/favicon.svg', '/favicon.png', '/apple-touch-icon.png', '/geist.woff2', '/thock.wav',
  ...experience.map(job => '/experience/' + job.logo),
  ...projects.flatMap(p => [...(p.images ?? []), p.cover].filter(Boolean)
    .map(name => '/projects/' + name + '.jpg')),
]);

export function pageAssets(html) {
  return [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(match => match[1]);
}

export function voiceChunk(script) {
  return script.match(/import\("\.\/(voiceSession-[\w-]+\.js)"\)/)?.[1];
}
