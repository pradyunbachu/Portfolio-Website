import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { scoreConversation } from './score.mjs';

const mode = process.argv[2] ?? 'offline';
const report = { mode, started: new Date().toISOString(), checks: [] };
const venv = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python';
const python = process.env.EVAL_PYTHON || (existsSync(venv) ? venv : 'python3');
const node = process.execPath;
const tests = readdirSync('tests').filter(file => file.endsWith('.test.js')).map(file => 'tests/' + file);

function check(name, executable, args, format = 'terminal') {
  const start = Date.now();
  console.log('\nRunning ' + name);
  const live = format === 'progress';
  const score = format === 'conversation';
  const child = spawnSync(executable, args, {
    stdio: ['ignore', score || live ? 'pipe' : 'inherit', 'inherit'], encoding: 'utf8', timeout: 360000,
  });
  const result = { name, passed: child.status === 0, durationMs: Date.now() - start };
  if (child.error) console.error(child.error.message);
  if (live) {
    result.progress = (child.stdout ?? '').trim().split('\n').filter(Boolean);
    for (const line of result.progress) console.log(line);
  }
  if (score) {
    const cases = JSON.parse(readFileSync('evals/turns.json', 'utf8'));
    const rows = [];
    for (const line of (child.stdout ?? '').split('\n').filter(Boolean)) {
      try {
        rows.push(JSON.parse(line));
      } catch {
        result.passed = false;
        console.error('Invalid output from the speech probe');
        break;
      }
    }
    report.turns = scoreConversation(cases, rows);
    result.passed &&= rows.length === cases.length && report.turns.every(turn => !turn.errors.length);
    console.table(report.turns.map(t => ({
      turn: t.id, expected: t.expected, actual: t.actions.join(', '),
      firstAudioMs: t.firstAudioMs ?? '—', result: t.errors.join(' / ') || 'PASS',
    })));
  }
  report.checks.push(result);
  return result.passed;
}

if (mode === 'offline') {
  check('React, voice navigation, scoring and production builds', node, ['--test', ...tests]);
  if (check('Public voice data export', node, ['voice/export.mjs'])) {
    check('Voice service and turn handling', python, ['-m', 'unittest', 'voice.test_turns', 'evals.test_voice']);
  }
} else if (mode === 'live' || mode === 'voice') {
  if (mode === 'voice' && process.env.VITE_VOICE_URL !== undefined &&
      process.env.VITE_VOICE_URL !== 'https://pradyun-voice.vercel.app/voice') {
    console.error('The synthetic call requires the production Visi endpoint.');
    report.checks.push({ name: 'Production voice configuration', passed: false });
  } else if (check('Published site and endpoint', node, ['evals/live.mjs'], 'progress') && mode === 'voice') {
    check('Synthetic production call', python, ['evals/voice.py'], 'conversation');
  }
} else {
  throw new Error('Choose offline, live or voice');
}

report.passed = report.checks.every(c => c.passed);
mkdirSync('.eval-results', { recursive: true });
const file = '.eval-results/' + mode + '.json';
writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
console.table(report.checks, ['name', 'passed', 'durationMs']);
console.log((report.passed ? 'PASS' : 'FAIL') + ' — ' + file);
if (!report.passed) process.exitCode = 1;
