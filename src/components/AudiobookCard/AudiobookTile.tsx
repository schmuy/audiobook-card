import { css } from "@emotion/react";
import { Icon } from "@components";
import { theme } from "@constants";
import { AudiobookCover } from "./AudiobookCover";

const styles = {
  tile: css({
    display: "flex",
    flexDirection: "column",
    gap: 4,
    minWidth: 0,
    minHeight: 0,
    background: "none",
    border: "none",
    padding: 0,
    color: "inherit",
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    touchAction: "manipulation",
  }),
  // Square like audiobook art, shrinking only when the card is short
  cover: css({
    width: "100%",
    aspectRatio: "1",
    flex: "0 1 auto",
    minHeight: 80,
  }),
  badge: css({
    position: "absolute",
    top: 4,
    left: 4,
    minWidth: 20,
    padding: "0 6px",
    borderRadius: 10,
    background: "rgba(0,0,0,0.65)",
    color: "#fff",
    fontSize: 12,
    lineHeight: "20px",
    textAlign: "center",
  }),
  heart: css({ position: "absolute", top: 4, right: 4, color: "#f2b04c" }),
  title: css({
    fontSize: 13,
    lineHeight: "16px",
    height: 32,
    flexShrink: 0,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  subtitle: css({
    fontSize: 11,
    lineHeight: "14px",
    height: 14,
    flexShrink: 0,
    color: theme.colors.onCardMuted,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }),
};

export type AudiobookTileProps = {
  title: string;
  subtitle?: string;
  image: string | null;
  badge?: string;
  favorite?: boolean;
  onClick: () => void;
};

export const AudiobookTile = ({
  title,
  subtitle,
  image,
  badge,
  favorite,
  onClick,
}: AudiobookTileProps) => {
  return (
    <button type="button" css={styles.tile} onClick={onClick}>
      <AudiobookCover css={styles.cover} title={title} image={image}>
        {badge && <span css={styles.badge}>{badge}</span>}
        {favorite && (
          <span css={styles.heart}>
            <Icon icon="mdi:heart" size="x-small" />
          </span>
        )}
      </AudiobookCover>
      <div css={styles.title}>{title}</div>
      <div css={styles.subtitle}>{subtitle}</div>
    </button>
  );
};
