import { MediaPlayerEntity } from "@types";
import { getIsAudiobookPlaying, playAudiobook } from "./playAudiobook";

jest.mock("./getHass", () => ({ getHass: jest.fn() }));
const { getHass } = require("./getHass");

const entityId = "media_player.bed";
const uri = "library://audiobook/1";

describe("playAudiobook", () => {
  let callService: jest.Mock;
  const setPlayer = (state: string, contentId?: string) =>
    getHass.mockReturnValue({
      callService,
      states: {
        [entityId]: { state, attributes: { media_content_id: contentId } },
      },
    });
  const services = () => callService.mock.calls.map(call => call[1]);

  beforeEach(() => {
    jest.useFakeTimers();
    callService = jest.fn().mockResolvedValue(undefined);
  });
  afterEach(() => jest.useRealTimers());

  it("replaces the queue with the book", async () => {
    setPlayer("idle");
    const done = playAudiobook({ entityId, uri });
    setPlayer("playing", uri);
    await jest.advanceTimersByTimeAsync(300);
    await done;
    expect(callService.mock.calls).toEqual([
      [
        "music_assistant",
        "play_media",
        {
          entity_id: entityId,
          media_type: "audiobook",
          media_id: uri,
          enqueue: "replace",
        },
      ],
    ]);
  });

  it("waits for this book to be playing before seeking to the start", async () => {
    setPlayer("playing", "library://audiobook/2");
    const done = playAudiobook({ entityId, uri, startAt: 0 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(services()).toEqual(["play_media"]);

    setPlayer("playing", uri);
    await jest.advanceTimersByTimeAsync(300);
    await done;
    expect(callService).toHaveBeenLastCalledWith("media_player", "media_seek", {
      entity_id: entityId,
      seek_position: 0,
    });
  });

  it("reports a book that never starts, without seeking", async () => {
    setPlayer("idle", uri);
    const done = expect(
      playAudiobook({ entityId, uri, startAt: 0 })
    ).rejects.toThrow("did not start");
    await jest.advanceTimersByTimeAsync(21000);
    await done;
    expect(services()).toEqual(["play_media"]);
  });

  it("resumes a paused book in place", async () => {
    setPlayer("paused", uri);
    await playAudiobook({ entityId, uri });
    expect(services()).toEqual(["media_play"]);
  });

  it("restarts a paused book without reloading it", async () => {
    setPlayer("paused", uri);
    await playAudiobook({ entityId, uri, startAt: 0 });
    expect(services()).toEqual(["media_seek", "media_play"]);
  });

  it("starts at a chapter", async () => {
    setPlayer("idle");
    const done = playAudiobook({ entityId, uri, startAt: 1850 });
    setPlayer("playing", uri);
    await jest.advanceTimersByTimeAsync(300);
    await done;
    expect(services()).toEqual(["play_media", "media_seek"]);
    expect(callService).toHaveBeenLastCalledWith("media_player", "media_seek", {
      entity_id: entityId,
      seek_position: 1850,
    });
  });

  describe("stories", () => {
    const story = (id: string) => ({
      uri: `abs://podcast_episode/season ${id}`,
      title: id,
      duration: 60,
      isFinished: false,
      position: 0,
    });
    const stories = ["a", "b", "c"].map(story);

    it("queues the rest of the season", async () => {
      setPlayer("idle");
      const done = playAudiobook({ entityId, uri: stories[1].uri, stories });
      setPlayer("playing", stories[1].uri);
      await jest.advanceTimersByTimeAsync(300);
      await done;
      expect(callService.mock.calls).toEqual([
        [
          "music_assistant",
          "play_media",
          {
            entity_id: entityId,
            media_id: [stories[1].uri, stories[2].uri],
            enqueue: "replace",
          },
        ],
      ]);
    });

    it("resumes a paused story in place", async () => {
      setPlayer("paused", stories[1].uri);
      await playAudiobook({ entityId, uri: stories[1].uri, stories });
      expect(services()).toEqual(["media_play"]);
    });
  });

  it("passes on a failed play action", async () => {
    setPlayer("idle");
    callService.mockRejectedValue(new Error("Player unavailable"));
    await expect(playAudiobook({ entityId, uri })).rejects.toThrow(
      "Player unavailable"
    );
  });
});

describe("getIsAudiobookPlaying", () => {
  it.each([
    ["playing", uri, true],
    ["buffering", uri, true],
    ["paused", uri, false],
    ["idle", uri, false],
    ["playing", "abs://podcast_episode/season a", true],
    ["playing", "library://track/1", false],
    ["playing", undefined, false],
  ])("%s with %s: %s", (state, contentId, expected) => {
    const player = { state, attributes: { media_content_id: contentId } };
    expect(getIsAudiobookPlaying(player as MediaPlayerEntity)).toBe(expected);
  });
});
