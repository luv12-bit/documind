import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * CursorTrail – renders two large, blurred radial-gradient blobs that
 * smoothly follow the mouse with a configurable lag (inspired by the
 * aurora / glow-blob effect in the reference screenshots).
 *
 * The primary blob is a vivid indigo/violet, the secondary is a deeper
 * purple, giving depth and the "flowing smoke" look.
 */
export default function CursorTrail() {
  // We use refs so the animation loop never needs to re-render React
  const blob1Ref = useRef(null);
  const blob2Ref = useRef(null);

  // Current interpolated positions for the two blobs
  const pos1 = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const pos2 = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  // Target (actual mouse) position
  const target = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });

  const rafId = useRef(null);

  useEffect(() => {
    const onMove = (e) => {
      target.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('mousemove', onMove);

    const lerp = (a, b, t) => a + (b - a) * t;

    const tick = () => {
      // Primary blob: faster follow (t = 0.08)
      pos1.current.x = lerp(pos1.current.x, target.current.x, 0.08);
      pos1.current.y = lerp(pos1.current.y, target.current.y, 0.08);

      // Secondary blob: slower follow (t = 0.04) for depth / trail feeling
      pos2.current.x = lerp(pos2.current.x, target.current.x, 0.04);
      pos2.current.y = lerp(pos2.current.y, target.current.y, 0.04);

      if (blob1Ref.current) {
        blob1Ref.current.style.transform = `translate(${pos1.current.x - 250}px, ${pos1.current.y - 250}px)`;
      }
      if (blob2Ref.current) {
        blob2Ref.current.style.transform = `translate(${pos2.current.x - 350}px, ${pos2.current.y - 350}px)`;
      }

      rafId.current = requestAnimationFrame(tick);
    };

    rafId.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      cancelAnimationFrame(rafId.current);
    };
  }, []);

  const base = {
    position: 'fixed',
    top: 0,
    left: 0,
    borderRadius: '50%',
    pointerEvents: 'none',
    willChange: 'transform',
    zIndex: -1,
  };

  const blob1Style = {
    ...base,
    width: 500,
    height: 500,
    background:
      'radial-gradient(circle, rgba(99,102,241,0.55) 0%, rgba(139,92,246,0.30) 40%, transparent 70%)',
    filter: 'blur(60px)',
  };

  const blob2Style = {
    ...base,
    width: 700,
    height: 700,
    background:
      'radial-gradient(circle, rgba(109,40,217,0.40) 0%, rgba(76,29,149,0.20) 45%, transparent 70%)',
    filter: 'blur(90px)',
  };

  return createPortal(
    <>
      <div ref={blob1Ref} style={blob1Style} />
      <div ref={blob2Ref} style={blob2Style} />
    </>,
    document.body
  );
}
