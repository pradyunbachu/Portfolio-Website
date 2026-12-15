import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import './export.mjs';

// Keep the upload separate from the site, local credentials and virtual environment.
const output = new URL('../.voice-vercel/', import.meta.url);
mkdirSync(output, { recursive: true });
for (const file of ['server.py', 'requirements.txt', 'portfolio.json']) {
  copyFileSync(new URL(file, import.meta.url), new URL(file, output));
}
writeFileSync(new URL('.python-version', output), '3.12\n');
writeFileSync(new URL('vercel.json', output), JSON.stringify({
  functions: { 'server.py': { maxDuration: 300, includeFiles: 'portfolio.json' } },
}, null, 2) + '\n');
