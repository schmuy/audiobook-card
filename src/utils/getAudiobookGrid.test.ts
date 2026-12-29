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
    expect(getAudiobookGrid(width, null).columns).toBe(columns);
  });

  it("shows more books as the card gets taller, and always one row", () => {
    const counts = [50, 200, 400, 600, 1000].map(height => {
      const { columns, rows } = getAudiobookGrid(736, height);
      return columns * rows;
    });
    expect(counts[0]).toBe(5);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(counts[4]).toBeGreaterThanOrEqual(25);
  });

  it("never needs more room than there is", () => {
    for (let width = 200; width < 2000; width += 37) {
      for (let height = 120; height < 1400; height += 41) {
        const g = getAudiobookGrid(width, height);
        expect(g.columns * (g.coverSize + 16) - 16).toBeLessThanOrEqual(width);
        expect(g.rows * (g.coverSize + 76) - 16).toBeLessThanOrEqual(height);
      }
    }
  });

  it("keeps two rows at the height it asks for", () => {
    for (let width = 200; width < 2500; width += 7) {
      const auto = getAudiobookGrid(width, null);
      expect(getAudiobookGrid(width, auto.autoHeight)).toEqual(auto);
    }
  });

  it("falls back to a phone layout before the card is measured", () => {
    expect(getAudiobookGrid(null, null)).toMatchObject({ columns: 3, rows: 2 });
  });
});

describe("getAudiobookList", () => {
  it.each([
    [366, 1],
    [592, 1],
    [736, 2],
    [1176, 3],
  ])("fits a %ipx wide list with %i columns", (width, columns) => {
    expect(getAudiobookList(width, 400).columns).toBe(columns);
  });

  it("never needs more room than there is, and always shows a row", () => {
    expect(getAudiobookList(366, 20).rows).toBe(1);
    for (let height = 56; height < 1400; height += 13) {
      const { rows, coverSize } = getAudiobookList(366, height);
      expect(rows * (coverSize + 16) - 16).toBeLessThanOrEqual(height);
    }
  });

  it("asks for the same height as the grid", () => {
    for (let width = 200; width < 2500; width += 7) {
      expect(getAudiobookList(width, null).autoHeight).toBe(
        getAudiobookGrid(width, null).autoHeight
      );
    }
  });
});
