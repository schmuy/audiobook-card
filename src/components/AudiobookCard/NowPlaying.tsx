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
  getHass,
  getIsAudiobookActive,
  getLoadedAudiobookUri,
  getNextChapterStart,
  getPreviousChapterStart,
  setVolume,
  toggleAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { ChapterList } from "./ChapterList";
import { colors, shared } from "./palette";
import { getPlayerName, PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
import { RangeSlider } from "./RangeSlider";
import { SleepTimer } from "./SleepTimer";
import { useAudiobookInfo } from "./useAudiobookInfo";

const SKIP_SECONDS = 30;
// How long to trust a seek before the player reports its new position
const SEEK_TIMEOUT = 5000;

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
    height: 204,
    aspectRatio: "1",
    flex: "0 1 204px",
    minHeight: 56,
  }),
  text: css({ flexShrink: 0, minWidth: 0, maxWidth: "100%" }),
  bookBeside: css({
    flexDirection: "row",
    flexShrink: 0,
    gap: 16,
    textAlign: "left",
  }),
  coverBeside: css({ height: 128, width: 128, flex: "none" }),
  textBeside: css({ flex: 1 }),
  title: css({
    margin: 0,
    fontSize: 22,
    lineHeight: "27px",
    fontWeight: 700,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  author: css({ color: theme.colors.onCardMuted, marginTop: 2 }),
  chapter: css({ color: colors.accentText, fontWeight: 600, marginTop: 2 }),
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
    width: 58,
    height: 58,
    padding: 0,
    borderRadius: "50%",
    background: colors.raised,
  }),
  controlMain: css({ width: 76, height: 76 }),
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
} & PlayerPickerProps;

export const NowPlaying = ({
  isWide,
  onBack,
  players,
  value: entityId,
  onChange,
}: NowPlayingProps) => {
  const player = getHass().states[entityId] as MediaPlayerEntity | undefined;
  const uri = getLoadedAudiobookUri(player);
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => backRef.current?.focus(), []);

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
  const { info, loading, error: infoError } = useAudiobookInfo(uri);
  const chapters = info?.chapters ?? [];
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [dragPosition, setDragPosition] = useState<number | null>(null);
  const [seek, setSeek] = useState<Seek | null>(null);
  const [, setTick] = useState(0);

  const isActive = getIsAudiobookActive(player, uri);
  const isPlaying = isActive && player.state !== "paused";
  const { title } = cleanAudiobookTitle(player.attributes.media_title ?? "");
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
  const position = Math.min(dragPosition ?? getPosition(), duration);
  const chapterIndex = getCurrentChapterIndex(chapters, position);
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

  const canSeek = isActive && duration > 0;
  const author = info?.author ?? player.attributes.media_artist;
  const chapter = chapters[chapterIndex];
  // "Chapter 11 of 16 · Chapter 10" would only confuse
  const chapterLabel =
    chapter &&
    (/^chapter\s+\w+$/i.test(chapter.title)
      ? chapter.title
      : `Chapter ${chapterIndex + 1} of ${chapters.length} · ${chapter.title}`);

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
          {chapterLabel && (
            <div css={[styles.chapter, shared.ellipsis]}>{chapterLabel}</div>
          )}
        </div>
      </div>
      <div css={styles.fixed}>
        <RangeSlider
          label="Position"
          valueText={v => formatTrackTime(v)}
          value={position}
          max={duration || 1}
          color={colors.accent}
          disabled={!canSeek}
          onDrag={setDragPosition}
          onCommit={seekTo}
        />
        <div css={styles.times}>
          <span>{formatTrackTime(position, duration >= 3600)}</span>
          <span>{formatTrackTime(duration - position)} left</span>
        </div>
      </div>
      <div css={styles.controls}>
        {chapters.length > 0 &&
          renderControl("Previous chapter", "mdi:skip-previous", !canSeek, () =>
            seekTo(getPreviousChapterStart(chapters, position))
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
        {chapters.length > 0 &&
          renderControl(
            "Next chapter",
            "mdi:skip-next",
            !canSeek || nextStart === null,
            () => seekTo(nextStart)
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
            : `Could not load chapters: ${infoError}`}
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
      ) : (
        loading && (
          <div css={styles.message}>
            <Spinner />
          </div>
        )
      )}
    </div>
  );
};
