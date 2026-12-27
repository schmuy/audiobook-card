import { getHass } from "./getHass";

type ConfigEntry = { domain: string; state: string; entry_id: string };

const found = new Map<string, string>();

export const clearConfigEntryIds = () => found.clear();

/** Id of a running integration, or null when it isn't there. Remembered. */
export const getConfigEntryId = async (domain: string) => {
  const known = found.get(domain);
  if (known) return known;
  const entries = await getHass().callApi<ConfigEntry[]>(
    "GET",
    "config/config_entries/entry"
  );
  const entry = entries.find(e => e.domain === domain && e.state === "loaded");
  if (entry) found.set(domain, entry.entry_id);
  return entry?.entry_id ?? null;
};
