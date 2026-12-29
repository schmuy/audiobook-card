export const AUDIOBOOK_GRID_GAP = 16;
/** Height of a tile's title and author, with the gaps around them */
const TILE_TEXT_HEIGHT = 60;
const TARGET_COVER_SIZE = 130;
/** Covers may shrink to this size when that shows more of them */
const MIN_COVER_SIZE = 88;
const SHORT_CARD_COVER_SIZE = 48;
const NARROW_GRID_WIDTH = 300;
/** Rows shown when nothing limits the card's height */
const AUTO_ROWS = 2;

const LIST_ROW_HEIGHT = 56;
const LIST_COLUMN_WIDTH = 300;

/** Rows with a small cover, in the same space as the grid */
export const getAudiobookList = (
  width: number | null,
  height: number | null
) => {
  const gap = AUDIOBOOK_GRID_GAP;
  const { autoHeight } = getAudiobookGrid(width, null);
  return {
    columns: Math.max(
      1,
      Math.floor(((width || 0) + gap) / (LIST_COLUMN_WIDTH + gap))
    ),
    rows: Math.max(
      1,
      Math.floor(((height || autoHeight) + gap) / (LIST_ROW_HEIGHT + gap))
    ),
    coverSize: LIST_ROW_HEIGHT,
    /** The same as the grid's, so switching doesn't resize the card */
    autoHeight,
  };
};

/** Fits as many covers as the space allows, so a bigger card shows more */
export const getAudiobookGrid = (
  width: number | null,
  height: number | null
) => {
  const gap = AUDIOBOOK_GRID_GAP;
  const gridWidth = width || 366; // a phone, until the card is measured
  const getColumnWidth = (columns: number) =>
    (gridWidth - gap * (columns - 1)) / columns;

  const baseColumns = Math.max(
    gridWidth < NARROW_GRID_WIDTH ? 2 : 3,
    Math.floor((gridWidth + gap) / (TARGET_COVER_SIZE + gap))
  );
  const baseCover = Math.floor(getColumnWidth(baseColumns));
  const autoHeight = AUTO_ROWS * (baseCover + TILE_TEXT_HEIGHT + gap) - gap;

  let best = { columns: baseColumns, rows: AUTO_ROWS, coverSize: baseCover };
  if (height) {
    const getCover = (columns: number, rows: number) =>
      Math.floor(
        Math.min(
          getColumnWidth(columns),
          (height + gap) / rows - gap - TILE_TEXT_HEIGHT
        )
      );
    best = {
      columns: baseColumns,
      rows: 1,
      coverSize: Math.max(SHORT_CARD_COVER_SIZE, getCover(baseColumns, 1)),
    };
    const getArea = (g: typeof best) => g.columns * g.rows * g.coverSize ** 2;
    // Slightly smaller covers can fill space that would stay empty
    for (let columns = baseColumns; columns <= baseColumns + 3; columns++) {
      for (let rows = 1; ; rows++) {
        const coverSize = getCover(columns, rows);
        const isBase = columns === baseColumns && coverSize === baseCover;
        if (coverSize < MIN_COVER_SIZE && !isBase) break;
        const option = { columns, rows, coverSize };
        if (getArea(option) > getArea(best)) best = option;
      }
    }
  }

  return {
    ...best,
    /** Height to ask for; a card with a set height overrides it */
    autoHeight,
  };
};
