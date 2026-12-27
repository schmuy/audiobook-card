import { css } from "@emotion/react";
import { getHass } from "@utils";
import { AudiobookPlayer } from "./types";

const styles = {
  select: css({
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    background: "var(--secondary-background-color)",
    color: "inherit",
    border: "none",
    borderRadius: 6,
    padding: "6px 8px",
  }),
};

export const getPlayerName = ({ entity, name }: AudiobookPlayer) =>
  name ?? getHass().states[entity]?.attributes?.friendly_name ?? entity;

export type PlayerPickerProps = {
  players: AudiobookPlayer[];
  value: string;
  onChange: (entityId: string) => void;
};

export const PlayerPicker = ({
  players,
  value,
  onChange,
}: PlayerPickerProps) => (
  <select
    aria-label="Player"
    css={styles.select}
    value={value}
    onChange={e => onChange(e.currentTarget.value)}
  >
    {players.map(p => (
      <option key={p.entity} value={p.entity}>
        {getPlayerName(p)}
      </option>
    ))}
  </select>
);
