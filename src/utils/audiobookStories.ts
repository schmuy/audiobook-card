import { sendMassCommand } from "./audiobookInfo";

/**
 * Short stories kept together by season. Audiobookshelf and Music Assistant
 * know them as podcasts with episodes.
 */
export type AudiobookStory = {
  uri: string;
  title: string;
  duration: number | null;
  isFinished: boolean;
  /** Seconds listened to, or 0 for a story that is finished or not started */
  position: number;
};

export type AudiobookSeason = { name: string; stories: AudiobookStory[] };

type MassEpisode = {
  uri?: string;
  name?: string;
  episode_number?: number | null;
  duration?: number | null;
  fully_played?: boolean | null;
  resume_position_ms?: number | null;
  podcast?: { item_id?: string; provider?: string; name?: string } | null;
};

const compareNames = (a: string, b: string) =>
  a.localeCompare(b, undefined, { numeric: true });

const getStoryId = (uri: string | undefined) => {
  const id = uri?.split("://podcast_episode/")[1];
  if (!id) return null;
  try {
    return decodeURIComponent(id); // ids can hold a space
  } catch {
    return id;
  }
};

export const isStoryUri = (uri: string | undefined) => !!getStoryId(uri);

/** Compares books and stories, however the id is written */
export const isSameAudiobook = (a: string | undefined, b: string) =>
  a === b || (isStoryUri(b) && getStoryId(a) === getStoryId(b));

export const getStoryIndex = (stories: AudiobookStory[], uri: string) =>
  stories.findIndex(story => isSameAudiobook(story.uri, uri));

/** "001a: Whit's Flop" without its number, which the list has already */
export const cleanStoryTitle = (name: string) =>
  name.replace(/^[A-Z]{0,3}\d+[a-z]?:\s+(?=\S)/, "");

/** "#01: The Adventure Begins" in two parts */
export const parseSeasonName = (name: string) => {
  const match = /^(#\d+):\s+(.+)$/.exec(name);
  return match
    ? { number: match[1], title: match[2] }
    : { number: undefined, title: name };
};

/** Numbered seasons first, then the rest by name */
export const sortSeasons = <T extends { name: string }>(seasons: T[]) =>
  [...seasons].sort((a, b) => {
    const isNumbered = (s: T) => (parseSeasonName(s.name).number ? 0 : 1);
    return isNumbered(a) - isNumbered(b) || compareNames(a.name, b.name);
  });

/** Music Assistant orders by release date, which is often wrong or missing */
export const parseStories = (episodes: MassEpisode[]): AudiobookStory[] => {
  const numbers = episodes.map(e => e.episode_number);
  const hasNumbers =
    numbers.every(n => typeof n === "number") &&
    new Set(numbers).size === numbers.length;
  return [...episodes]
    .sort((a, b) =>
      hasNumbers
        ? (a.episode_number ?? 0) - (b.episode_number ?? 0)
        : compareNames(a.name ?? "", b.name ?? "")
    )
    .flatMap(e =>
      e.uri
        ? [
            {
              uri: e.uri,
              title: cleanStoryTitle(e.name ?? ""),
              duration: e.duration || null,
              isFinished: !!e.fully_played,
              position: e.fully_played
                ? 0
                : Math.floor((e.resume_position_ms ?? 0) / 1000),
            },
          ]
        : []
    );
};

/** The first story that isn't finished, or the first of all */
export const getContinueIndex = (stories: AudiobookStory[]) =>
  Math.max(
    0,
    stories.findIndex(story => !story.isFinished)
  );

const fetchStories = async (itemId: string, provider: string) =>
  parseStories(
    (await sendMassCommand<MassEpisode[]>("music/podcasts/podcast_episodes", {
      item_id: itemId,
      provider_instance_id_or_domain: provider,
    })) ?? []
  );

/** The season at this address, or the one this story belongs to */
export const fetchSeason = async (uri: string): Promise<AudiobookSeason> => {
  if (isStoryUri(uri)) {
    const story = await sendMassCommand<MassEpisode>("music/item_by_uri", {
      uri,
    });
    const { item_id, provider, name } = story?.podcast ?? {};
    if (!item_id || !provider) {
      throw new Error("Music Assistant did not find this season");
    }
    return { name: name ?? "", stories: await fetchStories(item_id, provider) };
  }
  const match = /^([^:]+):\/\/podcast\/(.+)$/.exec(uri);
  if (!match) throw new Error("This is not a season");
  const [podcast, stories] = await Promise.all([
    sendMassCommand<{ name?: string }>("music/item_by_uri", { uri }),
    fetchStories(match[2], match[1]),
  ]);
  return { name: podcast?.name ?? "", stories };
};
