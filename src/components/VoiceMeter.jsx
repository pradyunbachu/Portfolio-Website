export default function VoiceMeter({ meter, speaking = false }) {
  return (
    <span className="voice-meter" aria-hidden="true" ref={meter} data-speaking={speaking}>
      {[0.35, 0.65, 1, 0.55, 0.85, 0.45, 0.25].map(height => (
        <i key={height} style={{ '--height': height }} />
      ))}
    </span>
  );
}
