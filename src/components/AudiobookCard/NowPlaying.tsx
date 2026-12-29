import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, Spinner } from "@components";
import { theme } from "@constants";
import { MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  cleanStoryTitle,
  computeTrackPosition,
  formatTrackTime,
  getCurrentChapterIndex,
  getErrorMessage,
  getHass,
  getIsAudiobookActive,
  getLoadedAudiobookUri,
  getNextChapterStart,
  getPreviousChapterStart,
  getStoryIndex,
  isStoryUri,
  parseSeasonName,
  playAudiobook,
  setVolume,
  toggleAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { ChapterList } from "./ChapterList";
import { itemListSpace } from "./ItemList";
import { colors, shared } from "./palette";
import { getPlayerName, PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
import { RangeSlider } from "./RangeSlider";
import { SleepTimer } from "./SleepTimer";
import { StoryList } from "./StoryList";
import { useAudiobookInfo } from "./useAudiobookInfo";
import { useAudiobookSeason } from "./useAudiobookSeason";

const SKIP_SECONDS = 30;
// Further in than this, Previous goes back to the start of the story
const RESTART_THRESHOLD = 4;
// Dragging to the end of a chapter stays in it: the next one counts from a
// second before its start
const CHAPTER_END_MARGIN = 2;
// How long to trust a seek before the player reports its new position
const SEEK_TIMEOUT = 5000;

// Between the sizes that Icon offers
const getIconStyle = (size: number) => ({
  "&& ha-icon": { "--mdc-icon-size": `${size}px`, width: size, height: size },
});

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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    flexShrink: 0,
  }),
  back: css({ paddingLeft: 12, flexShrink: 0 }),
  // Phone: the cover above the text, giving way when the card is short
  book: css({
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 10,
    flex: "0 1 auto",
    minHeight: 0,
    textAlign: "center",
  }),
  cover: css({
    height: 120,
    aspectRatio: "1",
    flex: "0 1 120px",
    minHeight: 56,
  }),
  text: css({ flexShrink: 0, minWidth: 0, width: "100%" }),
  bookBeside: css({
    flexDirection: "row",
    // Keeps the title in place, however many lines there are
    alignItems: "flex-start",
    // Room for a title of two lines, so a shorter one doesn't move the rest
    minHeight: 146,
    flexShrink: 0,
    gap: 16,
    textAlign: "left",
  }),
  // Smaller on a narrow panel, where the times need the width
  coverBeside: css({ height: "auto", width: "min(128px, 32%)", flex: "none" }),
  textBeside: css({ flex: 1 }),
  title: css({
    margin: 0,
    fontSize: 18,
    lineHeight: "23px",
    fontWeight: 700,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  author: css({ color: theme.colors.onCardMuted, marginTop: 2 }),
  chapter: css({ color: colors.accentText, fontWeight: 600, marginTop: 2 }),
  // Outlined and without a handle, to set it apart from the sliders
  bookBar: css({
    height: 9,
    marginTop: 6,
    boxSizing: "border-box",
    border: "1.5px solid currentColor",
    borderRadius: 5,
    overflow: "hidden",
    color: colors.outline,
  }),
  bookBarFill: css({ height: "100%", background: "currentColor" }),
  bookTimes: css({
    display: "flex",
    justifyContent: "space-between",
    marginTop: 3,
    color: theme.colors.onCardMuted,
    fontSize: 12,
    lineHeight: "16px",
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  }),
  times: css({
    display: "flex",
    justifyContent: "space-between",
    marginTop: -8,
    color: theme.colors.onCardMuted,
    fontSize: 13,
    fontVariantNumeric: "tabular-nums",
  }),
  message: css({
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
    textAlign: "center",
    color: theme.colors.onCardMuted,
  }),
  loading: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  }),
  fixed: css({ flexShrink: 0 }),
  controls: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    flexShrink: 0,
  }),
  control: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 46,
    height: 46,
    padding: 0,
    borderRadius: "50%",
    background: colors.raised,
    ...getIconStyle(26),
  }),
  controlMain: css({ width: 61, height: 61, ...getIconStyle(38) }),
  volume: css({
    display: "flex",
    alignItems: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
  }),
  error: css({ color: "var(--error-color, #db4437)", fontSize: 14 }),
};

