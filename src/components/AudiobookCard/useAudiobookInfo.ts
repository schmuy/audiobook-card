import { useEffect, useState } from "preact/hooks";
import {
  AudiobookInfo,
  fetchAudiobookInfo,
  getErrorMessage,
  getHasMassCommands,
} from "@utils";

type Result = {
  info: AudiobookInfo | null;
  loading: boolean;
  error: string | null;
};

const empty: Result = { info: null, loading: false, error: null };

/** Extra details of a book; stays empty without the add-on integration */
export const useAudiobookInfo = (uri: string): Result => {
  const isSupported = getHasMassCommands();
  const [result, setResult] = useState<Result>({
    ...empty,
    loading: isSupported,
  });

  useEffect(() => {
    if (!isSupported) {
      setResult(empty);
      return;
    }
    let cancelled = false;
    setResult({ ...empty, loading: true });
    fetchAudiobookInfo(uri)
      .then(info => !cancelled && setResult({ ...empty, info }))
      .catch(
        e => !cancelled && setResult({ ...empty, error: getErrorMessage(e) })
      );
    return () => {
      cancelled = true;
    };
  }, [uri, isSupported]);

  return result;
};
