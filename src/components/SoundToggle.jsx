import { useEffect, useState } from 'react';

export default function SoundToggle() {
  const [enabled, setEnabled] = useState(() => localStorage.getItem('sound') !== 'off');

  useEffect(() => {
    if (!enabled) return;
    const sound = new Audio('/thock.wav');
    sound.volume = .45;
    function play(event) {
      if (event.target.closest('.notes, .ask-guide')) return;
      if (!event.target.closest('button, a[href], summary')) return;
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
    document.addEventListener('click', play, true);
    return () => document.removeEventListener('click', play, true);
  }, [enabled]);

  function toggle() {
    localStorage.setItem('sound', enabled ? 'off' : 'on');
    setEnabled(!enabled);
  }

  return (
    <button onClick={toggle} aria-label="Click sounds" aria-pressed={enabled}
      title={enabled ? 'Mute click sounds' : 'Enable click sounds'}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M3 9h4l5-4v14l-5-4H3z" />
        <path d={enabled ? 'M16 9q3 3 0 6M19 6q6 6 0 12' : 'M16 10l5 5m0-5-5 5'} />
      </svg>
    </button>
  );
}
