import { useEffect, useRef, useState } from 'react';

// A field of dots sampled from two intersecting standing waves.
export function Dots() {
  const canvas = useRef(null);
  const pointer = useRef({ x: .53, y: .55 });
  const [pattern, setPattern] = useState(0);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let x = .5;
    let y = .5;
    function draw() {
      const { clientWidth: width, clientHeight: height } = surface;
      const ratio = Math.min(2, window.devicePixelRatio);
      if (surface.width !== Math.round(width * ratio) || surface.height !== Math.round(height * ratio)) {
        surface.width = Math.round(width * ratio);
        surface.height = Math.round(height * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const speed = reduced.matches ? 1 : .13;
      x += (pointer.current.x - x) * speed;
      y += (pointer.current.y - y) * speed;
      const m = [3, 5, 2][pattern] + x;
      const n = [1, 2, 4][pattern] + y;
      const spacing = width > 440 ? 5 : 3.7;
      ctx.fillStyle = '#2e3535';
      ctx.beginPath();
      for (let i = spacing; i < width; i += spacing) {
        const u = (i / width - .5) * Math.PI;
        const a = Math.cos(m * u);
        const b = Math.cos(n * u);
        for (let j = spacing; j < height; j += spacing) {
          const v = (j / height - .5) * Math.PI;
          const wave = a * Math.cos(n * v) - b * Math.cos(m * v);
          const radius = spacing * (.06 + .45 * Math.exp(-5 * wave * wave)) * Math.cos(u) * Math.cos(v);
          if (radius < .19) continue;
          ctx.moveTo(i + radius, j);
          ctx.arc(i, j, radius, 0, Math.PI * 2);
        }
      }
      ctx.fill();
      frame = null;
      if (Math.hypot(pointer.current.x - x, pointer.current.y - y) > .001) schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function move(event) {
      const bounds = surface.getBoundingClientRect();
      pointer.current = {
        x: (event.clientX - bounds.left) / bounds.width * 3 - 1,
        y: (event.clientY - bounds.top) / bounds.height * 3 - 1,
      };
      schedule();
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(surface);
    surface.addEventListener('pointermove', move);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      surface.removeEventListener('pointermove', move);
    };
  }, [pattern]);

  return (
    <div className="dots">
      <button aria-label="Change wave pattern" onClick={() => setPattern((pattern + 1) % 3)}>
        <canvas ref={canvas} />
      </button>
      <p className="hint">Move across the dots or tap to change the pattern</p>
    </div>
  );
}
