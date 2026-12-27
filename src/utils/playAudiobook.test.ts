import { playAudiobook } from "./playAudiobook";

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
    const done = playAudiobook({ entityId, uri, fromStart: true });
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
      playAudiobook({ entityId, uri, fromStart: true })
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
    await playAudiobook({ entityId, uri, fromStart: true });
    expect(services()).toEqual(["media_seek", "media_play"]);
  });

  it("passes on a failed play action", async () => {
    setPlayer("idle");
    callService.mockRejectedValue(new Error("Player unavailable"));
    await expect(playAudiobook({ entityId, uri })).rejects.toThrow(
      "Player unavailable"
    );
  });
});
