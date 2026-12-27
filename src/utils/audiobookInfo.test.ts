import {
  fetchAudiobookInfo,
  fetchAudiobookSummaries,
  getHasMassCommands,
  parseAudiobookInfo,
  setAudiobookFavorite,
} from "./audiobookInfo";
import { clearConfigEntryIds } from "./getConfigEntryId";

jest.mock("./getHass", () => ({ getHass: jest.fn() }));
const { getHass } = require("./getHass");

const chapter = (name: string, start: number, end: number | null) => ({
  name,
  start,
  end,
});

describe("parseAudiobookInfo", () => {
  it("reads chapters, authors, length and favourite", () => {
    expect(
      parseAudiobookInfo({
        duration: 300,
        favorite: true,
        authors: [{ name: "Shannon Hale" }, "Dean Hale"],
        metadata: {
          chapters: [chapter("One", 0, 100), chapter("", 100, null)],
        },
      })
    ).toEqual({
      author: "Shannon Hale, Dean Hale",
      duration: 300,
      favorite: true,
      chapters: [
        { title: "One", start: 0, end: 100 },
        { title: "Chapter 2", start: 100, end: 300 },
      ],
    });
  });

  it("drops repeated and empty chapters", () => {
    const list = [chapter("Stub", 0, 0.004), chapter("A", 0.004, 50)];
    list.push(chapter("B", 50, 90));
    expect(
      parseAudiobookInfo({
        metadata: { chapters: [...list, ...list] },
      }).chapters.map(c => c.title)
    ).toEqual(["A", "B"]);
  });

  it("copes with a book that has no details", () => {
    expect(
      parseAudiobookInfo({ favorite: null, authors: null, metadata: null })
    ).toEqual({ chapters: [], author: null, duration: null, favorite: false });
  });
});

describe("Music Assistant commands", () => {
  const send = jest.fn();
  let entries: unknown[];

  beforeEach(() => {
    clearConfigEntryIds();
    entries = [{ domain: "mass_queue", state: "loaded", entry_id: "q1" }];
    send.mockReset().mockResolvedValue({ response: { result: {} } });
    getHass.mockReturnValue({
      services: { mass_queue: { send_command: {} } },
      callApi: jest.fn(async () => entries),
      connection: { sendMessagePromise: send },
    });
  });

  const sent = () => send.mock.calls.map(([m]) => m.service_data);

  it("asks for a book by its library id", async () => {
    await fetchAudiobookInfo("library://audiobook/300");
    expect(send.mock.calls[0][0]).toMatchObject({
      type: "call_service",
      domain: "mass_queue",
      service: "send_command",
      return_response: true,
    });
    expect(sent()).toEqual([
      {
        command: "music/audiobooks/get",
        data: { item_id: "300", provider_instance_id_or_domain: "library" },
        config_entry_id: "q1",
      },
    ]);
  });

  it("lists authors and progress, ignoring finished books", async () => {
    const book = { authors: [{ name: "A" }], duration: 100 };
    send.mockResolvedValue({
      response: {
        result: [
          { ...book, uri: "u1", resume_position_ms: 4500 },
          { ...book, uri: "u2", resume_position_ms: 9900, fully_played: true },
          { uri: "u3" },
          { duration: 5 },
        ],
      },
    });
    expect(await fetchAudiobookSummaries()).toEqual([
      { uri: "u1", authors: ["A"], duration: 100, position: 4 },
      { uri: "u2", authors: ["A"], duration: 100, position: 0 },
      { uri: "u3", authors: [], duration: null, position: 0 },
    ]);
  });

  it("adds and removes a favourite", async () => {
    await setAudiobookFavorite("library://audiobook/300", true);
    await setAudiobookFavorite("library://audiobook/300", false);
    expect(sent()).toMatchObject([
      {
        command: "music/favorites/add_item",
        data: { item: "library://audiobook/300" },
      },
      {
        command: "music/favorites/remove_item",
        data: { media_type: "audiobook", library_item_id: "300" },
      },
    ]);
  });

  it("explains a missing integration, a missing book and a wrong uri", async () => {
    await expect(fetchAudiobookInfo("library://track/1")).rejects.toThrow(
      "not an audiobook"
    );
    send.mockResolvedValue({ response: { result: null } });
    await expect(fetchAudiobookInfo("library://audiobook/1")).rejects.toThrow(
      "did not find"
    );
    clearConfigEntryIds();
    entries = [{ domain: "mass_queue", state: "setup_retry", entry_id: "q1" }];
    await expect(fetchAudiobookInfo("library://audiobook/1")).rejects.toThrow(
      "not running"
    );
  });

  it("knows whether the integration is installed", () => {
    expect(getHasMassCommands()).toBe(true);
    getHass.mockReturnValue({ services: {} });
    expect(getHasMassCommands()).toBe(false);
  });
});
