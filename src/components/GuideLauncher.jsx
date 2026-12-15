import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { guideOptions, ink } from '../data/guideStyles';
import { createVisi, Visi } from 'visi-react';
import VoiceMeter from './VoiceMeter';
import './guide.css';

export default function GuideLauncher({ onNavigate, project, dialogHost }) {
  const [face] = useState(() => createVisi(guideOptions(ink)));
  const topic = useRef();
  useEffect(() => {
    if (project) topic.current = project.id;
  }, [project]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const meter = useRef(null);
  const session = useRef(null);
  const active = Boolean(status);

  const end = useCallback((message = '') => {
    session.current?.abort();
    session.current = null;
    setStatus('');
    setError(message);
    meter.current?.style.removeProperty('--level');
    face.idle();
    face.feel(message ? 'unsure' : 'warm');
  }, [face]);

  useEffect(() => {
    function leave() {
      if (session.current) end();
    }
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [end]);

  async function toggle() {
    if (session.current) return end();
    const controller = new AbortController();
    session.current = controller;
    topic.current = project?.id;
    setError('');
    setStatus('Connecting');
    face.think();
    try {
      const { connectVoice } = await import('./voiceSession');
      if (controller.signal.aborted) return;
      await connectVoice({
        signal: controller.signal,
        onEnd: end,
        onNavigate,
        topic,
        onLevel(level) {
          meter.current?.style.setProperty('--level', level);
          face.voice(level);
        },
        onStatus(next) {
          setStatus(next);
          if (next === 'Listening') face.listen();
          if (next === 'Thinking') face.think();
          if (next === 'Speaking') {
            face.speak();
            face.accent('soft-nod');
          }
        },
      });
    } catch {
      if (!controller.signal.aborted) end('Try again');
    }
  }

  const mic = !active ? 'Mic off' : status === 'Connecting' ? 'Starting…'
    : status === 'Listening' ? 'Listening' : 'Mic on';

  const button = (
    <button className="ask-guide" onClick={toggle} aria-pressed={active}
      title={active ? 'End voice session' : 'Start voice chat. Deepgram processes your audio.'}
      onPointerEnter={() => { if (!active) face.feel('delighted', { hold: 1.5 }); }}>
      <span className="guide-label">
        {active ? <span>{status === 'Listening' ? 'Mic on' : status}<br />Tap to end</span> : error || 'Ask about my experience'}
      </span>
      <span className="guide-avatar" aria-hidden="true"><Visi visi={face} /></span>
      <VoiceMeter meter={meter} speaking={status === 'Speaking'} />
      <span className="guide-mic" role="status">
        <svg aria-hidden="true" viewBox="0 0 20 20" width="13" height="13" stroke="currentColor" strokeWidth="1.7" fill="none" strokeLinecap="round">
          <rect x="7" y="2" width="6" height="10" rx="3" />
          <path d="M4 9a6 6 0 0 0 12 0M10 15v3" />
          {!active && <path d="M2 2l16 16" />}
        </svg>
        {mic}
      </span>
    </button>
  );
  // A modal makes everything outside it inert. Move only the button, keeping
  // the call and its Visi store mounted while project details change.
  if (dialogHost) return active ? createPortal(button, dialogHost) : null;
  return button;
}
