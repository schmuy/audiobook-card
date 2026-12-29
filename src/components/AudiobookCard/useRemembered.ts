import { useEffect, useState } from "preact/hooks";
import { getErrorMessage, getHasMassCommands } from "@utils";

type Result<T> = { data: T | null; loading: boolean; error: string | null };

const empty = { data: null, loading: false, error: null };

/**
 * Loads details through the add-on integration, and stays empty without it.
 * What `getKnown` finds is shown at once, while the latest is loaded again.
 * Pass functions that don't change between renders.
 */
export const useRemembered = <T>(
  uri: string | null,
  getKnown: (uri: string) => T | null,
  load: (uri: string) => Promise<T>
): Result<T> => {
  const isEnabled = getHasMassCommands() && uri !== null;

  const getInitial = (): Result<T> => {
    const data = isEnabled ? getKnown(uri) : null;
    return { ...empty, data, loading: isEnabled && !data };
  };
  const [result, setResult] = useState(getInitial);

  useEffect(() => {
    setResult(getInitial());
    if (!isEnabled) return;
    let cancelled = false;
    load(uri)
      .then(data => !cancelled && setResult({ ...empty, data }))
      .catch(e => {
        // What we already have is still good
        if (cancelled || getKnown(uri)) return;
        setResult({ ...empty, error: getErrorMessage(e) });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the functions don't change
  }, [uri, isEnabled]);

  return result;
};
