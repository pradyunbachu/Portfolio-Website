import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreConversation } from '../evals/score.mjs';
import { sections } from '../src/data/voiceNavigation.js';

const cases = JSON.parse(readFileSync('evals/turns.json', 'utf8'));
const skills = cases.find(c => c.id === 'languages-after-voxal');
const good = { id: skills.id, transcript: skills.say, replies: ['Python, Java', 'and SQL.'], audio: true };

test('conversation covers each section, unique IDs and a final hang-up', () => {
  assert.equal(new Set(cases.map(c => c.id)).size, cases.length);
  for (const section of Object.keys(sections)) assert.ok(cases.some(c => c.destination === section));
  assert.equal(cases.at(-1).destination, 'end');
});

test('a correct route cannot hide a wrong answer, silence or missing turn', () => {
  const score = observation => scoreConversation([skills], [observation])[0].errors;
  assert.deepEqual(score(good), []);
  assert.deepEqual(score({ ...good, replies: ['Python, JavaScript and SQL on Voxal'] }),
    ['Missing java', 'Unexpected voxal']);
  assert.deepEqual(score({ ...good, audio: false }), ['No audible reply signal']);
  assert.match(score({ ...good, transcript: 'Open Lotus' })[0], /received lotus/);
  assert.ok(score(undefined).length);
});

test('a spoken refusal to close is a failure even when the dialog closes', () => {
  const close = cases.find(c => c.id === 'close');
  const result = scoreConversation([close], [{
    id: close.id, transcript: close.say, replies: ['I can’t close that project myself.'], audio: true,
  }])[0];
  assert.deepEqual(result.actions, ['close']);
  assert.ok(result.errors.length);
});
