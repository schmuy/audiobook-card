export const AUDIOBOOK_GRID_GAP = 16;
/** Height of a tile's title and author, with the gaps around them */
const TILE_TEXT_HEIGHT = 60;
const TARGET_COVER_SIZE = 130;
const NARROW_GRID_WIDTH = 300;
/** Shown when nothing limits the height; the part row hints at scrolling */
const AUTO_ROWS = 2.4;

export const AUDIOBOOK_LIST_GAP = 8;
const LIST_COVER_SIZE = 44;
const LIST_COLUMN_WIDTH = 300;

/** As many covers next to each other as fit, filling the width */
export const getAudiobookGrid = (width: number | null) => {
  const gap = AUDIOBOOK_GRID_GAP;
  const gridWidth = width || 366; // a phone, until the card is measured
  const columns = Math.max(
    gridWidth < NARROW_GRID_WIDTH ? 2 : 3,
    Math.floor((gridWidth + gap) / (TARGET_COVER_SIZE + gap))
  );
  const coverSize = Math.floor((gridWidth - gap * (columns - 1)) / columns);
  return {
    columns,
    coverSize,
    /** Height to ask for; a card with a set height overrides it */
    autoHeight: Math.round(AUTO_ROWS * (coverSize + TILE_TEXT_HEIGHT + gap)),
  };
};

/** Rows with a small cover, in the same space as the grid */
export const getAudiobookList = (width: number | null) => ({
  columns: Math.max(
    1,
    Math.floor(
      ((width || 0) + AUDIOBOOK_GRID_GAP) /
        (LIST_COLUMN_WIDTH + AUDIOBOOK_GRID_GAP)
    )
  ),
  coverSize: LIST_COVER_SIZE,
  /** The same as the grid's, so switching doesn't resize the card */
  autoHeight: getAudiobookGrid(width).autoHeight,
});
