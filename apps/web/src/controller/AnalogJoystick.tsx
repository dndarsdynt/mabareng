import { useRef, useState, type PointerEvent } from "react";
import type { JoystickPayload } from "@party/shared";

interface AnalogJoystickProps {
  size?: number;
  deadzone?: number;
  throttleMs?: number;
  onMove: (vector: JoystickPayload, forceReliable?: boolean) => void;
}

export function AnalogJoystick({
  size = 186,
  deadzone = 0.08,
  throttleMs = 40,
  onMove,
}: AnalogJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lastEmitAt = useRef(0);
  const lastSent = useRef<JoystickPayload>({ x: 0, y: 0 });
  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const knobSize = Math.round(size * 0.44);
  const maxTravel = (size - knobSize) * 0.5 + 8;

  const emitVector = (nx: number, ny: number, forceReliable = false) => {
    const now = performance.now();
    const dx = Math.abs(nx - lastSent.current.x);
    const dy = Math.abs(ny - lastSent.current.y);
    if (!forceReliable) {
      if (now - lastEmitAt.current < throttleMs) return;
      if (dx < 0.025 && dy < 0.025) return;
    }
    lastEmitAt.current = now;
    lastSent.current = { x: nx, y: ny };
    onMove({ x: nx, y: ny }, forceReliable);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(dist, maxTravel);
    const angle = Math.atan2(rawDy, rawDx);
    const px = Math.cos(angle) * clamped;
    const py = Math.sin(angle) * clamped;

    const normMag = clamped / maxTravel;
    let nx = 0;
    let ny = 0;
    if (normMag >= deadzone) {
      const scaled = (normMag - deadzone) / (1 - deadzone);
      nx = Math.round(Math.cos(angle) * scaled * 1000) / 1000;
      ny = Math.round(Math.sin(angle) * scaled * 1000) / 1000;
    }

    setKnob({ x: px, y: py, active: true });
    emitVector(nx, ny, false);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const releasePointer = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setKnob({ x: 0, y: 0, active: false });
    emitVector(0, 0, true);
  };

  return (
    <div
      ref={padRef}
      className="analog-pad"
      style={{ width: size, height: size }}
      role="application"
      aria-label="Joystick analog virtual"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releasePointer}
      onPointerCancel={releasePointer}
    >
      <span className="analog-tick tick-n" aria-hidden="true" />
      <span className="analog-tick tick-s" aria-hidden="true" />
      <span className="analog-tick tick-w" aria-hidden="true" />
      <span className="analog-tick tick-e" aria-hidden="true" />
      <span
        className={`analog-knob ${knob.active ? "active" : ""}`}
        style={{
          width: knobSize,
          height: knobSize,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        aria-hidden="true"
      >
        <span className="analog-knob-cap" />
      </span>
    </div>
  );
}
