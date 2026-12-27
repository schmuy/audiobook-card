import { css } from "@emotion/react";
import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { theme } from "@constants";

const styles = {
  root: css({
    position: "relative",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: theme.colors.onCardDivider,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    // Out of flow, so a large cover never stretches the grid
    "& img": {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "contain",
    },
  }),
  rootWithImage: css({ backgroundColor: "transparent" }),
  fallbackTitle: css({
    padding: 8,
    fontSize: 13,
    fontWeight: 600,
    textAlign: "center",
    overflow: "hidden",
  }),
};

export type AudiobookCoverProps = {
  title: string;
  image: string | null;
  className?: string;
  children?: ComponentChildren;
};

/** Cover art, or the title when there is no image or it fails to load */
export const AudiobookCover = ({
  title,
  image,
  className,
  children,
}: AudiobookCoverProps) => {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const hasImage = !!image && image !== failedImage;

  return (
    <div
      css={[styles.root, hasImage && styles.rootWithImage]}
      className={className}
    >
      {hasImage ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={() => setFailedImage(image)}
        />
      ) : (
        <div css={styles.fallbackTitle}>{title}</div>
      )}
      {children}
    </div>
  );
};
