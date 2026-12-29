import { useCallback, useEffect, useMemo, useState } from "preact/hooks";
import { clearHassMessageCache } from "@utils/getHassMessageWithCache";
import { getConfigEntryId } from "@utils";
import { useHassMessagePromise } from "@hooks/useHassMessagePromise";
import { AudiobookItem, AudiobookShelf } from "./types";

// A wall tablet has nobody to press "Try again" after a restart
const RETRY_INTERVAL = 30000;

const useMaConfigEntryId = () => {
  const [entryId, setEntryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(
    () =>
      getConfigEntryId("music_assistant")
        .then(id => {
          setEntryId(id);
          setError(id ? null : "Music Assistant is not set up or not running");
        })
        .catch(e => {
          console.error("Could not find Music Assistant entry", e);
          setError("Home Assistant did not answer");
        }),
    []
  );

  useEffect(() => {
    lookup();
  }, [lookup]);

  return { entryId, error, lookup };
};

const shelfQuery = (
  shelf: AudiobookShelf
): { order_by: string; favorite?: boolean } => {
  switch (shelf) {
    case "recent":
      return { order_by: "last_played_desc" };
    case "favorites":
      return { order_by: "play_count_desc", favorite: true };
    case "most_played":
      return { order_by: "play_count_desc" };
    default: // "continue" is picked out of the whole library by the card
      return { order_by: "name" };
  }
};

export const useAudiobookLibrary = (
  shelf: AudiobookShelf,
  search: string,
  mediaType: "audiobook" | "podcast" = "audiobook"
) => {
  const {
    entryId: configEntryId,
    error: entryError,
    lookup,
  } = useMaConfigEntryId();

  const message = useMemo(
    () =>
      configEntryId
        ? {
            type: "call_service",
            domain: "music_assistant",
            service: "get_library",
            service_data: {
              config_entry_id: configEntryId,
              media_type: mediaType,
              limit: 500,
              ...shelfQuery(shelf),
              ...(search ? { search } : {}),
            },
            return_response: true,
          }
        : null,
    [configEntryId, shelf, search, mediaType]
  );

  // A stable object keeps `refetch` stable, and with it the retry timer
  const options = useMemo(
    () => ({ enabled: !!message, staleTime: 60000 }),
    [message]
  );

  const {
    data,
    loading,
    error: libraryError,
    refetch,
  } = useHassMessagePromise<{
    items: AudiobookItem[];
  }>(message, options);

  const error = entryError ?? libraryError;

  const reload = useCallback(() => {
    clearHassMessageCache(); // the other shelves may have changed too
    if (configEntryId) refetch();
    else lookup();
  }, [configEntryId, refetch, lookup]);

  useEffect(() => {
    if (!error) return;
    const interval = setInterval(reload, RETRY_INTERVAL);
    return () => clearInterval(interval);
  }, [error, reload]);

  return useMemo(
    () => ({
      items: data?.items ?? [],
      loading: loading || (!configEntryId && !entryError),
      error,
      reload,
    }),
    [data, loading, error, configEntryId, entryError, reload]
  );
};
