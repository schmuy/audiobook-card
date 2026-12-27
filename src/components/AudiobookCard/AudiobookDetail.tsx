import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, IconButton, ProgressBar, Spinner } from "@components";
import { theme } from "@constants";
import { MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  computeTrackPosition,
  formatTrackTime,
  getHass,
  getIsAudiobookActive,
  playAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
import { AudiobookSelection } from "./types";

const styles = {
  root: css({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  }),
  body: css({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  }),
  bodyWide: css({ flexDirection: "row", gap: 24, alignItems: "center" }),
  cover: css({
    flex: 1,
    minHeight: 160,
    width: "100%",
    "& img": { objectFit: "contain" },
  }),
  coverWide: css({ alignSelf: "stretch" }),
  coverWithImage: css({ backgroundColor: "transparent" }),
  info: css({
    display: "flex",
    flexDirection: "column",
    gap: 10,
    flexShrink: 0,
    minWidth: 0,
  }),
  infoWide: css({ flex: 1 }),
  title: css({
    margin: 0,
    fontSize: 20,
    lineHeight: "26px",
    fontWeight: 600,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 3,
    WebkitBoxOrient: "vertical",
  }),
  muted: css({ color: theme.colors.onCardMuted, fontSize: 14 }),
  error: css({ color: "var(--error-color, #db4437)", fontSize: 14 }),
  player: css({ display: "flex" }),
  button: css({
    minHeight: 52,
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 26,
    border: `1px solid ${theme.colors.onCardDivider}`,
    background: "none",
    color: theme.colors.onCard,
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
    touchAction: "manipulation",
    "&:disabled": { opacity: 0.5, cursor: "not-allowed" },
  }),
  buttonPrimary: css({
    background: theme.colors.onCard,
    color: theme.colors.card,
    "--icon-primary-color": theme.colors.card,
  }),
};

export type AudiobookDetailProps = {
  selection: AudiobookSelection;
  isWide: boolean;
  onBack: () => void;
} & Omit<PlayerPickerProps, "value"> & { targetPlayer: string };

type Action = "play" | "restart";

const getErrorMessage = (e: unknown) =>
  e && typeof e === "object" && "message" in e
    ? String(e.message)
    : "Unknown error";

export const AudiobookDetail = ({
  selection: { book, series },
  isWide,
  onBack,
  players,
  targetPlayer,
  onChange,
}: AudiobookDetailProps) => {
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const backRef = useRef<HTMLButtonElement>(null);

  const { title, edition, seriesLabel } = cleanAudiobookTitle(book.name);
  const states = getHass().states as Record<
    string,
    MediaPlayerEntity | undefined
  >;
  const player = states[targetPlayer];
  const isUnavailable = !player || player.state === "unavailable";
  const isActive = getIsAudiobookActive(player, book.uri);
  const isPlaying = isActive && player?.state !== "paused";
  const position = isActive && player ? computeTrackPosition(player) : null;

  // Music Assistant only gives author and length for a book on a player
  const loadedOn = players
    .map(p => states[p.entity])
    .find(p => p?.attributes.media_content_id === book.uri);
  const author = loadedOn?.attributes.media_artist;
  const duration = loadedOn?.attributes.media_duration;

  useEffect(() => backRef.current?.focus(), []);

  // On the document, because disabling a focused button drops its focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => setTick(tick => tick + 1), 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const run = async (action: Action) => {
    setPending(action);
    setError(null);
    try {
      if (action === "play" && isPlaying) {
        await getHass().callService("media_player", "media_pause", {
          entity_id: targetPlayer,
        });
      } else {
        await playAudiobook({
          entityId: targetPlayer,
          uri: book.uri,
          fromStart: action === "restart",
        });
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setPending(null);
    }
  };

  const playLabel = isPlaying ? "Pause" : isActive ? "Resume" : "Play";
  const details = [
    series ?? seriesLabel?.replace(/^#\s*/, "Book "),
    edition,
    duration ? formatTrackTime(duration, true) : null,
  ].filter(Boolean);

  return (
    <div css={styles.root}>
      <IconButton
        ref={backRef}
        style={{ minWidth: 44, minHeight: 44, alignSelf: "flex-start" }}
        icon="mdi:arrow-left"
        size="small"
        aria-label="Back to library"
        onClick={onBack}
      />
      <div css={[styles.body, isWide && styles.bodyWide]}>
        <AudiobookCover
          css={[
            styles.cover,
            isWide && styles.coverWide,
            !!book.image && styles.coverWithImage,
          ]}
          title={title}
          image={book.image}
        />
        <div css={[styles.info, isWide && styles.infoWide]}>
          <h2 css={styles.title}>{title}</h2>
          {author && <div>{author}</div>}
          {details.length > 0 && (
            <div css={styles.muted}>{details.join(" · ")}</div>
          )}
          {position && (
            <div>
              <ProgressBar
                value={position.currentPosition}
                min={0}
                max={position.mediaDuration}
              />
              <div css={styles.muted}>
                {position.prettyNow} of {position.prettyEnd}
              </div>
            </div>
          )}
          <div css={styles.player}>
            <PlayerPicker
              players={players}
              value={targetPlayer}
              onChange={entityId => {
                setError(null);
                onChange(entityId);
              }}
            />
          </div>
          <button
            type="button"
            css={[styles.button, styles.buttonPrimary]}
            disabled={isUnavailable || !!pending}
            onClick={() => run("play")}
          >
            {pending === "play" ? (
              <Spinner size="small" />
            ) : (
              <Icon size="small" icon={isPlaying ? "mdi:pause" : "mdi:play"} />
            )}
            {playLabel}
          </button>
          <button
            type="button"
            css={styles.button}
            disabled={isUnavailable || !!pending}
            onClick={() => run("restart")}
          >
            {pending === "restart" ? (
              <Spinner size="small" />
            ) : (
              <Icon size="small" icon="mdi:restart" />
            )}
            Play again from the start
          </button>
          <div role="status" css={styles.error}>
            {isUnavailable
              ? "This player is not available."
              : error && `Could not play: ${error}`}
          </div>
        </div>
      </div>
    </div>
  );
};
