import { readFileSync } from 'node:fs';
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
    ['Does he know finance?', 'He used Python in Voxal.'],
    ['Tell me about it', 'I cannot answer that about Voxal.'],
  ]) {
    router.hear(request);
    router.respond(answer);
  }
  assert.deepEqual(shown, []);
});

test('section questions win over project mentions in every chunk of the reply', () => {
  for (const [question, expected] of Object.entries({
    'What about Python?': 'skills',
    'What frameworks do I use?': 'skills',
    'Tell me about yourself': 'about',
    'What about school?': 'about',
    'What did I study?': 'about',
    'How can I get in touch?': 'contact',
    'Let me see the social links': 'contact',
    'What about the software engineer intern?': 'experience',
    'Can I see the work?': 'projects',
    'Take me to the beginning': 'top',
    'Project shuffle': 'top',
    'Show me the about section': 'about',
    'What languages do I know?': 'skills',
    'What programming languages does he know?': 'skills',
    'Tell me about his skills': 'skills',
    'What is his work experience?': 'experience',
    'What experience does he have in computer vision?': 'experience',
    'Show me his Airflow skills': 'skills',
    'Where did he work?': 'experience',
    'What did he study?': 'about',
    'Did he study finance?': 'about',
    'Tell me about his projects': 'projects',
    'What projects has he worked on?': 'projects',
    'List all his languages': 'skills',
    'Tell me about Pradyun': 'about',
    'How do I contact him?': 'contact',
    'Show me the social links': 'contact',
    'Go back to the top': 'top',
  })) {
    const shown = [];
    const topic = { current: 'voxal' };
    const router = createVoiceRouter(topic, id => shown.push(id));
    router.hear(question);
    router.respond('For example, Voxal');
    router.respond(' and Lotus.');
    assert.deepEqual(shown, [expected], question);
    assert.equal(topic.current, expected);
  }
});

test('explicit project questions take priority over section terms and reply wording', () => {
  const shown = [];
  const router = createVoiceRouter({}, id => shown.push(id));
  router.hear('What languages did he use for Voxal?');
  router.respond('Pulse is another project.');
  router.hear('What does Lotus do?');
  router.respond('Lotus includes insurance comparison.');
  router.hear('Show me his skills');
  router.respond('He used Python on Redline.');
  router.hear('Do not open his experience');
  router.respond('Voxal.');
  assert.deepEqual(shown, ['voxal', 'lotus', 'skills']);
});

test('only explicit standalone commands and known mishearings end a call', () => {
  const examples = JSON.parse(readFileSync('tests/hangup.json', 'utf8'));
  for (const text of examples.end) assert.equal(voiceCommand(text, 'lotus'), 'end', text);
  for (const text of examples.keep) assert.notEqual(voiceCommand(text, 'lotus'), 'end', text);
});
