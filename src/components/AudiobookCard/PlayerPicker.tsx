import { css } from "@emotion/react";
import { Icon } from "@components";
import { theme } from "@constants";
import { getHass } from "@utils";
import { colors, shared, TOUCH } from "./palette";
import { AudiobookPlayer } from "./types";

/** More than this don't fit next to each other */
const MAX_BUTTONS = 3;

const styles = {
  buttons: css({ display: "flex", gap: 8, flex: 1, minWidth: 0 }),
  button: css({ flex: 1, minWidth: 0, padding: "0 12px" }),
  label: css({
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    lineHeight: "18px",
  }),
  status: css({
    fontSize: 12,
    fontWeight: 500,
    lineHeight: "15px",
    color: theme.colors.onCardMuted,
  }),
  statusPlaying: css({ color: colors.accentText }),
  statusSelected: css({ color: "inherit" }),
  menu: css({ position: "relative", minWidth: 0, display: "flex" }),
  menuFull: css({ flex: 1 }),
  icon: css({
    position: "absolute",
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    color: colors.accentText,
    pointerEvents: "none",
  }),
  chevron: css({
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    pointerEvents: "none",
  }),
  select: css({
    WebkitAppearance: "none",
    appearance: "none",
    flex: 1,
    height: TOUCH,
    padding: "0 38px 0 44px",
    borderRadius: 26,
    background: colors.surface,
    fontWeight: 600,
    fontSize: 14,
    "& option": { background: colors.surface, color: "inherit" },
  }),
};

export const getPlayerName = ({ entity, name }: AudiobookPlayer) =>
  name ?? getHass().states[entity]?.attributes?.friendly_name ?? entity;

/** Of anything on the player, not only audiobooks */
const getStatus = ({ entity }: AudiobookPlayer) => {
  const state = getHass().states[entity]?.state;
  if (state === "playing" || state === "buffering") return "Playing";
  if (state === "paused") return "Paused";
  return !state || state === "unavailable" ? "Unavailable" : "Not playing";
};

export type PlayerPickerProps = {
  players: AudiobookPlayer[];
  value: string;
  onChange: (entityId: string) => void;
};

/** `buttons` shows every player at once when they fit, `menu` a compact list */
export const PlayerPicker = ({
  players,
  value,
  onChange,
  variant = "menu",
  isFullWidth = false,
}: PlayerPickerProps & {
  variant?: "buttons" | "menu";
  isFullWidth?: boolean;
}) =>
  variant === "buttons" && players.length <= MAX_BUTTONS ? (
    <div css={styles.buttons} role="group" aria-label="Player">
      {players.map(p => {
        const isSelected = p.entity === value;
        const status = getStatus(p);
        return (
          <button
            key={p.entity}
            type="button"
            aria-pressed={isSelected}
            css={[
              shared.button,
              shared.pill,
              shared.pillRaised,
              styles.button,
              isSelected && shared.selected,
            ]}
            onClick={() => onChange(p.entity)}
          >
            {isSelected && <Icon size="x-small" icon="mdi:speaker" />}
            <span css={styles.label}>
              <span css={shared.ellipsis}>{getPlayerName(p)}</span>
              <span
                css={[
                  shared.ellipsis,
                  styles.status,
                  status === "Playing" && styles.statusPlaying,
                  isSelected && styles.statusSelected,
                ]}
              >
                {status}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  ) : (
    <div
      css={[
        styles.menu,
        (isFullWidth || variant === "buttons") && styles.menuFull,
      ]}
    >
      <Icon size="x-small" icon="mdi:speaker" css={styles.icon} />
      <select
        aria-label="Player"
        css={[shared.button, styles.select, shared.ellipsis]}
        value={value}
        onChange={e => onChange(e.currentTarget.value)}
      >
        {players.map(p => (
          <option key={p.entity} value={p.entity}>
            {`${getPlayerName(p)} · ${getStatus(p)}`}
          </option>
        ))}
      </select>
      <Icon size="x-small" icon="mdi:chevron-down" css={styles.chevron} />
    </div>
  );
