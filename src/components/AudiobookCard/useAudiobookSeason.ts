import { AudiobookSeason, fetchSeason, getStoryIndex } from "@utils";
import { useRemembered } from "./useRemembered";

const known = new Map<string, AudiobookSeason>();

// By story too, so the list stays in place when the next story starts
const getKnown = (uri: string) =>
  known.get(uri) ??
  [...known.values()].find(s => getStoryIndex(s.stories, uri) >= 0) ??
  null;

const load = async (uri: string) => {
  const season = await fetchSeason(uri);
  known.set(uri, season);
  return season;
};

/** A season with its stories, by its own address or that of a story in it */
export const useAudiobookSeason = (uri: string | null) => {
  const { data: season, loading, error } = useRemembered(uri, getKnown, load);
  return { season, loading, error };
};
