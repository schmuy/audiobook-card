import { css } from "@emotion/react";
import { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Icon } from "@components";
import { formatTrackTime, getHass } from "@utils";
import { colors, shared } from "./palette";

const MINUTES = [15, 30, 45, 60];

const styles = {
  root: css({ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }),
  button: css({ padding: "0 16px", fontVariantNumeric: "tabular-nums" }),
  option: css({ flex: 1, minWidth: 0, padding: "0 4px" }),
  active: css({ color: colors.accentText }),
};

export type SleepTimerProps = {
  /** Timer helper; an automation pauses the player when it finishes */
  timerId: string;
  run: (action: () => Promise<unknown>) => void;
  /** Shown beside the button, and hidden while choosing a time */
  children: ComponentChildren;
};

export const SleepTimer = ({ timerId, run, children }: SleepTimerProps) => {
  const [isChoosing, setIsChoosing] = useState(false);
  const [, setTick] = useState(0);
  const timer = getHass().states[timerId];
  const isActive = timer?.state === "active";
  const finishesAt = isActive
    ? new Date(timer.attributes.finishes_at).getTime()
    : 0;

  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => setTick(tick => tick + 1), 1000);
    return () => clearInterval(interval);
  }, [isActive]);

  const call = (service: "start" | "cancel", data = {}) => {
    setIsChoosing(false);
    run(() =>
      getHass().callService("timer", service, { entity_id: timerId, ...data })
    );
  };

  if (!isChoosing) {
    const remaining = formatTrackTime((finishesAt - Date.now()) / 1000);
    return (
      <div css={styles.root}>
        {children}
        <button
          type="button"
          css={[
            shared.button,
            shared.pill,
            shared.pillRaised,
            styles.button,
            isActive && styles.active,
          ]}
          aria-label={
            !timer
              ? "Sleep timer not found"
              : isActive
                ? `Stops in ${remaining}`
                : "Sleep timer"
          }
          disabled={!timer || timer.state === "unavailable"}
          onClick={() => setIsChoosing(true)}
        >
          <Icon size="x-small" icon="mdi:weather-night" />
          {!timer ? "No timer" : isActive ? remaining : "Sleep"}
        </button>
      </div>
    );
  }

  const optionStyles = [
    shared.button,
    shared.pill,
    shared.pillRaised,
    styles.option,
  ];

  return (
    <div css={styles.root} role="group" aria-label="Sleep timer">
      {MINUTES.map(minutes => (
        <button
          key={minutes}
          type="button"
          css={optionStyles}
          aria-label={`${minutes} minutes`}
          onClick={() => call("start", { duration: minutes * 60 })}
        >
          {minutes}m
        </button>
      ))}
      <button
        type="button"
        css={optionStyles}
        onClick={() => (isActive ? call("cancel") : setIsChoosing(false))}
      >
        {isActive ? "Off" : "Close"}
      </button>
    </div>
  );
};
