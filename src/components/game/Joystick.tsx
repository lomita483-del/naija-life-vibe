import { useRef, useState, type PointerEvent as RPointerEvent } from "react";

/** Analogue thumb stick. Writes x (right = +1) and y (up = +1) into `value` while held and zero on release. */
export type StickValue = { x: number; y: number };
export function Joystick({ value, size = 120, className = "" }: { value: StickValue; size?: number; className?: string }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const dragging = useRef(false);
  const R = size / 2 - 22;
  const set = (e: RPointerEvent) => {
    const r = base.current!.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    setKnob([dx, dy]);
    value.x = Math.abs(dx) < 4 ? 0 : dx / R;
    value.y = Math.abs(dy) < 4 ? 0 : -dy / R;
  };
  const end = () => { setKnob([0, 0]); value.x = 0; value.y = 0; };
  return (
    <div
      ref={base}
      style={{ width: size, height: size }}
      className={"pointer-events-auto relative touch-none select-none rounded-full border-2 border-white/40 bg-black/30 shadow-xl backdrop-blur " + className}
      onPointerDown={e => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); set(e); }}
      onPointerMove={e => { if (dragging.current) set(e); }}
      onPointerUp={e => { dragging.current = false; end(); }}
      onPointerCancel={() => { dragging.current = false; end(); }}
      onLostPointerCapture={() => { dragging.current = false; end(); }}
    >
      <div className="absolute inset-3 rounded-full border border-white/15" />
      <div
        className="absolute left-1/2 top-1/2 h-[46px] w-[46px] rounded-full border-2 border-white bg-white/85 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob[0]}px), calc(-50% + ${knob[1]}px))` }}
      />
    </div>
  );
}
