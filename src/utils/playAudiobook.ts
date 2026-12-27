import { MediaPlayerEntity } from "@types";
import { getHass } from "./getHass";

const POLL_INTERVAL = 250;
const START_TIMEOUT = 20000;

const getPlayer = (entityId: string) =>
  getHass().states[entityId] as MediaPlayerEntity | undefined;

/** True when this book is the one playing or paused on the player */
export const getIsAudiobookActive = (
  player: MediaPlayerEntity | undefined,
  uri: string
) =>
  player?.attributes.media_content_id === uri &&
  ["playing", "paused", "buffering"].includes(player.state);

/** The audiobook a player has loaded, even if it has stopped */
export const getLoadedAudiobookUri = (
  player: MediaPlayerEntity | undefined
) => {
  const uri = player?.attributes.media_content_id;
  return uri?.includes("://audiobook/") && player?.state !== "unavailable"
    ? uri
    : null;
};

const waitUntilPlaying = async (entityId: string, uri: string) => {
  const deadline = Date.now() + START_TIMEOUT;
  while (Date.now() < deadline) {
    const player = getPlayer(entityId);
    if (
      player?.state === "playing" &&
      player.attributes.media_content_id === uri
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

/**
 * Plays a book. Where it starts is up to Music Assistant, unless `fromStart`
 * is set: its play action has no start position, so that seeks once playing.
 * Resolves when the book is playing.
 */
export const playAudiobook = async ({
  entityId,
  uri,
  fromStart = false,
}: {
  entityId: string;
  uri: string;
  fromStart?: boolean;
}) => {
  const hass = getHass();
  const player = getPlayer(entityId);
  const isActive = getIsAudiobookActive(player, uri);
  const seekToStart = () =>
    hass.callService("media_player", "media_seek", {
      entity_id: entityId,
      seek_position: 0,
    });

  if (isActive) {
    // Already loaded: replacing the queue would only interrupt it
    if (fromStart) await seekToStart();
    if (player?.state === "paused") {
      await hass.callService("media_player", "media_play", {
        entity_id: entityId,
      });
    }
    return;
  }

  await hass.callService("music_assistant", "play_media", {
    entity_id: entityId,
    media_type: "audiobook",
    media_id: uri,
    enqueue: "replace",
  });
  await waitUntilPlaying(entityId, uri);
  if (fromStart) await seekToStart();
};
