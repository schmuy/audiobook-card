import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, Spinner } from "@components";
import { theme } from "@constants";
import { MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  computeTrackPosition,
  formatTrackTime,
  getCurrentChapterIndex,
  getErrorMessage,
  getHasMassCommands,
  getHass,
  getIsAudiobookActive,
  playAudiobook,
  setAudiobookFavorite,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { ChapterList } from "./ChapterList";
import { itemListSpace } from "./ItemList";
import { colors, shared, TOUCH } from "./palette";
import { PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
import { AudiobookSelection } from "./types";
import { useAudiobookInfo } from "./useAudiobookInfo";

/** Shared with the details of a season */
export const detailStyles = {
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
  star: css({ width: TOUCH, padding: 0 }),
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
  // With chapters: the cover beside the text, to leave room for the list
  book: css({ display: "flex", gap: 16, flexShrink: 0, minHeight: 128 }),
  bookCover: css({ width: 128, height: 128, flex: "none" }),
  bookText: css({
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  }),
  bookTitle: css({ WebkitLineClamp: 2 }),
  chapterSpace: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  }),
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

const styles = detailStyles;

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

type Action = "play" | "restart" | "chapter";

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
  const { info, loading, error: infoError } = useAudiobookInfo(book.uri);
  const chapters = info?.chapters ?? [];
  const hasChapterSpace = getHasMassCommands();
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

  const run = async (action: Action, startAt?: number) => {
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
          startAt,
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

  const text = (
    <>
      <h2 css={[styles.title, hasChapterSpace && styles.bookTitle]}>{title}</h2>
      {author && <div css={shared.ellipsis}>{author}</div>}
      {details.length > 0 && (
        <div css={styles.muted}>{details.join(" · ")}</div>
      )}
    </>
  );

  const actions = (
    <>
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
        {pending === "play" || pending === "chapter" ? (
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
        onClick={() => run("restart", 0)}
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
    </>
  );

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
              styles.star,
              isBesideLibrary && shared.pillRaised,
              favorite && styles.favorite,
            ]}
            aria-label="Favourite"
            aria-pressed={favorite}
            onClick={toggleFavorite}
          >
            <Icon
              size="small"
              icon={favorite ? "mdi:star" : "mdi:star-outline"}
            />
          </button>
        )}
      </div>
      {hasChapterSpace ? (
        <>
          <div css={styles.book}>
            <AudiobookCover
              css={styles.bookCover}
              title={title}
              image={book.image}
            />
            <div css={styles.bookText}>{text}</div>
          </div>
          <div css={styles.info}>{actions}</div>
          {chapters.length > 0 ? (
            <ChapterList
              heading="Start from a chapter"
              chapters={chapters}
              currentIndex={
                position
                  ? getCurrentChapterIndex(chapters, position.currentPosition)
                  : -1
              }
              disabled={isUnavailable || !!pending}
              isBoxed={!isBesideLibrary}
              onSelect={start => run("chapter", start)}
            />
          ) : (
            <div css={[itemListSpace, styles.chapterSpace, styles.muted]}>
              {loading ? (
                <Spinner />
              ) : (
                infoError && `Could not load chapters: ${infoError}`
              )}
            </div>
          )}
        </>
      ) : (
        <div css={[styles.body, isWide && styles.bodyWide]}>
          <AudiobookCover
            css={[styles.cover, isWide && styles.coverWide]}
            title={title}
            image={book.image}
          />
          <div css={[styles.info, isWide && styles.infoWide]}>
            {text}
            {actions}
          </div>
        </div>
      )}
    </div>
  );
};
