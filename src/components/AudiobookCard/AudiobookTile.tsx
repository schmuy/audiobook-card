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
  cover: css({ flexShrink: 0 }),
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
  heart: css({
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
  onClick,
}: AudiobookTileProps & { coverSize: number }) => {
  return (
    <button type="button" css={[shared.button, styles.tile]} onClick={onClick}>
      <AudiobookCover
        css={styles.cover}
        style={{ width: `${coverSize}px`, height: `${coverSize}px` }}
        title={title}
        image={image}
      >
        {badge && <span css={[styles.label, styles.badge]}>{badge}</span>}
        {count && <span css={[styles.label, styles.count]}>{count}</span>}
        {favorite && (
          <span css={styles.heart}>
            <Icon icon="mdi:heart" size="x-small" />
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
      <div css={styles.title}>{title}</div>
      <div css={[styles.subtitle, shared.ellipsis]}>{subtitle}</div>
    </button>
  );
};
