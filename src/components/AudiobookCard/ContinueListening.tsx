import { css } from "@emotion/react";
import { theme } from "@constants";
import {
  AudiobookSummary,
  cleanAudiobookTitle,
  getCurrentChapterIndex,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { colors, shared } from "./palette";
import { AudiobookItem } from "./types";
import { useAudiobookInfo } from "./useAudiobookInfo";

const styles = {
  root: css({
    display: "flex",
    flexDirection: "column",
    gap: 8,
    flexShrink: 0,
  }),
  row: css({ display: "flex", gap: 12 }),
  item: css({
    flex: "1 1 0",
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: 8,
    borderRadius: 16,
    background: colors.surface,
    textAlign: "left",
  }),
  cover: css({ width: 76, height: 76, flexShrink: 0 }),
  text: css({ flex: 1, minWidth: 0 }),
  title: css({
    fontSize: 14,
    lineHeight: "18px",
    fontWeight: 600,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  muted: css({
    marginTop: 3,
    fontSize: 13,
    color: theme.colors.onCardMuted,
  }),
  bar: css({
    marginTop: 6,
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
    background: colors.raised,
  }),
  barFill: css({ height: "100%", background: colors.accent }),
};

const formatRemaining = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
};

export type ContinueEntry = { book: AudiobookItem; summary: AudiobookSummary };

type ContinueItemProps = ContinueEntry & { onClick: () => void };

const ContinueItem = ({
  book,
  summary: { position, duration },
  onClick,
}: ContinueItemProps) => {
  const { info } = useAudiobookInfo(book.uri);
  const { title } = cleanAudiobookTitle(book.name);
  const chapter = getCurrentChapterIndex(info?.chapters ?? [], position) + 1;
  const details = [
    chapter ? `Ch. ${chapter}` : null,
    duration ? `${formatRemaining(duration - position)} left` : null,
  ].filter(Boolean);

  return (
    <button type="button" css={[shared.button, styles.item]} onClick={onClick}>
      <AudiobookCover css={styles.cover} title={title} image={book.image} />
      <div css={styles.text}>
        <div css={styles.title}>{title}</div>
        <div css={[styles.muted, shared.ellipsis]}>{details.join(" · ")}</div>
        {duration && (
          <div css={styles.bar}>
            <div
              css={styles.barFill}
              style={{
                width: `${Math.min(100, (100 * position) / duration)}%`,
              }}
            />
          </div>
        )}
      </div>
    </button>
  );
};

export type ContinueListeningProps = {
  entries: ContinueEntry[];
  onSelect: (book: AudiobookItem) => void;
};

export const ContinueListening = ({
  entries,
  onSelect,
}: ContinueListeningProps) => (
  <div css={styles.root} role="group" aria-label="Continue listening">
    <div css={shared.eyebrow}>Continue listening</div>
    <div css={styles.row}>
      {entries.map(entry => (
        <ContinueItem
          key={entry.book.uri}
          {...entry}
          onClick={() => onSelect(entry.book)}
        />
      ))}
    </div>
  </div>
);
