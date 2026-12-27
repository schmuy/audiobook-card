import { css } from "@emotion/react";
import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { colors } from "./palette";

const fallbackColors = [
  ["#632a5c", "#8c4182"],
  ["#11505f", "#166b80"],
  ["#5c4410", "#7d5c14"],
  ["#5f1119", "#8c2230"],
  ["#4f2213", "#7a3418"],
  ["#213f2d", "#2f6b48"],
  ["#5a391d", "#87592f"],
  ["#312c66", "#4a409c"],
];

const styles = {
  root: css({
    position: "relative",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.surface,
    // Text on the cover follows its size, not the card's
    containerType: "size",
    // Out of flow, so a large cover never stretches the grid
    "& img": {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "contain",
    },
  }),
  fallback: css({
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "flex-end",
    padding: "9%",
    color: "#fff",
  }),
  fallbackTitle: css({
    fontFamily: "Georgia, 'Noto Serif', serif",
    fontWeight: 700,
    fontSize: "clamp(9px, 12cqw, 30px)",
    lineHeight: 1.2,
    textAlign: "left",
    overflowWrap: "anywhere",
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 4,
    WebkitBoxOrient: "vertical",
  }),
};

const getFallbackBackground = (title: string) => {
  const hash = [...title].reduce(
    (sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973,
    7
  );
  const [from, to] = fallbackColors[hash % fallbackColors.length];
  return `linear-gradient(170deg, ${from}, ${to})`;
};

export type AudiobookCoverProps = {
  title: string;
  image: string | null;
  className?: string;
  style?: Record<string, string | number>;
  children?: ComponentChildren;
};

/** Cover art, or the title when there is no image or it fails to load */
export const AudiobookCover = ({
  title,
  image,
  className,
  style,
  children,
}: AudiobookCoverProps) => {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const hasImage = !!image && image !== failedImage;

  return (
    <div css={styles.root} className={className} style={style}>
      {hasImage ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={() => setFailedImage(image)}
        />
      ) : (
        <div
          css={styles.fallback}
          style={{ background: getFallbackBackground(title) }}
        >
          <div css={styles.fallbackTitle}>{title}</div>
        </div>
      )}
      {children}
    </div>
  );
};
