import { css } from "@emotion/react";
import { useEffect, useState } from "preact/hooks";
import { Icon } from "@components";
import { theme } from "@constants";
import { formatTrackTime, getHass } from "@utils";

const MINUTES = [15, 30, 45, 60];

const styles = {
  root: css({ display: "flex", gap: 8, flexShrink: 0 }),
  button: css({
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "0 4px",
    borderRadius: 26,
    border: `1px solid ${theme.colors.onCardDivider}`,
    background: "none",
    color: theme.colors.onCard,
    font: "inherit",
    fontVariantNumeric: "tabular-nums",
    cursor: "pointer",
    touchAction: "manipulation",
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  }),
};

export type SleepTimerProps = {
  /** Timer helper; an automation pauses the player when it finishes */
  timerId: string;
  run: (action: () => Promise<unknown>) => void;
};

export const SleepTimer = ({ timerId, run }: SleepTimerProps) => {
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
    return (
      <div css={styles.root}>
        <button
          type="button"
          css={styles.button}
          disabled={!timer || timer.state === "unavailable"}
          onClick={() => setIsChoosing(true)}
        >
          <Icon size="small" icon="mdi:sleep" />
          {!timer
            ? "Sleep timer not found"
            : isActive
              ? `Stops in ${formatTrackTime((finishesAt - Date.now()) / 1000)}`
              : "Sleep timer"}
        </button>
      </div>
    );
  }

  return (
    <div css={styles.root} role="group" aria-label="Sleep timer">
      {MINUTES.map(minutes => (
        <button
          key={minutes}
          type="button"
          css={styles.button}
          aria-label={`${minutes} minutes`}
          onClick={() => call("start", { duration: minutes * 60 })}
        >
          {minutes} min
        </button>
      ))}
      <button
        type="button"
        css={styles.button}
        onClick={() => (isActive ? call("cancel") : setIsChoosing(false))}
      >
        {isActive ? "Off" : "Close"}
      </button>
    </div>
  );
};
