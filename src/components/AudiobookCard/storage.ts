const PREFIX = "schmu-audiobook-card:";

// Storage can be blocked, e.g. in private windows; choices then last until
// the page closes
export const readStored = (key: string) => {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
};

export const writeStored = (key: string, value: string) => {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Not remembered, but still used for now
  }
};
