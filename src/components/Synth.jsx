import { useEffect, useRef, useState } from 'react';

const keys = 'asdfghjk';
const pitches = [220, 246.94, 277.18, 329.63, 369.99, 440, 493.88, 554.37];
const voices = [
  { name: 'Felt', harmonics: [1, .26, .06], decay: 1.5 },
  { name: 'Glass', harmonics: [1, .1, .28, .08], decay: 2.6 },
  { name: 'Air', harmonics: [1, .08], decay: 2 },
];

function playNote(audio, pitch, voice) {
  const start = audio.currentTime;
  voice.harmonics.forEach((level, index) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const end = start + voice.decay / (1 + index * .4);
    oscillator.frequency.value = pitch * (index + 1);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(.085 * level, start + .018);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end);
  });
}

export default function Synth() {
  const [voice, setVoice] = useState(0);
  const audio = useRef(null);
  const pads = useRef(null);
  const meter = useRef(null);

  useEffect(() => {
    function handleKey(event) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          document.querySelector('dialog[open]') || pads.current.getBoundingClientRect().bottom < 0) return;
      const index = keys.indexOf(event.key);
      if (index !== -1) pads.current.children[index].click();
    }
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      audio.current?.close();
    };
  }, []);

  function strike(index) {
    audio.current ??= new AudioContext();
    if (audio.current.state === 'suspended') audio.current.resume();
    playNote(audio.current, pitches[index], voices[voice]);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pads.current.children[index].animate(
      [{ transform: 'translateY(4px)' }, { transform: 'translateY(4px)' }, { transform: 'none' }],
      { duration: 190, easing: 'ease-out' }
    );
    Array.from(meter.current.children).forEach((bar, position) => {
      const distance = Math.abs(position - (index * 3 + 3));
      bar.animate([{ transform: `scaleY(${1 + 8 * Math.exp(-distance / 5)})` }, { transform: 'scaleY(1)' }],
        { duration: 600, easing: 'ease-out', delay: distance * 5 });
    });
  }

  return (
    <div className="instrument">
      <div className="synth" role="group" aria-label="Mini synthesizer">
        <div className="panel">
          <button className="voice" onClick={() => setVoice((voice + 1) % voices.length)}
            aria-label={`Change tone, current tone ${voices[voice].name}`}>
            {voices[voice].name} <span aria-hidden="true">↻</span>
          </button>
          <div className="meter" ref={meter} aria-hidden="true">
            {Array.from({ length: 28 }, (_, i) => <i key={i} />)}
          </div>
          <div className="speaker" aria-hidden="true" />
        </div>
        <div className="notes" ref={pads}>
          {Array.from(keys, (key, index) => (
            <button key={key} aria-keyshortcuts={key} onClick={() => strike(index)}
              onPointerEnter={event => {
                if (event.pointerType === 'mouse' && event.buttons === 1) strike(index);
              }}>{key}</button>
          ))}
        </div>
      </div>
      <p className="hint">Tap a key or type the letters shown</p>
    </div>
  );
}
