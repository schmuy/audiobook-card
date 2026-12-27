import { css } from "@emotion/react";
import { useEffect, useRef } from "preact/hooks";
import { Icon } from "@components";
import { theme } from "@constants";
import { AudiobookChapter, formatTrackTime } from "@utils";
import { colors, shared, TOUCH } from "./palette";

const styles = {
  root: css({
    // Three chapters when nothing sets the height, fewer on a short card
    flex: "1 1 188px",
    minHeight: 130,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 8,
  }),
  boxed: css({
    background: colors.surface,
    borderRadius: 20,
    padding: "12px 8px 8px",
  }),
  heading: css({
    display: "flex",
    justifyContent: "space-between",
    flexShrink: 0,
    padding: "0 12px",
  }),
  // The list is out of flow, so it scrolls instead of growing the card
  scroller: css({ position: "relative", flex: 1, minHeight: 0 }),
  list: css({
    position: "absolute",
    inset: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
    margin: 0,
    padding: 0,
    listStyle: "none",
  }),
  chapter: css({
    width: "100%",
    minHeight: TOUCH,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "6px 12px",
    boxSizing: "border-box",
    background: "none",
    borderRadius: 12,
    fontSize: 15,
    fontWeight: 600,
    textAlign: "left",
    "&:focus-visible": {
      outline: `2px solid ${colors.accentText}`,
      outlineOffset: -2,
    },
  }),
  chapterPast: css({ color: theme.colors.onCardMuted }),
  chapterCurrent: css({
    background: colors.raised,
    color: colors.accentText,
  }),
  number: css({
    width: 26,
    flexShrink: 0,
    display: "flex",
    fontSize: 14,
    fontVariantNumeric: "tabular-nums",
  }),
  numberMuted: css({ color: theme.colors.onCardMuted }),
  title: css({ flex: 1 }),
  time: css({
    color: theme.colors.onCardMuted,
    fontSize: 13,
    fontVariantNumeric: "tabular-nums",
  }),
};

export type ChapterListProps = {
  chapters: AudiobookChapter[];
  currentIndex: number;
  disabled: boolean;
  /** Draws the list on its own surface */
  isBoxed: boolean;
  onSelect: (start: number) => void;
};

export const ChapterList = ({
  chapters,
  currentIndex,
  disabled,
  isBoxed,
  onSelect,
}: ChapterListProps) => {
  const listRef = useRef<HTMLOListElement>(null);

  // Not scrollIntoView, which would also scroll the dashboard
  useEffect(() => {
    const list = listRef.current;
    const item = list?.children[currentIndex] as HTMLElement | undefined;
    if (!list || !item) return;
    list.scrollTop =
      item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  }, [chapters.length, currentIndex]);

  return (
    <div css={[styles.root, isBoxed && styles.boxed]}>
      <div css={[styles.heading, shared.eyebrow]}>
        <span>Chapters</span>
        <span>
          {currentIndex + 1} / {chapters.length}
        </span>
      </div>
      <div css={styles.scroller}>
        <ol css={styles.list} ref={listRef} aria-label="Chapters">
          {chapters.map((chapter, index) => {
            const isCurrent = index === currentIndex;
            return (
              <li key={chapter.start}>
                <button
                  type="button"
                  css={[
                    shared.button,
                    styles.chapter,
                    index < currentIndex && styles.chapterPast,
                    isCurrent && styles.chapterCurrent,
                  ]}
                  aria-current={isCurrent ? "true" : undefined}
                  disabled={disabled}
                  onClick={() => onSelect(chapter.start)}
                >
                  <span css={[styles.number, !isCurrent && styles.numberMuted]}>
                    {isCurrent ? (
                      <Icon size="x-small" icon="mdi:poll" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span css={[shared.ellipsis, styles.title]}>
                    {chapter.title}
                  </span>
                  <span css={styles.time}>
                    {formatTrackTime(chapter.start)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};
