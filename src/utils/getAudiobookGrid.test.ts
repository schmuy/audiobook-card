import { getAudiobookGrid, getAudiobookList } from "./getAudiobookGrid";

describe("getAudiobookGrid", () => {
  it.each([
    [240, 2],
    [366, 3],
    [464, 3],
    [736, 5],
    [1176, 8],
    [1800, 12],
  ])("fits a %ipx wide grid with %i columns", (width, columns) => {
    expect(getAudiobookGrid(width).columns).toBe(columns);
  });

  it("fills the width without going over it", () => {
    for (let width = 200; width < 2500; width += 7) {
      const { columns, coverSize } = getAudiobookGrid(width);
      const used = columns * (coverSize + 16) - 16;
      expect(used).toBeLessThanOrEqual(width);
      expect(used).toBeGreaterThan(width - columns);
    }
  });

  it("falls back to a phone layout before the card is measured", () => {
    expect(getAudiobookGrid(null)).toEqual(getAudiobookGrid(366));
  });
});

describe("getAudiobookList", () => {
  it.each([
    [366, 1],
    [592, 1],
    [736, 2],
    [1176, 3],
  ])("fits a %ipx wide list with %i columns", (width, columns) => {
    expect(getAudiobookList(width).columns).toBe(columns);
  });

  it("asks for the same height as the grid", () => {
    expect(getAudiobookList(736).autoHeight).toBe(
      getAudiobookGrid(736).autoHeight
    );
  });
});
