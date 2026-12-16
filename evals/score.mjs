import { createVoiceRouter } from '../src/data/voiceNavigation.js';

function normalize(value) {
  return ' ' + value.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
}

// Keep one topic across turns, exactly as a visitor would during a call.
export function scoreConversation(cases, observations) {
  let actions;
  const router = createVoiceRouter({}, id => actions.push(id), () => actions.push('end'));
  return cases.map((turn, index) => {
    actions = [];
    const errors = [];
    const actual = observations[index];
    const result = { id: turn.id, expected: turn.destination, actions, errors };
    if (!actual || actual.id !== turn.id) {
      errors.push('Missing or out-of-order turn');
      return result;
    }
    const { transcript, replies, audio, firstAudioMs } = actual;
    if (!transcript?.trim()) errors.push('No final transcription');
    else router.hear(transcript);
    for (const reply of replies) router.respond(reply);
    if (actions.length !== 1 || actions[0] !== turn.destination) {
      errors.push('Expected ' + turn.destination + ', received ' + (actions.join(', ') || 'no action'));
    }
    if (turn.destination === 'end') return result;

    result.firstAudioMs = firstAudioMs;
    if (!audio) errors.push('No audible reply signal');
    const answer = normalize(replies.join(' '));
    const contains = term => answer.includes(normalize(term));
    if (!answer.trim()) errors.push('No reply text');
    for (const term of turn.all ?? []) if (!contains(term)) errors.push('Missing ' + term);
    if (turn.any && !turn.any.some(contains)) errors.push('Expected one of ' + turn.any.join(', '));
    for (const term of turn.exclude ?? []) if (contains(term)) errors.push('Unexpected ' + term);
    return result;
  });
}
