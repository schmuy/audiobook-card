import { css } from "@emotion/react";
import { useLayoutEffect, useRef } from "preact/hooks";
import { Icon } from "@components";
import { theme } from "@constants";
import { colors, shared, TOUCH } from "./palette";
import { useOnShown } from "./useOnShown";

/** Shared with what takes the list's place, so that nothing moves */
export const itemListSpace = css({
  // Three items when nothing sets the height, fewer on a short card
  flex: "1 1 188px",
  minHeight: 130,
  minWidth: 0,
  boxSizing: "border-box",
});

const styles = {
  root: css({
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
  item: css({
    width: "100%",
    minHeight: TOUCH,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "6px 12px",
    boxSizing: "border-box",
    background: "none",
    borderRadius: 12,
    fontSize: 14,
    fontWeight: 600,
    textAlign: "left",
    "&:focus-visible": {
      outline: `2px solid ${colors.accentText}`,
      outlineOffset: -2,
    },
  }),
  itemMuted: css({ color: theme.colors.onCardMuted }),
  itemCurrent: css({
    background: colors.raised,
    color: colors.accentText,
  }),
  number: css({
    width: 26,
    flexShrink: 0,
    display: "flex",
    fontSize: 13,
    fontVariantNumeric: "tabular-nums",
  }),
  numberMuted: css({ color: theme.colors.onCardMuted }),
  title: css({ flex: 1 }),
  aside: css({
    color: theme.colors.onCardMuted,
    fontSize: 12,
    fontVariantNumeric: "tabular-nums",
  }),
};

export type ItemListProps = {
  heading: string;
  items: {
    key: string | number;
    title: string;
    /** Length or start time */
    aside: string;
    isPast: boolean;
    /** Shows a check mark in place of the number */
    isDone?: boolean;
  }[];
  /** -1 when none of these is on the player */
  currentIndex: number;
  disabled: boolean;
  /** Draws the list on its own surface */
  isBoxed: boolean;
  onSelect: (index: number) => void;
};

/** Chapters of a book, or stories of a season */
export const ItemList = ({
  heading,
  items,
  currentIndex,
  disabled,
  isBoxed,
  onSelect,
}: ItemListProps) => {
  const listRef = useRef<HTMLOListElement>(null);

  // Not scrollIntoView, which would also scroll the dashboard
  const showCurrent = () => {
    const list = listRef.current;
    const item = list?.children[currentIndex] as HTMLElement | undefined;
    if (!list || !item) return;
    list.scrollTop =
      item.offsetTop - (list.clientHeight - item.offsetHeight) / 2;
  };
  useLayoutEffect(showCurrent, [items.length, currentIndex]);
  useOnShown(showCurrent);

  return (
    <div css={[itemListSpace, styles.root, isBoxed && styles.boxed]}>
      <div css={[styles.heading, shared.eyebrow]}>
        <span>{heading}</span>
        <span>
          {currentIndex >= 0 && `${currentIndex + 1} / `}
          {items.length}
        </span>
      </div>
      <div css={styles.scroller}>
        <ol css={styles.list} ref={listRef} aria-label={heading}>
          {items.map(({ key, title, aside, isPast, isDone }, index) => {
            const isCurrent = index === currentIndex;
            return (
              <li key={key}>
                <button
                  type="button"
                  css={[
                    shared.button,
                    styles.item,
                    isPast && styles.itemMuted,
                    isCurrent && styles.itemCurrent,
                  ]}
                  aria-current={isCurrent ? "true" : undefined}
                  aria-label={isDone ? `${title}, finished` : undefined}
                  disabled={disabled}
                  onClick={() => onSelect(index)}
                >
                  <span css={[styles.number, !isCurrent && styles.numberMuted]}>
                    {isCurrent ? (
                      <Icon size="x-small" icon="mdi:poll" />
                    ) : isDone ? (
                      <Icon size="x-small" icon="mdi:check" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span css={[shared.ellipsis, styles.title]}>{title}</span>
                  <span css={styles.aside}>{aside}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
};
