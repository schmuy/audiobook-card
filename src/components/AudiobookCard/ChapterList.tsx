import { css } from "@emotion/react";
import { useEffect, useRef } from "preact/hooks";
import { theme } from "@constants";
import { AudiobookChapter, formatTrackTime } from "@utils";

const styles = {
  // The list is out of flow, so it scrolls instead of growing the card
  root: css({ position: "relative", flex: 1, minHeight: 180, minWidth: 0 }),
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
    minHeight: 52,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "6px 12px",
    boxSizing: "border-box",
    background: "none",
    border: "none",
    borderRadius: 8,
    color: theme.colors.onCard,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    touchAction: "manipulation",
    "&:disabled": { cursor: "not-allowed", opacity: 0.5 },
  }),
  chapterCurrent: css({
    background: theme.colors.onCardDivider,
    fontWeight: 600,
  }),
  title: css({
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }),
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
  onSelect: (start: number) => void;
};

export const ChapterList = ({
  chapters,
  currentIndex,
  disabled,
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
    <div css={styles.root}>
      <ol css={styles.list} ref={listRef} aria-label="Chapters">
        {chapters.map((chapter, index) => (
          <li key={chapter.start}>
            <button
              type="button"
              css={[
                styles.chapter,
                index === currentIndex && styles.chapterCurrent,
              ]}
              aria-current={index === currentIndex ? "true" : undefined}
              disabled={disabled}
              onClick={() => onSelect(chapter.start)}
            >
              <span css={styles.title}>{chapter.title}</span>
              <span css={styles.time}>
                {formatTrackTime(chapter.end - chapter.start)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
};
