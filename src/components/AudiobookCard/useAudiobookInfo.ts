import { AudiobookInfo, fetchAudiobookInfo } from "@utils";
import { useRemembered } from "./useRemembered";

const known = new Map<string, AudiobookInfo>();

const getKnown = (uri: string) => known.get(uri) ?? null;

const load = async (uri: string) => {
  const info = await fetchAudiobookInfo(uri);
  known.set(uri, info);
  return info;
};

/** Extra details of a book; stays empty without the add-on integration */
export const useAudiobookInfo = (uri: string | null) => {
  const { data: info, loading, error } = useRemembered(uri, getKnown, load);
  return { info, loading, error };
};
