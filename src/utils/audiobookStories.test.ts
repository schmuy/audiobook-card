import {
  cleanStoryTitle,
  fetchSeason,
  getContinueIndex,
  getStoryIndex,
  isSameAudiobook,
  parseSeasonName,
  parseStories,
  sortSeasons,
} from "./audiobookStories";
import { sendMassCommand } from "./audiobookInfo";

jest.mock("./audiobookInfo", () => ({ sendMassCommand: jest.fn() }));
const send = sendMassCommand as jest.Mock;

const uri = (id: string) => `abs://podcast_episode/season ${id}`;
const episode = (id: string, name: string, number: number | null = null) => ({
  uri: uri(id),
  name,
  episode_number: number,
});

describe("parseStories", () => {
  it("follows the story numbers, not the order received", () => {
    const stories = parseStories([
      episode("c", "004: Connie Comes to Town", 4),
      episode("a", "001: Whit’s Flop", 1),
      episode("b", "001a: Bonus! A Clip", 2),
    ]);
    expect(stories.map(s => s.title)).toEqual([
      "Whit’s Flop",
      "Bonus! A Clip",
      "Connie Comes to Town",
    ]);
  });

  it("goes by name when numbers are missing or repeated", () => {
    const names = ["10: Ten", "2: Two", "1: One"];
    [null, 1].forEach(number =>
      expect(
        parseStories(names.map(n => episode(n, n, number))).map(s => s.title)
      ).toEqual(["One", "Two", "Ten"])
    );
  });

  it("reads progress", () => {
    const [done, partWay, fresh] = parseStories([
      { ...episode("a", "A", 1), fully_played: true, resume_position_ms: 9000 },
      {
        ...episode("b", "B", 2),
        fully_played: false,
        resume_position_ms: 40500,
      },
      { ...episode("c", "C", 3), fully_played: null, duration: 1308 },
    ]);
    expect(done).toMatchObject({ isFinished: true, position: 0 });
    expect(partWay).toMatchObject({ isFinished: false, position: 40 });
    expect(fresh).toMatchObject({ position: 0, duration: 1308 });
    expect(getContinueIndex([done, partWay, fresh])).toBe(1);
    expect(getContinueIndex([done])).toBe(0);
  });
});

describe("names", () => {
  it.each([
    ["739: The Launch, Part 1", "The Launch, Part 1"],
    ["743: Mission: Unaccomplished", "Mission: Unaccomplished"],
    ["ES01: Have You Ever Been to Odyssey?", "Have You Ever Been to Odyssey?"],
    ["Part 2: The End", "Part 2: The End"],
    ["12:", "12:"],
  ])("cleans %s", (name, expected) => {
    expect(cleanStoryTitle(name)).toBe(expected);
  });

  it("sorts numbered seasons before the rest", () => {
    const names = ["Unaired", "#10: Ten", "Club: Season 2", "#02: Two"];
    expect(sortSeasons(names.map(name => ({ name }))).map(s => s.name)).toEqual(
      ["#02: Two", "#10: Ten", "Club: Season 2", "Unaired"]
    );
    expect(parseSeasonName("#02: Two")).toEqual({
      number: "#02",
      title: "Two",
    });
    expect(parseSeasonName("Unaired").number).toBeUndefined();
  });
});

describe("isSameAudiobook", () => {
  it("compares stories by id", () => {
    expect(isSameAudiobook(uri("a"), uri("a"))).toBe(true);
    expect(
      isSameAudiobook("abs--1://podcast_episode/season%20a", uri("a"))
    ).toBe(true);
    expect(isSameAudiobook(uri("a"), uri("b"))).toBe(false);
    expect(isSameAudiobook(undefined, uri("a"))).toBe(false);
  });

  it("compares books by address", () => {
    expect(
      isSameAudiobook("library://audiobook/1", "library://audiobook/1")
    ).toBe(true);
    expect(
      isSameAudiobook("library://audiobook/2", "library://audiobook/1")
    ).toBe(false);
    expect(isSameAudiobook(undefined, "library://audiobook/1")).toBe(false);
  });
});

describe("fetchSeason", () => {
  beforeEach(() => send.mockReset());

  it("finds the season of a story", async () => {
    send.mockImplementation(async command =>
      command === "music/item_by_uri"
        ? { podcast: { item_id: "season", provider: "abs", name: "#01: One" } }
        : [episode("b", "B", 2), episode("a", "A", 1)]
    );
    const season = await fetchSeason(uri("b"));
    expect(season.name).toBe("#01: One");
    expect(getStoryIndex(season.stories, uri("b"))).toBe(1);
    expect(send).toHaveBeenLastCalledWith("music/podcasts/podcast_episodes", {
      item_id: "season",
      provider_instance_id_or_domain: "abs",
    });
  });

  it("says when a story has no season", async () => {
    send.mockResolvedValue(undefined);
    await expect(fetchSeason(uri("a"))).rejects.toThrow("did not find");
  });
});
