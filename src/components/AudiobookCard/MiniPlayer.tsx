import { css } from "@emotion/react";
import { useState } from "preact/hooks";
import { Icon, Spinner } from "@components";
import { theme } from "@constants";
import { MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  cleanStoryTitle,
  computeTrackPosition,
  getCurrentChapterIndex,
  getErrorMessage,
  getIsAudiobookActive,
  isStoryUri,
  parseSeasonName,
  toggleAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { colors, shared } from "./palette";
import { useAudiobookInfo } from "./useAudiobookInfo";
import { useAudiobookSeason } from "./useAudiobookSeason";

const styles = {
  root: css({
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: 8,
    flexShrink: 0,
    borderRadius: 18,
    background: colors.raised,
  }),
  open: css({
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: 0,
    background: "none",
    textAlign: "left",
  }),
  cover: css({ width: 48, height: 48, borderRadius: 8, flexShrink: 0 }),
  text: css({ flex: 1, minWidth: 0 }),
  title: css({ fontWeight: 600, fontSize: 15, lineHeight: "20px" }),
  muted: css({
    color: theme.colors.onCardMuted,
    fontSize: 13,
    lineHeight: "18px",
  }),
  toggle: css({
    width: 48,
    height: 48,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
    borderRadius: "50%",
  }),
};

export type MiniPlayerProps = {
  entityId: string;
  player: MediaPlayerEntity;
  playerName: string;
  uri: string;
  onOpen: () => void;
};

export const MiniPlayer = ({
  entityId,
  player,
  playerName,
  uri,
  onOpen,
}: MiniPlayerProps) => {
  const { info } = useAudiobookInfo(isStoryUri(uri) ? null : uri);
  const { season } = useAudiobookSeason(isStoryUri(uri) ? uri : null);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPlaying =
    getIsAudiobookActive(player, uri) && player.state !== "paused";
  const name = player.attributes.media_title ?? "";
  const title = isStoryUri(uri)
    ? cleanStoryTitle(name)
    : cleanAudiobookTitle(name).title;
  const chapters = info?.chapters ?? [];
  const position = computeTrackPosition(player)?.currentPosition ?? 0;
  const chapter = chapters[getCurrentChapterIndex(chapters, position)]?.title;

  const toggle = async () => {
    setError(null);
    setIsStarting(!isPlaying);
    try {
      await toggleAudiobook(entityId, uri);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div css={styles.root}>
      <button
        type="button"
        css={[shared.button, styles.open]}
        aria-label={`${isPlaying ? "Now playing" : "Paused"}: ${title}`}
        onClick={onOpen}
      >
        <AudiobookCover
          css={styles.cover}
          title={title}
          image={player.attributes.entity_picture ?? null}
        />
        <div css={styles.text}>
          <div css={[styles.title, shared.ellipsis]}>{chapter ?? title}</div>
          <div role="status" css={[styles.muted, shared.ellipsis]}>
            {error
              ? `That did not work: ${error}`
              : [
                  chapter
                    ? title
                    : season && parseSeasonName(season.name).title,
                  playerName,
                ]
                  .filter(Boolean)
                  .join(" · ")}
          </div>
        </div>
      </button>
      <button
        type="button"
        css={[shared.button, styles.toggle, shared.selected]}
        aria-label={isPlaying ? "Pause" : "Play"}
        disabled={isStarting}
        onClick={toggle}
      >
        {isStarting ? (
          <Spinner size="small" />
        ) : (
          <Icon size="small" icon={isPlaying ? "mdi:pause" : "mdi:play"} />
        )}
      </button>
    </div>
  );
};
