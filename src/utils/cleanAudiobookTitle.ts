export type CleanedAudiobookTitle = {
  title: string;
  /** Series position pulled out of the raw title, e.g. "#8" or "Book 1" */
  seriesLabel?: string;
  /** Edition hint pulled out of the raw title, e.g. "Full-Cast Edition" */
  edition?: string;
};

const EDITION_RE =
  /\s*[([]\s*((?:unabridged|abridged|full[- ]cast|dramatized|audible|movie tie-in)[^)\]]*)[)\]]/gi;
const PIPE_SERIES_RE = /\s*\|\s*(#\s*\d+|[^|]*,\s*book\s*\d+|book\s*\d+)\s*$/i;
const PIPE_TAIL_RE = /\s*\|\s*[^|]+$/;

/**
 * Tidies audiobook titles coming out of Music Assistant, e.g.
 * "Harry Potter and the Sorcerer's Stone (Full-Cast Edition)" or
 * "The Princess in Black and the Hungry Bunny Party | #8".
 */
export const cleanAudiobookTitle = (raw: string): CleanedAudiobookTitle => {
  let title = raw.trim();
  let seriesLabel: string | undefined;
  const editions: string[] = [];

  title = title.replace(EDITION_RE, (_match, edition: string) => {
    editions.push(edition.trim());
    return "";
  });

  const pipe = title.match(PIPE_SERIES_RE);
  if (pipe) {
    seriesLabel = pipe[1].trim();
    title = title.replace(PIPE_SERIES_RE, "");
  } else {
    title = title.replace(PIPE_TAIL_RE, "");
  }

  title = title.replace(/\s{2,}/g, " ").trim();

  return {
    title: title || raw.trim(),
    ...(seriesLabel ? { seriesLabel } : {}),
    ...(editions.length ? { edition: editions.join(", ") } : {}),
  };
};
