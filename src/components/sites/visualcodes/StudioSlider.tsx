"use client";

import { useRef } from "react";
import { RotateCcw } from "lucide-react";

interface StudioSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  formatValue: (v: number) => string;
  onChange: (v: number) => void;
  onDragStateChange?: (dragging: boolean) => void;
}

export function StudioSlider({
  label,
  value,
  min,
  max,
  step,
  defaultValue,
  formatValue,
  onChange,
  onDragStateChange,
}: StudioSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  const isChanged = Math.abs(value - defaultValue) > 0.0001;

  const updateFromPointer = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + ratio * (max - min);
    const snapped = Math.round(raw / step) * step;
    const clamped = Math.max(min, Math.min(max, Number(snapped.toFixed(4))));
    onChange(clamped);
  };

  return (
    <div className="studio-slider-row">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onDoubleClick={() => onChange(defaultValue)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onDragStateChange?.(true);
          updateFromPointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) {
            updateFromPointer(e.clientX);
          }
        }}
        onPointerUp={() => onDragStateChange?.(false)}
        onPointerCancel={() => onDragStateChange?.(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(Math.min(max, Number((value + step).toFixed(4))));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(Math.max(min, Number((value - step).toFixed(4))));
          } else if (e.key === "Home") {
            e.preventDefault();
            onChange(defaultValue);
          }
        }}
        title="Drag to adjust, double-click to reset"
        className="studio-slider-track"
      >
        <div
          aria-hidden="true"
          className="studio-slider-fill"
          style={{ width: `${pct}%` }}
        />
        <span className="studio-slider-label">{label}</span>
        <span className="studio-slider-value">{formatValue(value)}</span>
      </div>

      {isChanged && (
        <button
          type="button"
          onClick={() => onChange(defaultValue)}
          aria-label={`Reset ${label}`}
          title={`Reset ${label}`}
          className="studio-slider-reset"
        >
          <RotateCcw size={13} strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}
