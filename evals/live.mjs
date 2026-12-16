// Read-only production checks. No WebSocket, microphone or model call.
import assert from 'node:assert/strict';
import { publicAssets, pageAssets, voiceChunk } from './assets.mjs';

const site = 'https://pradyunbachu.com';
const endpoint = process.env.VITE_VOICE_URL ?? 'https://pradyun-voice.vercel.app/voice';
const expected = process.env.EXPECTED_ENTRY;

async function request(url, headers = {}) {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
    const content = Buffer.from(await response.arrayBuffer());
    return { response, content };
  } catch (error) {
    throw new Error('Request failed for ' + new URL(url).pathname + ' (' + error.name + ')', { cause: error });
  }
}

async function get(path, mime) {
  const { response, content } = await request(site + path);
  assert.equal(response.status, 200, path + ' HTTP ' + response.status);
  const type = response.headers.get('content-type') || '';
  assert.match(type, mime, path + ' unexpected type ' + type);
  assert.ok(content.byteLength, path + ' is empty');
  return content;
}

const html = (await get('/', /text\/html/)).toString();
const assets = pageAssets(html);
const entry = assets.find(file => file.endsWith('.js'));
assert.ok(entry, 'Missing JS entry');
if (expected) assert.equal(entry, expected, 'Pages is serving a different release');
assert.ok(assets.includes('/favicon.svg'), 'Favicon is missing');
assert.ok(assets.some(file => file.endsWith('.css')), 'Missing stylesheet');
const script = (await get(entry, /javascript/)).toString();
const files = new Set([...assets, ...publicAssets]);
files.delete(entry);
await Promise.all([...files].map(path => get(path,
  path.endsWith('.css') ? /text\/css/ :
  path.endsWith('.wav') ? /audio/ :
  path.endsWith('.woff2') ? /font|octet-stream/ : /image\//)));
console.log('Verified', entry, 'and', files.size, 'linked assets');
const chunk = voiceChunk(script);
assert.equal(Boolean(chunk), Boolean(endpoint), 'Live voice configuration differs');
if (endpoint) {
  const voice = await get('/assets/' + chunk, /javascript/);
  assert.ok(voice.includes(endpoint), 'Published voice endpoint differs');
  console.log('Verified Visi bundle. Checking service availability');
  const { response, content } = await request(endpoint, { Origin: site });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), site);
  assert.equal(JSON.parse(content).available, true, 'Visi is currently unavailable');
  console.log('Verified Visi bundle, service availability and site origin');
}
