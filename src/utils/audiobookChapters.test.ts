import {
  getCurrentChapterIndex,
  getNextChapterStart,
  getPreviousChapterStart,
} from "./audiobookChapters";

const chapters = [
  { title: "Intro", start: 0, end: 35.2 },
  { title: "One", start: 35.2, end: 160 },
  { title: "Two", start: 160, end: 300 },
];

describe("chapter positions", () => {
  it.each([
    [0, 0],
    [20, 0],
    [35, 1], // a seek to 35.2 that was rounded down
    [100, 1],
    [999, 2],
  ])("finds the chapter at %d s", (position, index) => {
    expect(getCurrentChapterIndex(chapters, position)).toBe(index);
  });

  it("restarts the chapter first, then goes to the previous one", () => {
    expect(getPreviousChapterStart(chapters, 100)).toBe(35.2);
    expect(getPreviousChapterStart(chapters, 37)).toBe(0);
    expect(getPreviousChapterStart(chapters, 2)).toBe(0);
  });

  it("has no next chapter at the end, and none at all without chapters", () => {
    expect(getNextChapterStart(chapters, 100)).toBe(160);
    expect(getNextChapterStart(chapters, 200)).toBeNull();
    expect(getNextChapterStart([], 10)).toBeNull();
    expect(getPreviousChapterStart([], 10)).toBeNull();
    expect(getCurrentChapterIndex([], 10)).toBe(-1);
  });
});
