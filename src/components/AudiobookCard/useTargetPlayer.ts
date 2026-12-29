import { useCallback, useState } from "preact/hooks";
import { readStored, writeStored } from "./storage";

const STORAGE_KEY = "player";

/** The chosen player, remembered on this device */
export const useTargetPlayer = (players: string[], defaultPlayer: string) => {
  const [selected, setSelected] = useState(() => readStored(STORAGE_KEY));

  const target =
    [selected, defaultPlayer].find(id => !!id && players.includes(id)) ??
    players[0];

  const setTarget = useCallback((entityId: string, isRemembered = true) => {
    setSelected(entityId);
    if (isRemembered) writeStored(STORAGE_KEY, entityId);
  }, []);

  return [target, setTarget] as const;
};
