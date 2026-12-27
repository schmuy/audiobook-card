import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { colors } from "./palette";

const TRACK = {
  height: 8,
  borderRadius: 4,
  background: `linear-gradient(to right, var(--fill-color) var(--fill), ${colors.raised} var(--fill))`,
};
const THUMB = {
  boxSizing: "border-box",
  width: 22,
  height: 22,
  border: "none",
  borderRadius: "50%",
  background: "#fff",
  boxShadow: "0 1px 4px rgba(0,0,0,0.45)",
} as const;

const styles = {
  root: css({
    WebkitAppearance: "none",
    appearance: "none",
    display: "block",
    flex: 1,
    width: "100%",
    minWidth: 0,
    height: 44,
    margin: 0,
    background: "none",
    cursor: "pointer",
    // Dragging sideways moves the slider; up and down still scrolls the page
    touchAction: "pan-y",
    "&::-webkit-slider-runnable-track": TRACK,
    "&::-moz-range-track": TRACK,
    "&::-webkit-slider-thumb": {
      WebkitAppearance: "none",
      marginTop: -7,
      ...THUMB,
    },
    "&::-moz-range-thumb": THUMB,
    "&:focus-visible": {
      outline: `2px solid ${colors.accentText}`,
      borderRadius: 8,
    },
    "&:disabled": { cursor: "not-allowed", opacity: 0.6 },
  }),
};

export type RangeSliderProps = {
  label: string;
  /** Read out instead of the bare number */
  valueText: (value: number) => string;
  value: number;
  max: number;
  step?: number;
  color: string;
  disabled?: boolean;
  /** While dragging; null once let go */
  onDrag?: (value: number | null) => void;
  /** Once let go */
  onCommit: (value: number) => void;
};

export const RangeSlider = ({
  label,
  valueText,
  value,
  max,
  step = 1,
  color,
  disabled,
  onDrag,
  onCommit,
}: RangeSliderProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragged, setDragged] = useState<number | null>(null);
  const shown = dragged ?? value;

  const drag = (next: number | null) => {
    setDragged(next);
    onDrag?.(next);
  };

  const commit = useRef<(value: number) => void>(() => {});
  commit.current = next => {
    drag(null);
    onCommit(next);
  };

  // preact/compat turns onChange into onInput, which fires while dragging
  useEffect(() => {
    const input = inputRef.current;
    const onChange = () => input && commit.current(Number(input.value));
    input?.addEventListener("change", onChange);
    return () => input?.removeEventListener("change", onChange);
  }, []);

  const fraction = max > 0 ? Math.min(1, shown / max) : 0;

  return (
    <input
      ref={inputRef}
      type="range"
      css={styles.root}
      style={{
        "--fill-color": color,
        // The thumb stays inside the track, so its centre lags at the ends
        "--fill": `calc(${fraction * 100}% + ${11 - fraction * 22}px)`,
      }}
      aria-label={label}
      aria-valuetext={valueText(shown)}
      min={0}
      max={max}
      step={step}
      value={shown}
      disabled={disabled}
      onInput={e => drag(Number(e.currentTarget.value))}
    />
  );
};
