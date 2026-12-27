import { AudiobookChapter } from "./audiobookChapters";
import { getConfigEntryId } from "./getConfigEntryId";
import { getHass } from "./getHass";

/**
 * Home Assistant's Music Assistant integration has no chapters, authors or
 * favourite action for audiobooks. The Music Assistant Queue Actions
 * integration (`mass_queue`) can pass commands on to Music Assistant, which
 * does. It is optional: without it the card goes without those details.
 */
const DOMAIN = "mass_queue";

export type AudiobookInfo = {
  chapters: AudiobookChapter[];
  author: string | null;
  duration: number | null;
  favorite: boolean;
};

type MassAudiobook = {
  duration?: number | null;
  favorite?: boolean | null;
  authors?: (string | { name?: string })[] | null;
  metadata?: {
    chapters?:
      | { name?: string; start?: number | null; end?: number | null }[]
      | null;
  } | null;
};

export const getHasMassCommands = () =>
  !!getHass().services?.[DOMAIN]?.send_command;

const sendMassCommand = async <T>(
  command: string,
  data: Record<string, unknown>
): Promise<T | undefined> => {
  const configEntryId = await getConfigEntryId(DOMAIN);
  if (!configEntryId) {
    throw new Error("Music Assistant Queue Actions is not running");
  }
  const result = (await getHass().connection.sendMessagePromise({
    type: "call_service",
    domain: DOMAIN,
    service: "send_command",
    service_data: { command, data, config_entry_id: configEntryId },
    return_response: true,
  })) as { response?: { result?: T } };
  return result?.response?.result;
};

const parseUri = (uri: string) => {
  const match = /^([^:]+):\/\/audiobook\/(.+)$/.exec(uri);
  if (!match) throw new Error("This is not an audiobook");
  return { provider: match[1], itemId: match[2] };
};

const parseChapters = (book: MassAudiobook): AudiobookChapter[] => {
  // Music Assistant can list the chapters of a file more than once
  const byStart = new Map(
    (book.metadata?.chapters ?? [])
      .filter(c => typeof c.start === "number")
      .map(c => [c.start as number, c])
  );
  return [...byStart.entries()]
    .sort(([a], [b]) => a - b)
    .map(([start, chapter], index, all) => ({
      title: chapter.name || `Chapter ${index + 1}`,
      start,
      end: chapter.end ?? all[index + 1]?.[0] ?? book.duration ?? start,
    }))
    .filter(c => c.end - c.start >= 1); // leftovers from splitting files
};

export const parseAudiobookInfo = (book: MassAudiobook): AudiobookInfo => ({
  chapters: parseChapters(book),
  author:
    (book.authors ?? [])
      .map(a => (typeof a === "string" ? a : a.name))
      .filter(Boolean)
      .join(", ") || null,
  duration: book.duration || null,
  favorite: !!book.favorite,
});

export const fetchAudiobookInfo = async (
  uri: string
): Promise<AudiobookInfo> => {
  const { provider, itemId } = parseUri(uri);
  const book = await sendMassCommand<MassAudiobook>("music/audiobooks/get", {
    item_id: itemId,
    provider_instance_id_or_domain: provider,
  });
  if (!book) throw new Error("Music Assistant did not find this book");
  return parseAudiobookInfo(book);
};

export const setAudiobookFavorite = async (uri: string, favorite: boolean) => {
  if (favorite) {
    await sendMassCommand("music/favorites/add_item", { item: uri });
    return;
  }
  const { itemId } = parseUri(uri);
  await sendMassCommand("music/favorites/remove_item", {
    media_type: "audiobook",
    library_item_id: itemId,
  });
};
