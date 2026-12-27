import { useEffect, useMemo, useState } from "preact/hooks";
import {
  AudiobookSummary,
  fetchAudiobookSummaries,
  getHasMassCommands,
} from "@utils";

// Music Assistant saves the position a moment after the player reports it
const REFRESH_DELAY = 3000;

/**
 * Authors and progress for the whole library, last played first. Stays empty
 * without the add-on integration. `refreshKey` changes when progress may have.
 */
export const useAudiobookSummaries = (refreshKey: string) => {
  const isSupported = getHasMassCommands();
  const [summaries, setSummaries] = useState<AudiobookSummary[]>([]);
  const isLoaded = summaries.length > 0;

  useEffect(() => {
    if (!isSupported) {
      setSummaries([]);
      return;
    }
    let cancelled = false;
    const timeout = setTimeout(
      () =>
        fetchAudiobookSummaries()
          .then(result => !cancelled && setSummaries(result))
          // The library works without these, and has its own error message
          .catch(e => console.error("Could not load audiobook progress", e)),
      isLoaded ? REFRESH_DELAY : 0
    );
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `isLoaded` only picks the delay; loading must not start another load
  }, [isSupported, refreshKey]);

  return useMemo(
    () => ({
      byUri: new Map(summaries.map(s => [s.uri, s])),
      inProgress: summaries.filter(s => s.position > 0),
    }),
    [summaries]
  );
};
