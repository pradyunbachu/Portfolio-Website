import { matchTopic, voiceCommand, keywords } from '../data/voiceNavigation';
import { PipecatClient } from '@pipecat-ai/client-js';
import { WebSocketTransport, WavMediaManager } from '@pipecat-ai/websocket-transport';

const endpoint = import.meta.env.VITE_VOICE_URL || 'http://127.0.0.1:7860/voice';
const wsUrl = endpoint.replace(/^http/, 'ws');

// WavMediaManager queues PCM without emitting remote volume events.
class GuideAudio extends WavMediaManager {
  constructor(onLevel) {
    super(512, 16000);
    this.onLevel = onLevel;
  }

  bufferBotAudio(data, id) {
    const samples = super.bufferBotAudio(data, id);
    if (!samples?.length) return samples;
    let energy = 0;
    for (const sample of samples) energy += sample * sample;
    const rms = Math.sqrt(energy / samples.length) / 32768;
    this.onLevel(Math.min(1, rms * 7));
    return samples;
  }

  interruptBotAudio() {
    this.onLevel(0);
    return super.interruptBotAudio();
  }
}

export async function connectVoice({ signal, onStatus, onLevel, onEnd, topic, onNavigate }) {
  let reply = '';
  function handleSpeech({ text, final, input_type }) {
    if (!final || input_type !== 'transcription') return;
    const command = voiceCommand(text, topic.current);
    if (command === 'end') return onEnd();
    if (command) onNavigate(command);
    if (command !== 'close') topic.current = command ?? matchTopic(text) ?? topic.current;
  }

  // Vercel limits each connection to five minutes. Renew between turns.
  while (!signal.aborted) {
    const connection = new AbortController();
    const close = () => connection.abort();
    signal.addEventListener('abort', close, { once: true });
    let listening = false;
    let speaking = false;
    let renewalDue = false;
    const renew = setTimeout(() => {
      renewalDue = true;
      if (listening && !speaking) close();
    }, 255000);
    const deadline = setTimeout(close, 285000);
    try {
      await runConnection({
        signal: connection.signal, onLevel, onEnd, handleSpeech,
        onSpeech: value => { speaking = value; },
        onReply(text) {
          reply += ' ' + text;
          const mentioned = matchTopic(reply);
          if (keywords[mentioned]) topic.current = mentioned;
        },
        onStatus(status) {
          if (status === 'Thinking') reply = '';
          listening = status === 'Listening';
          if (renewalDue && listening && !speaking) close();
          else onStatus(status);
        },
      });
    } finally {
      clearTimeout(renew);
      clearTimeout(deadline);
      signal.removeEventListener('abort', close);
      close();
    }
    if (!signal.aborted) onStatus('Connecting');
  }
}

async function runConnection({ signal, onStatus, onLevel, onEnd, handleSpeech, onReply, onSpeech }) {
  const response = await fetch(endpoint, { signal });
  if (!response.ok || !(await response.json()).available) throw new Error('Guide unavailable');
  if (signal.aborted) return;

  const active = callback => (...args) => {
    if (!signal.aborted) callback(...args);
  };
  const listen = active(() => onStatus('Listening'));
  const client = new PipecatClient({
    transport: new WebSocketTransport({ mediaManager: new GuideAudio(active(onLevel)) }),
    enableCam: false,
    enableMic: true,
    callbacks: {
      onTrackStarted(track) {
        if (signal.aborted) track.stop();
        else if (track.kind === 'audio') onStatus('Starting');
      },
      onBotReady: active(() => {
        if (client.isMicEnabled) listen();
        else onEnd('Allow mic');
      }),
      onUserInput: active(handleSpeech),
      onBotOutput: active(({ text, spoken_status }) => {
        if (!spoken_status || spoken_status === 'new') onReply(text);
      }),
      onUserStartedSpeaking: active(() => {
        onSpeech(true);
        listen();
      }),
      onUserStoppedSpeaking: active(() => onSpeech(false)),
      onBotInterrupted: listen,
      onBotLlmStarted: active(() => onStatus('Thinking')),
      onBotStartedSpeaking: active(() => onStatus('Speaking')),
      onBotStoppedSpeaking: listen,
      onDeviceError: active(() => onEnd('Allow mic')),
      onError: active(() => onEnd('Try again')),
      onDisconnected: active(() => onEnd()),
    },
  });
  signal.addEventListener('abort', () => {
    client.tracks().local.audio?.stop();
    client.disconnect().catch(() => {});
  }, { once: true });
  await client.connect({ wsUrl });
  if (!signal.aborted) await new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }));
}
