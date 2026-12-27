import { css } from "@emotion/react";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  Icon,
  IconButton,
  ProgressBar,
  Spinner,
  VolumeSlider,
} from "@components";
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
  playAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import { ChapterList } from "./ChapterList";
import { PlayerPicker, PlayerPickerProps } from "./PlayerPicker";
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
    gap: 8,
    flexShrink: 0,
  }),
  back: css({ minWidth: 44, minHeight: 44, flexShrink: 0 }),
  body: css({
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  }),
  bodyWide: css({ flexDirection: "row", gap: 24 }),
  book: css({
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: 12,
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  }),
  bookCompact: css({ flexDirection: "row", flex: "none" }),
  cover: css({
    width: "100%",
    aspectRatio: "1",
    flex: "0 1 auto",
    minHeight: 160,
    maxHeight: 360,
  }),
  coverCompact: css({ width: 64, height: 64, minHeight: 0, flex: "none" }),
  text: css({ flexShrink: 0, minWidth: 0 }),
  textCompact: css({ flex: 1, alignSelf: "center" }),
  title: css({
    margin: 0,
    fontSize: 18,
    lineHeight: "24px",
    fontWeight: 600,
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  muted: css({
    color: theme.colors.onCardMuted,
    fontSize: 14,
    fontVariantNumeric: "tabular-nums",
  }),
  times: css({ display: "flex", justifyContent: "space-between" }),
  message: css({
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
    textAlign: "center",
  }),
  fixed: css({ flexShrink: 0 }),
  controls: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flexShrink: 0,
  }),
  control: css({ width: 56, height: 56 }),
  volume: css({
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexShrink: 0,
    "& [role=slider]": { height: "52px !important" },
  }),
  error: css({ color: "var(--error-color, #db4437)", fontSize: 14 }),
};

export type NowPlayingProps = {
  isWide: boolean;
  onBack: () => void;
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onBack]);

  return (
    <div css={styles.root}>
      <div css={styles.header}>
        <IconButton
          ref={backRef}
          css={styles.back}
          icon="mdi:arrow-left"
          size="small"
          aria-label="Back to library"
          onClick={onBack}
        />
        <PlayerPicker players={players} value={entityId} onChange={onChange} />
      </div>
      {player && uri ? (
        <Playback
          key={`${entityId}|${uri}`}
          entityId={entityId}
          player={player}
          uri={uri}
          isWide={isWide}
          sleepTimer={
            players.find(p => p.entity === entityId)?.sleepTimer ?? null
          }
        />
      ) : (
        <div css={[styles.message, styles.muted]}>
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
  sleepTimer: string | null;
};

type Seek = { position: number; at: number; updatedAt: string | undefined };

const Playback = ({
  entityId,
  player,
  uri,
  isWide,
  sleepTimer,
}: PlaybackProps) => {
  const { info, loading, error: infoError } = useAudiobookInfo(uri);
  const chapters = info?.chapters ?? [];
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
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
  const position = Math.min(getPosition(), duration);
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
      if (isPlaying) {
        await getHass().callService("media_player", "media_pause", {
          entity_id: entityId,
        });
        return;
      }
      setIsStarting(true);
      try {
        await playAudiobook({ entityId, uri });
      } finally {
        setIsStarting(false);
      }
    });

  const hasPanel = chapters.length > 0 || loading;
  const isCompact = hasPanel && !isWide;
  const canSeek = isActive && duration > 0;

  return (
    <div css={styles.root}>
      <div css={[styles.body, isWide && styles.bodyWide]}>
        <div css={[styles.book, isCompact && styles.bookCompact]}>
          <AudiobookCover
            css={[styles.cover, isCompact && styles.coverCompact]}
            title={isCompact ? "" : title}
            image={player.attributes.entity_picture ?? null}
          />
          <div css={[styles.text, isCompact && styles.textCompact]}>
            <h2 css={styles.title}>{title}</h2>
            <div css={styles.muted}>
              {chapters[chapterIndex]?.title ?? player.attributes.media_artist}
            </div>
          </div>
        </div>
        {chapters.length > 0 ? (
          <ChapterList
            chapters={chapters}
            currentIndex={chapterIndex}
            disabled={!canSeek}
            onSelect={seekTo}
          />
        ) : (
          loading && (
            <div css={[styles.message, styles.muted]}>
              <Spinner />
            </div>
          )
        )}
      </div>
      <div css={styles.fixed}>
        <ProgressBar value={position} min={0} max={duration || 1} />
        <div css={[styles.times, styles.muted]}>
          <span>{formatTrackTime(position, duration >= 3600)}</span>
          <span>{formatTrackTime(duration)}</span>
        </div>
      </div>
      <div css={styles.controls}>
        {chapters.length > 0 && (
          <IconButton
            css={styles.control}
            aria-label="Previous chapter"
            icon="mdi:skip-previous"
            disabled={!canSeek}
            onClick={() => seekTo(getPreviousChapterStart(chapters, position))}
          />
        )}
        <IconButton
          css={styles.control}
          aria-label="Back 30 seconds"
          icon="mdi:rewind-30"
          disabled={!canSeek}
          onClick={() => seekTo(position - SKIP_SECONDS)}
        />
        <IconButton
          css={styles.control}
          aria-label={isPlaying ? "Pause" : "Play"}
          icon={isPlaying ? "mdi:pause-circle" : "mdi:play-circle"}
          size="large"
          loading={isStarting}
          disabled={isStarting}
          onClick={togglePlay}
        />
        <IconButton
          css={styles.control}
          aria-label="Forward 30 seconds"
          icon="mdi:fast-forward-30"
          disabled={!canSeek}
          onClick={() => seekTo(position + SKIP_SECONDS)}
        />
        {chapters.length > 0 && (
          <IconButton
            css={styles.control}
            aria-label="Next chapter"
            icon="mdi:skip-next"
            disabled={!canSeek || nextStart === null}
            onClick={() => seekTo(nextStart)}
          />
        )}
      </div>
      <div css={styles.volume} role="group" aria-label="Volume">
        <Icon size="small" icon="mdi:volume-high" />
        <VolumeSlider
          entityId={entityId}
          syncGroupChildren={false}
          step={5}
          showStepButtons
        />
      </div>
      {sleepTimer && <SleepTimer timerId={sleepTimer} run={run} />}
      {(error || infoError) && (
        <div role="status" css={[styles.fixed, styles.error]}>
          {error
            ? `That did not work: ${error}`
            : `Could not load chapters: ${infoError}`}
        </div>
      )}
    </div>
  );
};
