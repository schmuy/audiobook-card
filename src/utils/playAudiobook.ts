import { MediaPlayerEntity } from "@types";
import {
  AudiobookStory,
  fetchSeason,
  getStoryIndex,
  isSameAudiobook,
  isStoryUri,
} from "./audiobookStories";
import { getHass } from "./getHass";

const POLL_INTERVAL = 250;
const START_TIMEOUT = 20000;

const getPlayer = (entityId: string) =>
  getHass().states[entityId] as MediaPlayerEntity | undefined;

/** True when this book or story is the one playing or paused on the player */
export const getIsAudiobookActive = (
  player: MediaPlayerEntity | undefined,
  uri: string
) =>
  !!player &&
  isSameAudiobook(player.attributes.media_content_id, uri) &&
  ["playing", "paused", "buffering"].includes(player.state);

/** True when the player is playing any audiobook */
export const getIsAudiobookPlaying = (player: MediaPlayerEntity | undefined) =>
  !!getLoadedAudiobookUri(player) &&
  ["playing", "buffering"].includes(player?.state ?? "");

/** The audiobook or story a player has loaded, even if it has stopped */
export const getLoadedAudiobookUri = (
  player: MediaPlayerEntity | undefined
) => {
  const uri = player?.attributes.media_content_id;
  return uri &&
    (uri.includes("://audiobook/") || isStoryUri(uri)) &&
    player?.state !== "unavailable"
    ? uri
    : null;
};

const waitUntilPlaying = async (entityId: string, uri: string) => {
  const deadline = Date.now() + START_TIMEOUT;
  while (Date.now() < deadline) {
    const player = getPlayer(entityId);
    if (
      player?.state === "playing" &&
      isSameAudiobook(player.attributes.media_content_id, uri)
    ) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL));
  }
  throw new Error("The book did not start");
};

/** Pauses the book if it is playing on this player, otherwise plays it */
export const toggleAudiobook = async (entityId: string, uri: string) => {
  const player = getPlayer(entityId);
  if (getIsAudiobookActive(player, uri) && player?.state !== "paused") {
    await getHass().callService("media_player", "media_pause", {
      entity_id: entityId,
    });
    return;
  }
  await playAudiobook({ entityId, uri });
};

/** The story and the ones after it, so that the season carries on */
const getStoryQueue = async (uri: string, known?: AudiobookStory[]) => {
  try {
    const stories = known ?? (await fetchSeason(uri)).stories;
    const index = getStoryIndex(stories, uri);
    if (index >= 0) return stories.slice(index).map(story => story.uri);
  } catch (e) {
    console.error("Could not load the rest of the season", e);
  }
  return [uri];
};

/**
 * Plays a book, or a story and the rest of its season. Where it starts is up to Music Assistant, unless `startAt`
 * (in seconds) is set: its play action has no start position, so that seeks once playing.
 * Resolves when the book is playing.
 */
export const playAudiobook = async ({
  entityId,
  uri,
  startAt,
  stories,
}: {
  entityId: string;
  uri: string;
  startAt?: number;
  /** The season of a story, when it is loaded already */
  stories?: AudiobookStory[];
}) => {
  const hass = getHass();
  const player = getPlayer(entityId);
  const isActive = getIsAudiobookActive(player, uri);
  const seekToStart = async () => {
    if (startAt === undefined) return;
    await hass.callService("media_player", "media_seek", {
      entity_id: entityId,
      seek_position: startAt,
    });
  };

  if (isActive) {
    // Already loaded: replacing the queue would only interrupt it
    await seekToStart();
    if (player?.state === "paused") {
      await hass.callService("media_player", "media_play", {
        entity_id: entityId,
      });
    }
    return;
  }

  await hass.callService("music_assistant", "play_media", {
    entity_id: entityId,
    ...(isStoryUri(uri)
      ? { media_id: await getStoryQueue(uri, stories) }
      : { media_type: "audiobook", media_id: uri }),
    enqueue: "replace",
  });
  await waitUntilPlaying(entityId, uri);
  await seekToStart();
};
