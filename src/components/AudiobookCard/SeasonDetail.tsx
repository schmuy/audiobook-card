import { useEffect, useRef, useState } from "preact/hooks";
import { Icon, Spinner } from "@components";
import { MediaPlayerEntity } from "@types";
import {
  formatTrackTime,
  getContinueIndex,
  getErrorMessage,
  getHass,
  getIsAudiobookActive,
  getLoadedAudiobookUri,
  getStoryIndex,
  parseSeasonName,
  playAudiobook,
  toggleAudiobook,
} from "@utils";
import { AudiobookCover } from "./AudiobookCover";
import {
  AudiobookDetailProps,
  detailStyles as styles,
} from "./AudiobookDetail";
import { itemListSpace } from "./ItemList";
import { shared } from "./palette";
import { PlayerPicker } from "./PlayerPicker";
import { StoryList } from "./StoryList";
import { useAudiobookSeason } from "./useAudiobookSeason";

export type SeasonDetailProps = Omit<
  AudiobookDetailProps,
  "isWide" | "onFavoriteChange"
>;

/** A season, with its stories where a book has its chapters */
export const SeasonDetail = ({
  selection: { book: item },
  isBesideLibrary,
  onBack,
  onPlaying,
  players,
  targetPlayer,
  onChange,
}: SeasonDetailProps) => {
  const { season, loading, error: loadError } = useAudiobookSeason(item.uri);
  const stories = season?.stories ?? [];
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);

  const player = getHass().states[targetPlayer] as
    | MediaPlayerEntity
    | undefined;
  const isUnavailable = !player || player.state === "unavailable";
  const loadedUri = getLoadedAudiobookUri(player);
  const currentIndex =
    loadedUri && getIsAudiobookActive(player, loadedUri)
      ? getStoryIndex(stories, loadedUri)
      : -1;
  const isActive = currentIndex >= 0;
  const isPlaying = isActive && player?.state !== "paused";

  const { number, title } = parseSeasonName(item.name);
  const duration = stories.reduce((sum, s) => sum + (s.duration ?? 0), 0);
  const finished = stories.filter(s => s.isFinished).length;
  const hasProgress = stories.some(s => s.isFinished || s.position > 0);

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

  const play = async (index: number, canPause = false) => {
    const { uri } = stories[index];
    setIsStarting(true);
    setError(null);
    try {
      if (canPause && isPlaying) {
        await toggleAudiobook(targetPlayer, uri);
      } else {
        await playAudiobook({ entityId: targetPlayer, uri, stories });
        if (isMounted.current) onPlaying();
      }
    } catch (e) {
      setError(`Could not play: ${getErrorMessage(e)}`);
    } finally {
      setIsStarting(false);
    }
  };

  const playLabel = isPlaying
    ? "Pause"
    : isActive
      ? "Resume"
      : hasProgress
        ? "Continue"
        : "Play";
  const isDisabled = isUnavailable || isStarting;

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
      </div>
      <div css={styles.book}>
        <AudiobookCover
          css={styles.bookCover}
          title={title}
          image={item.image}
        />
        <div css={styles.bookText}>
          {number && <div css={shared.eyebrow}>{number}</div>}
          <h2 css={[styles.title, styles.bookTitle]}>{title}</h2>
          {stories.length > 0 && (
            <div css={styles.muted}>
              {[
                stories.length === 1 ? "1 story" : `${stories.length} stories`,
                duration ? formatTrackTime(duration, true) : null,
                finished ? `${finished} finished` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
          )}
        </div>
      </div>
      <div css={styles.info}>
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
          disabled={isDisabled || stories.length === 0}
          onClick={() =>
            play(isActive ? currentIndex : getContinueIndex(stories), true)
          }
        >
          {isStarting ? (
            <Spinner size="small" />
          ) : (
            <Icon size="small" icon={isPlaying ? "mdi:pause" : "mdi:play"} />
          )}
          {playLabel}
        </button>
        <div role="status" css={styles.error}>
          {isUnavailable ? "This player is not available." : error}
        </div>
      </div>
      {stories.length > 0 ? (
        <StoryList
          stories={stories}
          currentIndex={currentIndex}
          disabled={isDisabled}
          isBoxed={!isBesideLibrary}
          onSelect={index => play(index)}
        />
      ) : (
        <div css={[itemListSpace, styles.chapterSpace, styles.muted]}>
          {loading ? (
            <Spinner />
          ) : loadError ? (
            `Could not load stories: ${loadError}`
          ) : (
            "There are no stories in this season."
          )}
        </div>
      )}
    </div>
  );
};
