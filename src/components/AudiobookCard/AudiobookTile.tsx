import { css } from "@emotion/react";
import { Icon } from "@components";
import { theme } from "@constants";
import { AudiobookCover } from "./AudiobookCover";
import { colors, shared } from "./palette";

const styles = {
  tile: css({
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    minWidth: 0,
    minHeight: 0,
    background: "none",
    padding: 0,
    borderRadius: 12,
    textAlign: "left",
  }),
  row: css({
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
  }),
  cover: css({ flexShrink: 0 }),
  coverRow: css({ borderRadius: 8 }),
  text: css({ width: "100%", minWidth: 0 }),
  textRow: css({ flex: 1, width: "auto" }),
  titleRow: css({ marginTop: 0 }),
  aside: css({
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    gap: 6,
    color: theme.colors.onCardMuted,
    fontSize: 13,
  }),
  starRow: css({ display: "flex", color: colors.accentText }),
  label: css({
    position: "absolute",
    top: 6,
    padding: "0 8px",
    borderRadius: 8,
    background: "rgba(0,0,0,0.68)",
    color: "#fff",
    fontSize: 12,
    fontWeight: 600,
    lineHeight: "22px",
  }),
  badge: css({ left: 6 }),
  count: css({ right: 6 }),
  star: css({
    position: "absolute",
    top: 6,
    right: 6,
    width: 28,
    height: 28,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    background: "rgba(0,0,0,0.68)",
    color: colors.accent,
  }),
  progress: css({
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 5,
    background: "rgba(0,0,0,0.55)",
  }),
  progressFill: css({ height: "100%", background: colors.accent }),
  title: css({
    marginTop: 8,
    width: "100%",
    maxHeight: 34,
    fontSize: 14,
    fontWeight: 600,
    lineHeight: "17px",
    flexShrink: 0,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  subtitle: css({
    marginTop: 1,
    width: "100%",
    fontSize: 13,
    lineHeight: "17px",
    flexShrink: 0,
    color: theme.colors.onCardMuted,
  }),
};

export type AudiobookTileProps = {
  title: string;
  subtitle?: string;
  image: string | null;
  /** Rank or number in the series */
  badge?: string;
  /** Number of books, for a series or author */
  count?: string;
  favorite?: boolean;
  /** Part listened to, from 0 to 1 */
  progress?: number;
  onClick: () => void;
};

export const AudiobookTile = ({
  title,
  subtitle,
  image,
  badge,
  count,
  favorite,
  progress,
  coverSize,
  isRow,
  onClick,
}: AudiobookTileProps & {
  coverSize: number;
  /** A line in a list, as opposed to a cover with text below */
  isRow: boolean;
}) => {
  return (
    <button
      type="button"
      css={[shared.button, styles.tile, isRow && styles.row]}
      onClick={onClick}
    >
      <AudiobookCover
        css={[styles.cover, isRow && styles.coverRow]}
        style={{ width: `${coverSize}px`, height: `${coverSize}px` }}
        title={title}
        image={image}
      >
        {!isRow && badge && (
          <span css={[styles.label, styles.badge]}>{badge}</span>
        )}
        {!isRow && count && (
          <span css={[styles.label, styles.count]}>{count}</span>
        )}
        {!isRow && favorite && (
          <span css={styles.star}>
            <Icon icon="mdi:star" size="x-small" />
          </span>
        )}
        {!!progress && (
          <div css={styles.progress}>
            <div
              css={styles.progressFill}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        )}
      </AudiobookCover>
      <div css={[styles.text, isRow && styles.textRow]}>
        <div css={[styles.title, isRow && styles.titleRow]}>{title}</div>
        <div css={[styles.subtitle, shared.ellipsis]}>{subtitle}</div>
      </div>
      {isRow && (badge || count || favorite) && (
        <div css={styles.aside}>
          {badge}
          {count}
          {favorite && (
            <span css={styles.starRow}>
              <Icon icon="mdi:star" size="x-small" />
            </span>
          )}
        </div>
      )}
    </button>
  );
};
