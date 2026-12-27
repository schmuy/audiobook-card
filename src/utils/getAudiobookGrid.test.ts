import { getAudiobookGrid } from "./getAudiobookGrid";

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
