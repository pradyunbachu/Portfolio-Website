import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';
import { act, createElement } from 'react';
import { projects, contact } from '../src/data/content.js';

const turns = JSON.parse(readFileSync('evals/turns.json', 'utf8'));
const find = selector => document.querySelector(selector);
const click = selector => act(async () => {
  const element = find(selector);
  assert.ok(element, 'Missing ' + selector);
  element.click();
});
let server, dom, root, App, sessions, scrolled;
const cacheDir = mkdtempSync(resolve(tmpdir(), 'portfolio-vite-'));
const endpoint = 'https://voice.invalid/voice';

before(async () => {
  dom = new JSDOM(readFileSync('index.html', 'utf8'), { url: 'https://portfolio.invalid/' });
  const { window } = dom;
  Object.assign(globalThis, {
    window, document: window.document, localStorage: window.localStorage,
    IS_REACT_ACT_ENVIRONMENT: true,
    IntersectionObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: fn => queueMicrotask(fn),
    fetch: async url => {
      assert.equal(url, endpoint);
      return Response.json({ available: true });
    },
  });
  window.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id); };
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new window.Event('close'));
  };
  const fake = resolve('evals/fake-client.js');
  server = await createServer({
    cacheDir, envFile: false,
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    define: { 'import.meta.env.VITE_VOICE_URL': JSON.stringify(endpoint) },
    resolve: { alias: {
      '@pipecat-ai/client-js': fake, '@pipecat-ai/websocket-transport': fake, 'visi-react': fake,
    } },
  });
  ({ default: App } = await server.ssrLoadModule('/src/App.jsx'));
  ({ sessions } = await server.ssrLoadModule('/evals/fake-client.js'));
  // Preload so a click does not race the first transform of the lazy module.
  await server.ssrLoadModule('/src/components/voiceSession.js');
  const { createRoot } = await import('react-dom/client');
  root = createRoot(find('#root'));
});

beforeEach(async t => {
  sessions.length = 0;
  scrolled = [];
  await act(async () => root.render(createElement(App)));
  t.after(async () => { await act(async () => root.render(null)); });
});

after(async () => {
  if (root) await act(async () => root.unmount());
  await server?.close();
  dom?.window.close();
  rmSync(cacheDir, { recursive: true, force: true });
});

test('click sounds start muted and remember an explicit opt-in', async t => {
  const toggle = '.hero-tools button';
  assert.equal(find(toggle).getAttribute('aria-pressed'), 'false');
  let plays = 0;
  globalThis.Audio = class { async play() { plays++; } };
  t.after(() => {
    delete globalThis.Audio;
    localStorage.removeItem('sound');
  });
  await click(toggle);
  assert.equal(localStorage.getItem('sound'), 'on');
  await act(async () => root.render(null));
  await act(async () => root.render(createElement(App)));
  assert.equal(find(toggle).getAttribute('aria-pressed'), 'true');
  await click('.menu button');
  assert.equal(plays, 1);
  await click(toggle);
  assert.equal(localStorage.getItem('sound'), 'off');
});

test('header, visible section order, social links and all project dialogs', async () => {
  assert.deepEqual(Array.from(document.querySelectorAll('main section'), el => el.id),
    ['about', 'projects', 'experience', 'skills']);
  assert.equal(find('.about-link').hash, '#about');
  assert.equal(find('.about-link').textContent.trim(), 'About me');
  assert.equal(find('#navigation').hidden, true);
  await click('[aria-label="Open menu"]');
  assert.equal(find('#navigation').hidden, false);
  assert.deepEqual(Array.from(document.querySelectorAll('#navigation a'), link => link.hash),
    ['#about', '#projects', '#experience', '#skills']);
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    assert.ok(document.getElementById(link.hash.slice(1)), link.hash);
    assert.equal(link.target, '', link.hash);
  }
  for (const { label, url } of contact.links) {
    const link = find('#contact [aria-label="' + label + '"]');
    assert.equal(link.getAttribute('href'), url);
    assert.equal(link.target, label === 'Email' ? '' : '_blank', label);
  }
  for (const project of projects) {
    await click('#project-' + project.id);
    assert.equal(find('dialog[open] h3').textContent, project.title);
    assert.deepEqual(Array.from(document.querySelectorAll('dialog a'), a => a.getAttribute('href')),
      project.links.map(link => link.url));
    for (const link of document.querySelectorAll('dialog a')) {
      assert.equal(link.target, '_blank', link.href);
    }
    await click('.close');
  }
  assert.equal(sessions.length, 0);
});