export type NowPlayingProps = {
  /** Cover beside the text, as opposed to above it */
  isWide: boolean;
  /** Left out when the library is visible next to the player */
  onBack?: () => void;
  /** Off when nobody opened it, so the dashboard doesn't scroll to it */
  shouldFocus: boolean;
} & PlayerPickerProps;

export const NowPlaying = ({
  isWide,
  onBack,
  shouldFocus,
  players,
  value: entityId,
  onChange,
}: NowPlayingProps) => {
  const player = getHass().states[entityId] as MediaPlayerEntity | undefined;
  const uri = getLoadedAudiobookUri(player);
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (shouldFocus) backRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it opens
  }, []);

  // On the document, because disabling a focused button drops its focus
  useEffect(() => {
    if (!onBack) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  const target = players.find(p => p.entity === entityId);

  return (
    <div css={styles.root}>
      <div css={styles.header}>
        {onBack && (
          <button
            ref={backRef}
            type="button"
            css={[shared.button, shared.pill, styles.back]}
            aria-label="Back to library"
            onClick={onBack}
          >
            <Icon size="small" icon="mdi:chevron-left" />
            Library
          </button>
        )}
        <PlayerPicker
          players={players}
          value={entityId}
          onChange={onChange}
          variant={onBack ? "menu" : "buttons"}
        />
      </div>
      {player && uri ? (
        <Playback
          key={`${entityId}|${uri}`}
          entityId={entityId}
          player={player}
          uri={uri}
          isWide={isWide}
          playerName={target ? getPlayerName(target) : ""}
          sleepTimer={target?.sleepTimer ?? null}
        />
      ) : (
        <div css={styles.message}>
          {!player || player.state === "unavailable"
            ? "This player is not available."
            : "No audiobook on this player."}
        </div>
      )}
    </div>
  );
};

type PlaybackProps = {
  entityId: string;
  player: MediaPlayerEntity;
  uri: string;
  isWide: boolean;
  playerName: string;
  sleepTimer: string | null;
};

type Seek = { position: number; at: number; updatedAt: string | undefined };

const Playback = ({
  entityId,
  player,
  uri,
  isWide,
  playerName,
  sleepTimer,
}: PlaybackProps) => {
  const isStory = isStoryUri(uri);
  const bookInfo = useAudiobookInfo(isStory ? null : uri);
  const seasonInfo = useAudiobookSeason(isStory ? uri : null);
  const { loading, error: infoError } = isStory ? seasonInfo : bookInfo;
  const { info } = bookInfo;
  const { season } = seasonInfo;
  const chapters = info?.chapters ?? [];
  const stories = season?.stories ?? [];
  const storyIndex = getStoryIndex(stories, uri);
  // Most books have chapters, so leave room for them until we know
  const hasSteps = loading || chapters.length > 0 || storyIndex >= 0;
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [drag, setDrag] = useState<{
    position: number;
    chapterIndex: number;
  } | null>(null);
  const [seek, setSeek] = useState<Seek | null>(null);
  const [, setTick] = useState(0);

  const isActive = getIsAudiobookActive(player, uri);
  const isPlaying = isActive && player.state !== "paused";
  const name = player.attributes.media_title ?? "";
  const title = isStory
    ? cleanStoryTitle(name)
    : cleanAudiobookTitle(name).title;
  const updatedAt = player.attributes.media_position_updated_at;

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => setTick(tick => tick + 1), 1000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  // Until the player reports back, count from where we asked it to go, so
  // that quick taps add up
  const getPosition = () => {
    const sinceSeek = seek ? Date.now() - seek.at : Infinity;
    return seek && seek.updatedAt === updatedAt && sinceSeek < SEEK_TIMEOUT
      ? seek.position + (isPlaying ? sinceSeek / 1000 : 0)
      : (computeTrackPosition(player)?.currentPosition ?? 0);
  };

  const duration = player.attributes.media_duration ?? 0;
  const position = Math.min(drag?.position ?? getPosition(), duration);
  // The slider keeps its chapter while dragging, even right at the end of it
  const chapterIndex =
    drag?.chapterIndex ?? getCurrentChapterIndex(chapters, position);
  const nextStart = getNextChapterStart(chapters, position);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setSeek(null);
      setError(getErrorMessage(e));
    }
  };

  const seekTo = (target: number | null) => {
    if (target === null) return;
    const seekPosition = Math.max(0, Math.min(target, duration - 1));
    setSeek({ position: seekPosition, at: Date.now(), updatedAt });
    run(() =>
      getHass().callService("media_player", "media_seek", {
        entity_id: entityId,
        seek_position: seekPosition,
      })
    );
  };

  const togglePlay = () =>
    run(async () => {
      setIsStarting(!isPlaying);
      try {
        await toggleAudiobook(entityId, uri);
      } finally {
        setIsStarting(false);
      }
    });

  const playStory = (index: number) =>
    run(async () => {
      setIsStarting(true);
      try {
        await playAudiobook({ entityId, uri: stories[index].uri, stories });
      } finally {
        setIsStarting(false);
      }
    });

  const canSeek = isActive && duration > 0;
  const author = season
    ? parseSeasonName(season.name).title
    : (info?.author ?? player.attributes.media_artist);
  const chapter = chapters[chapterIndex];
  // The slider covers the chapter, or the whole book or story without them
  const start = chapter?.start ?? 0;
  const length = (chapter?.end ?? duration) - start;
  const elapsed = Math.max(0, Math.min(position - start, length));
  // Not the whole book first, only to jump to the chapter once we know it
  const isLoadingBook = loading && !isStory;
  const partLabel =
    storyIndex >= 0
      ? `Story ${storyIndex + 1} of ${stories.length}`
      : chapter?.title;

  const goBack = () => {
    if (!isStory) seekTo(getPreviousChapterStart(chapters, position));
    else if (position > RESTART_THRESHOLD || storyIndex === 0) seekTo(0);
    else playStory(storyIndex - 1);
  };

  const renderControl = (
    label: string,
    icon: string,
    disabled: boolean,
    onClick: () => void
  ) => (
    <button
      type="button"
      css={[shared.button, styles.control]}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size="medium" icon={icon} />
    </button>
  );

  const volume = Math.round((player.attributes.volume_level ?? 0) * 100);
  const volumeSlider = (
    <div css={styles.volume}>
      <Icon size="small" icon="mdi:volume-medium" />
      <RangeSlider
        label="Volume"
        valueText={v => `${v}%`}
        value={volume}
        max={100}
        color="var(--primary-text-color)"
        onCommit={v => setVolume(entityId, v / 100)}
      />
    </div>
  );

  return (
    <div css={styles.root}>
      <div css={[styles.book, isWide && styles.bookBeside]}>
        <AudiobookCover
          css={[styles.cover, isWide && styles.coverBeside]}
          title={title}
          image={player.attributes.entity_picture ?? null}
        />
        <div css={[styles.text, isWide && styles.textBeside]}>
          {isWide && (
            <div css={[shared.eyebrow, shared.ellipsis]}>
              {isPlaying ? "Now playing" : "Paused"} on {playerName}
            </div>
          )}
          <h2 css={styles.title}>{title}</h2>
          {author && <div css={[styles.author, shared.ellipsis]}>{author}</div>}
          {(partLabel || loading) && (
            <div css={[styles.chapter, shared.ellipsis]}>
              {partLabel || "\u00a0"}
            </div>
          )}
          {(chapter || isLoadingBook) && (
            <>
              <div
                css={styles.bookBar}
                role="progressbar"
                aria-label="Whole book"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((100 * position) / (duration || 1))}
              >
                <div
                  css={styles.bookBarFill}
                  style={{ width: `${(100 * position) / (duration || 1)}%` }}
                />
              </div>
              <div css={styles.bookTimes}>
                <span>{formatTrackTime(position, duration >= 3600)}</span>
                {chapter && (
                  <span>
                    Chapter {chapterIndex + 1} of {chapters.length}
                  </span>
                )}
                <span>{formatTrackTime(duration - position)} left</span>
              </div>
            </>
          )}
        </div>
      </div>
      <div css={styles.fixed}>
        <RangeSlider
          label={chapter ? "Position in chapter" : "Position"}
          valueText={v => formatTrackTime(v)}
          value={isLoadingBook ? 0 : elapsed}
          max={length || 1}
          color={colors.accent}
          disabled={!canSeek || isLoadingBook}
          onDrag={value =>
            setDrag(
              value === null ? null : { position: start + value, chapterIndex }
            )
          }
          onCommit={value =>
            seekTo(
              start +
                (chapter
                  ? Math.min(value, Math.max(0, length - CHAPTER_END_MARGIN))
                  : value)
            )
          }
        />
        <div css={styles.times}>
          {isLoadingBook ? (
            "\u00a0"
          ) : (
            <>
              <span>{formatTrackTime(elapsed, length >= 3600)}</span>
              <span>{formatTrackTime(length - elapsed)} left</span>
            </>
          )}
        </div>
      </div>
      <div css={styles.controls}>
        {hasSteps &&
          renderControl(
            isStory ? "Previous story" : "Previous chapter",
            "mdi:skip-previous",
            !canSeek || loading || isStarting,
            goBack
          )}
        {renderControl("Back 30 seconds", "mdi:rewind-30", !canSeek, () =>
          seekTo(position - SKIP_SECONDS)
        )}
        <button
          type="button"
          css={[
            shared.button,
            styles.control,
            styles.controlMain,
            shared.selected,
          ]}
          aria-label={isPlaying ? "Pause" : "Play"}
          disabled={isStarting}
          onClick={togglePlay}
        >
          {isStarting ? (
            <Spinner />
          ) : (
            <Icon size="large" icon={isPlaying ? "mdi:pause" : "mdi:play"} />
          )}
        </button>
        {renderControl(
          "Forward 30 seconds",
          "mdi:fast-forward-30",
          !canSeek,
          () => seekTo(position + SKIP_SECONDS)
        )}
        {hasSteps &&
          renderControl(
            isStory ? "Next story" : "Next chapter",
            "mdi:skip-next",
            isStory
              ? isStarting || storyIndex < 0 || storyIndex >= stories.length - 1
              : !canSeek || nextStart === null,
            () => (isStory ? playStory(storyIndex + 1) : seekTo(nextStart))
          )}
      </div>
      {sleepTimer ? (
        <SleepTimer timerId={sleepTimer} run={run}>
          {volumeSlider}
        </SleepTimer>
      ) : (
        <div css={styles.fixed}>{volumeSlider}</div>
      )}
      {(error || infoError) && (
        <div role="status" css={[styles.fixed, styles.error]}>
          {error
            ? `That did not work: ${error}`
            : `Could not load ${isStory ? "stories" : "chapters"}: ${infoError}`}
        </div>
      )}
      {chapters.length > 0 ? (
        <ChapterList
          chapters={chapters}
          currentIndex={chapterIndex}
          disabled={!canSeek}
          isBoxed={!isWide}
          onSelect={seekTo}
        />
      ) : stories.length > 0 ? (
        <StoryList
          stories={stories}
          currentIndex={storyIndex}
          disabled={isStarting}
          isBoxed={!isWide}
          onSelect={playStory}
        />
      ) : (
        // Beside the library this also keeps the card's height the same
        (loading || isWide) && (
          <div css={[itemListSpace, styles.loading]}>
            {loading && <Spinner />}
          </div>
        )
      )}
    </div>
  );
};
