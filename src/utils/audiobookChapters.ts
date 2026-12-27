export type AudiobookChapter = { title: string; start: number; end: number };

// Players round seeks down to whole seconds, which can land just before the
// chapter that was asked for
const START_TOLERANCE = 1;
const RESTART_THRESHOLD = 4;

/** Index of the chapter at a position, or -1 without chapters */
export const getCurrentChapterIndex = (
  chapters: AudiobookChapter[],
  position: number
) => {
  let current = chapters.length ? 0 : -1;
  chapters.forEach((chapter, index) => {
    if (chapter.start <= position + START_TOLERANCE) current = index;
  });
  return current;
};

/** Like a CD player: back to the start of this chapter, then the one before */
export const getPreviousChapterStart = (
  chapters: AudiobookChapter[],
  position: number
) => {
  const index = getCurrentChapterIndex(chapters, position);
  if (index < 0) return null;
  const { start } = chapters[index];
  return position - start > RESTART_THRESHOLD || index === 0
    ? start
    : chapters[index - 1].start;
};

export const getNextChapterStart = (
  chapters: AudiobookChapter[],
  position: number
) => chapters[getCurrentChapterIndex(chapters, position) + 1]?.start ?? null;
