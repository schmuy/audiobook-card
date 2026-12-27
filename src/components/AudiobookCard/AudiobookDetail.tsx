import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, Spinner } from "@components";
import { theme } from "@constants";
import { MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  computeTrackPosition,
  formatTrackTime,
  getErrorMessage,
  getHasMassCommands,
  getHass,
  getIsAudiobookActive,
  playAudiobook,
  setAudiobookFavorite,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { colors, shared, TOUCH } from "./palette";
import { PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
import { AudiobookSelection } from "./types";
import { useAudiobookInfo } from "./useAudiobookInfo";

const styles = {
  root: css({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  }),
  header: css({
    display: "flex",
    justifyContent: "space-between",
    flexShrink: 0,
  }),
  back: css({ paddingLeft: 12 }),
  heart: css({ width: TOUCH, padding: 0 }),
  favorite: css({ color: colors.accentText }),
  body: css({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 16,
  }),
  bodyWide: css({ flexDirection: "row", gap: 24, alignItems: "center" }),
  cover: css({
    alignSelf: "center",
    height: 260,
    aspectRatio: "1",
    flex: "0 1 260px",
    minHeight: 80,
  }),
  coverWide: css({ height: "auto", flex: 1, maxWidth: 360, maxHeight: "100%" }),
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
    fontSize: 22,
    lineHeight: "27px",
    fontWeight: 700,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 3,
    WebkitBoxOrient: "vertical",
  }),
  muted: css({ color: theme.colors.onCardMuted, fontSize: 14 }),
  error: css({ color: "var(--error-color, #db4437)", fontSize: 14 }),
  player: css({ display: "flex" }),
  bar: css({
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    background: colors.raised,
    marginBottom: 6,
  }),
  barFill: css({ height: "100%", background: colors.accent }),
};

export type AudiobookDetailProps = {
  selection: AudiobookSelection;
  /** Cover beside the text, as opposed to above it */
  isWide: boolean;
  /** Shown in the player's place, next to the library */
  isBesideLibrary: boolean;
  onBack: () => void;
  /** Called when the book has started from here */
  onPlaying: () => void;
  onFavoriteChange: () => void;
} & Omit<PlayerPickerProps, "value"> & { targetPlayer: string };

type Action = "play" | "restart";

export const AudiobookDetail = ({
  selection: { book, series },
  isWide,
  isBesideLibrary,
  onBack,
  onPlaying,
  onFavoriteChange,
  players,
  targetPlayer,
  onChange,
}: AudiobookDetailProps) => {
  const [pending, setPending] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [favorite, setFavorite] = useState(!!book.favorite);
  const { info } = useAudiobookInfo(book.uri);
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

  // Without the add-on, only a book on a player has an author and length
  const loadedOn = players
    .map(p => states[p.entity])
    .find(p => p?.attributes.media_content_id === book.uri);
  const author = info?.author ?? loadedOn?.attributes.media_artist;
  const duration = info?.duration ?? loadedOn?.attributes.media_duration;

  // Starting takes a while; don't pull someone back who has moved on
  const isMounted = useRef(true);
  useEffect(
    () => () => {
      isMounted.current = false;
    },
    []
  );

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
        if (isMounted.current) onPlaying();
      }
    } catch (e) {
      setError(`Could not play: ${getErrorMessage(e)}`);
    } finally {
      setPending(null);
    }
  };

  const toggleFavorite = async () => {
    setError(null);
    setFavorite(!favorite);
    try {
      await setAudiobookFavorite(book.uri, !favorite);
      onFavoriteChange();
    } catch (e) {
      setFavorite(favorite);
      setError(`Could not change the favourite: ${getErrorMessage(e)}`);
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
      <div css={styles.header}>
        <button
          ref={backRef}
          type="button"
          css={[
            shared.button,
            shared.pill,
            styles.back,
            isBesideLibrary && shared.pillRaised,
          ]}
          aria-label={isBesideLibrary ? "Back to player" : "Back to library"}
          onClick={onBack}
        >
          <Icon size="small" icon="mdi:chevron-left" />
          {isBesideLibrary ? "Player" : "Library"}
        </button>
        {getHasMassCommands() && (
          <button
            type="button"
            css={[
              shared.button,
              shared.pill,
              styles.heart,
              isBesideLibrary && shared.pillRaised,
              favorite && styles.favorite,
            ]}
            aria-label="Favourite"
            aria-pressed={favorite}
            onClick={toggleFavorite}
          >
            <Icon
              size="small"
              icon={favorite ? "mdi:heart" : "mdi:heart-outline"}
            />
          </button>
        )}
      </div>
      <div css={[styles.body, isWide && styles.bodyWide]}>
        <AudiobookCover
          css={[styles.cover, isWide && styles.coverWide]}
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
              <div css={styles.bar}>
                <div
                  css={styles.barFill}
                  style={{
                    width: `${(100 * position.currentPosition) / (position.mediaDuration || 1)}%`,
                  }}
                />
              </div>
              <div css={styles.muted}>
                {position.prettyNow} of {position.prettyEnd}
              </div>
            </div>
          )}
          <div css={styles.player}>
            <PlayerPicker
              players={players}
              value={targetPlayer}
              variant={isBesideLibrary ? "buttons" : "menu"}
              isFullWidth
              onChange={entityId => {
                setError(null);
                onChange(entityId);
              }}
            />
          </div>
          <button
            type="button"
            css={[shared.button, shared.pill, shared.selected]}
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
            css={[shared.button, shared.pill, shared.pillRaised]}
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
            {isUnavailable ? "This player is not available." : error}
          </div>
        </div>
      </div>
    </div>
  );
};
