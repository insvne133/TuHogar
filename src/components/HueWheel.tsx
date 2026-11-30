import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

const SIZE = 220;
const RING = 30;

/** Ruota della tonalità: si trascina il cursore o si usano le frecce della tastiera. */
export function HueWheel({ hue, onChange, label, hint }: { hue: number; onChange: (h: number) => void; label: string; hint: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const fromPointer = (e: PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    // 0° in alto, senso orario (come la conic-gradient)
    const deg = (Math.atan2(x, -y) * 180) / Math.PI;
    onChange(Math.round((deg + 360) % 360));
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 15 : 3;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange((hue + step) % 360);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange((hue - step + 360) % 360);
    else return;
    e.preventDefault();
  };

  const rad = (hue * Math.PI) / 180;
  const radius = SIZE / 2 - RING / 2;
  const kx = SIZE / 2 + radius * Math.sin(rad);
  const ky = SIZE / 2 - radius * Math.cos(rad);

  return (
    <div className="wheel-wrap">
      <div
        ref={ref}
        className="wheel"
        style={{ width: SIZE, height: SIZE, ['--ring' as string]: `${RING}px` }}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={hue}
        aria-valuetext={`${hue}°`}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <div className="wheel-center" style={{ background: `hsl(${hue} 75% 55%)` }}>
          <span>{hue}°</span>
        </div>
        <span className="wheel-knob" style={{ left: kx, top: ky, background: `hsl(${hue} 90% 55%)` }} />
      </div>
      <p className="hint">{hint}</p>
    </div>
  );
}
