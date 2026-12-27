import { useEffect, useMemo, useState } from "preact/hooks";
import { getHass } from "@utils";
import { useHassMessagePromise } from "@hooks/useHassMessagePromise";
import { AudiobookItem, AudiobookShelf } from "./types";

const useMaConfigEntryId = () => {
  const [entryId, setEntryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    getHass()
      .callApi<{ domain: string; state: string; entry_id: string }[]>(
        "GET",
        "config/config_entries/entry"
      )
      .then(entries => {
        const entry = entries.find(
          e => e.domain === "music_assistant" && e.state === "loaded"
        );
        if (entry) setEntryId(entry.entry_id);
        else setError("Music Assistant is not set up or not running");
      })
      .catch(e => {
        console.error("Could not find Music Assistant entry", e);
        setError("could not look up Music Assistant");
      });
  }, []);
  return { entryId, error };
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
    default:
      return { order_by: "name" };
  }
};

export const useAudiobookLibrary = (shelf: AudiobookShelf, search: string) => {
  const { entryId: configEntryId, error: entryError } = useMaConfigEntryId();

  const message = useMemo(
    () =>
      configEntryId
        ? {
            type: "call_service",
            domain: "music_assistant",
            service: "get_library",
            service_data: {
              config_entry_id: configEntryId,
              media_type: "audiobook",
              limit: 200,
              ...shelfQuery(shelf),
              ...(search ? { search } : {}),
            },
            return_response: true,
          }
        : null,
    [configEntryId, shelf, search]
  );

  const { data, loading, error } = useHassMessagePromise<{
    items: AudiobookItem[];
  }>(message, { enabled: !!message, staleTime: 60000 });

  return useMemo(
    () => ({
      items: data?.items ?? [],
      loading: loading || (!configEntryId && !entryError),
      error: entryError ?? error,
    }),
    [data, loading, error, configEntryId, entryError]
  );
};
