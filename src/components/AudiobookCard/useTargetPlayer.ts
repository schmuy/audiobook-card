import { useCallback, useState } from "preact/hooks";

const STORAGE_KEY = "schmu-audiobook-card:player";

// Storage can be blocked, e.g. in private windows; the picker still works
const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/** The chosen player, remembered on this device */
export const useTargetPlayer = (players: string[], defaultPlayer: string) => {
  const [selected, setSelected] = useState(readStored);

  const target =
    [selected, defaultPlayer].find(id => !!id && players.includes(id)) ??
    players[0];

  const setTarget = useCallback((entityId: string) => {
    setSelected(entityId);
    try {
      localStorage.setItem(STORAGE_KEY, entityId);
    } catch {
      // Not remembered, but still used for now
    }
  }, []);

  return [target, setTarget] as const;
};