test('player starts in order and preserves the current project through shuffle', async () => {
  assert.equal(find('.sleeves').ariaLabel, 'Open Voxal');
  await click('[aria-label="Next project"]');
  for (let i = 0; i < 2; i++) {
    await click('[aria-label="Shuffle projects"]');
    assert.equal(find('.sleeves').ariaLabel, 'Open Lotus');
  }
  await click('[aria-label="Project queue"]');
  const queue = Array.from(document.querySelectorAll('.queue button'), b => b.lastChild.textContent);
  assert.deepEqual(queue, projects.map(p => p.title));
});

async function start() {
  assert.equal(find('.ask-guide').getAttribute('aria-pressed'), 'false');
  await click('.ask-guide');
  assert.equal(sessions.length, 1);
  assert.equal(sessions[0].wsUrl, 'wss://voice.invalid/voice');
  assert.match(find('.guide-mic').textContent, /Listening/);
  return sessions[0];
}

function connected(session) {
  assert.equal(sessions.length, 1, 'unexpected reconnect');
  assert.equal(session.disconnects, 0);
  assert.ok(session.isMicEnabled);
  assert.equal(find('.ask-guide').getAttribute('aria-pressed'), 'true');
}

function stopped(session) {
  assert.equal(session.disconnects, 1);
  assert.equal(session.isMicEnabled, false);
  assert.match(find('.guide-mic').textContent, /Mic off/);
}

test('one continuous call through all voice destinations and a spoken hang-up', async () => {
  const session = await start();
  const { onUserInput, onBotOutput } = session.callbacks;
  for (const turn of turns) {
    scrolled.length = 0;
    const text = turn.heard ?? turn.say;
    await act(async () => onUserInput({ text, input_type: 'transcription', final: false }));
    assert.deepEqual(scrolled, [], 'partial transcription moved the page');
    connected(session);
    await act(async () => onUserInput({ text, input_type: 'transcription', final: true }));
    if (turn.destination === 'end') {
      stopped(session);
      continue;
    }
    await act(async () => onBotOutput({ text: turn.reply, spoken_status: 'new' }));
    const project = projects.find(p => p.id === turn.destination);
    const target = project ? 'project-' + project.id : turn.destination;
    assert.deepEqual(scrolled, target === 'close' ? [] : [target], turn.id);
    assert.equal(find('dialog[open] h3')?.textContent, project?.title, turn.id);
    if (project) assert.ok(find('dialog .ask-guide'), turn.id);
    connected(session);
  }
});

test('manual opens, native dialog dismissal, tab changes and tap to end', async () => {
  const session = await start();
  await click('.sleeves');
  assert.ok(find('dialog .ask-guide'));
  await click('.close');
  connected(session);
  await click('#project-lotus');
  await act(async () => {
    document.dispatchEvent(new window.Event('visibilitychange'));
    window.dispatchEvent(new window.Event('scroll'));
    find('dialog').close();
  });
  connected(session);
  await click('#project-pulse');
  await click('dialog .ask-guide');
  await click('.close');
  stopped(session);
});

test('an unavailable service leaves the mic off and permits retry', async t => {
  const fetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = fetch; });
  globalThis.fetch = async () => Response.json({ available: false });
  await click('.ask-guide');
  assert.equal(sessions.length, 0);
  assert.match(find('.guide-label').textContent, /Try again/);
  globalThis.fetch = fetch;
  const session = await start();
  await act(async () => session.callbacks.onDeviceError());
  stopped(session);
  assert.match(find('.guide-label').textContent, /Allow mic/);
});

test('late callbacks cannot navigate or restart after a disconnect', async () => {
  const session = await start();
  await act(async () => session.callbacks.onDisconnected());
  await act(async () => {
    session.callbacks.onUserInput({ final: true, input_type: 'transcription', text: 'Open Lotus' });
    session.callbacks.onBotStartedSpeaking();
  });
  stopped(session);
  assert.equal(find('dialog'), null);
  assert.deepEqual(scrolled, []);
});

test('a final Endicol releases the mic exactly once, even inside a project', async () => {
  const session = await start();
  await click('#project-lotus');
  const input = (text, final) => act(async () => {
    session.callbacks.onUserInput({ text, final, input_type: 'transcription' });
  });
  await input('Endicol', false);
  await input("Don't end the call.", true);
  await input('How do I end the call?', true);
  await act(async () => session.callbacks.onBotOutput({ text: 'Say end the call.' }));
  connected(session);
  await input('Endicol.', true);
  await input('Endicol.', true);
  assert.equal(session.disconnects, 1);
  assert.equal(session.isMicEnabled, false);
  await click('.close');
  stopped(session);
});
