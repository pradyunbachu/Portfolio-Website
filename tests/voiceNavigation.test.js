import assert from 'node:assert/strict';
import test from 'node:test';
import { projects } from '../src/data/content.js';
import { voiceCommand, matchTopic, createVoiceRouter } from '../src/data/voiceNavigation.js';

test('project names and common descriptions reach their detail views', () => {
  for (const project of projects) assert.equal(voiceCommand('Open ' + project.title), project.id);
  for (const [phrase, id] of Object.entries({
    'show me the grocery app': 'voxal',
    'take me to the healthcare project': 'lotus',
    'show me the car damage one': 'redline',
    'go to the stock project': 'pulse',
    'pull up the poker game': 'suits',
    'open the voice stress tester': 'voice',
    'show me the risk dashboard': 'risk',
  })) assert.equal(voiceCommand(phrase), id, phrase);
});

test('site sections, aliases and follow-ups', () => {
  for (const id of ['top', 'about', 'projects', 'experience', 'skills', 'contact']) {
    assert.equal(voiceCommand('Go to ' + id), id);
  }
  assert.equal(voiceCommand('Show me the internships'), 'experience');
  assert.equal(voiceCommand('Can I see the tech stack?'), 'skills');
  assert.equal(voiceCommand('Show me that one', matchTopic('Tell me about Lotus')), 'lotus');
  assert.equal(voiceCommand('Show me the project you just mentioned', 'pulse'), 'pulse');
  assert.equal(voiceCommand('Next project', 'voxal'), 'lotus');
  assert.equal(voiceCommand('Show me Lotus and Voxal'), 'projects');
});

test('ordinary questions and negations do not navigate', () => {
  for (const phrase of ['What is Lotus?', 'Do not open Voxal', 'Tell me about the grocery app', 'Stop', 'Show me a recipe']) {
    assert.equal(voiceCommand(phrase, 'pulse'), undefined, phrase);
  }
});

test('closing a project and ending a session are distinct', () => {
  assert.equal(voiceCommand('Close this project'), 'close');
  assert.equal(voiceCommand('Go back'), 'close');
  assert.equal(voiceCommand('End the call.'), 'end');
  assert.equal(voiceCommand('Please hang up.'), 'end');
  assert.equal(voiceCommand("Don't end the call"), undefined);
});

test('an answer identifying a project opens it exactly once, even across speech segments', () => {
  for (const project of projects) {
    const shown = [];
    const router = createVoiceRouter({}, id => shown.push(id));
    router.hear('Tell me about ' + project.title);
    router.respond('The project is');
    router.respond(project.title + '.');
    router.respond(project.title + ' also has other features.');
    assert.deepEqual(shown, [project.id]);
  }
});

test('indirect requests can resolve from the reply, but direct commands do not reopen', () => {
  const shown = [];
  const router = createVoiceRouter({}, id => shown.push(id));
  router.hear('Can you show me the one for tracking expenses?');
  assert.deepEqual(shown, ['voxal']);
  router.respond('Voxal is the project.');
  router.hear('What was his first big app?');
  router.respond('That was Voxal.');
  router.hear('Close it');
  router.respond('Voxal is closed.');
  assert.deepEqual(shown, ['voxal', 'voxal', 'close']);
});

test('negations, comparisons, refusals and generic words never pick a project from a reply', () => {
  const shown = [];
  const router = createVoiceRouter({}, id => shown.push(id));
  for (const [request, answer] of [
    ["Don't open Voxal", 'Voxal is a shopping assistant.'],
    ['Compare them', 'Voxal is one example.'],
    ['What has he built?', 'Voxal and Lotus are two projects.'],
    ['Did he study finance?', 'He worked with stock market data.'],
    ['Tell me about it', 'I cannot answer that about Voxal.'],
  ]) {
    router.hear(request);
    router.respond(answer);
  }
  assert.deepEqual(shown, []);
});
