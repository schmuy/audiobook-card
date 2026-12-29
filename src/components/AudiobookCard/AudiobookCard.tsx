import { css } from "@emotion/react";
import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { useMeasure } from "@uidotdev/usehooks";
import { CardContext } from "@components/CardContext";
import { theme } from "@constants";
import { AudiobookCardConfig, MediaPlayerEntity } from "@types";
import {
  getHass,
  getIsAudiobookPlaying,
  getLoadedAudiobookUri,
  isDarkMode,
} from "@utils";
import { AudiobookDetail } from "./AudiobookDetail";
import { AudiobookLibrary } from "./AudiobookLibrary";
import { MiniPlayer } from "./MiniPlayer";
import { NowPlaying } from "./NowPlaying";
import { colors, palettes, shared } from "./palette";
import { getPlayerName, PlayerPicker } from "./PlayerPicker";
import { AudiobookSelection } from "./types";
import { SeasonDetail } from "./SeasonDetail";
import { useTargetPlayer } from "./useTargetPlayer";

const WIDE_CARD_WIDTH = 600;
/** From here the library and the player fit next to each other */
const SPLIT_CARD_WIDTH = 900;

const styles = {
  card: css({ height: "100%", overflow: "hidden" }),
  root: css({
    display: "flex",
    flexDirection: "column",
    padding: 14,
    height: "100%",
    boxSizing: "border-box",
    fontSize: 15,
  }),
  rootWide: css({ "--ab-touch": "52px" }),
  rootSplit: css({ flexDirection: "row", gap: 20 }),
  library: css({
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  }),
  hidden: css({ display: "none" }),
  side: css({
    flex: "0 0 42%",
    // Or a long title would widen it, and squeeze the library
    minWidth: 0,
    maxWidth: 560,
    boxSizing: "border-box",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    padding: 16,
    borderRadius: 20,
    background: colors.surface,
  }),
  header: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    flexShrink: 0,
  }),
  heading: css({
    // A long title gives way to the player picker
    flex: "1 1 0",
    minWidth: 80,
    margin: 0,
    fontSize: 24,
    lineHeight: "30px",
    fontWeight: 700,
  }),
  muted: css({ color: theme.colors.onCardMuted, fontSize: 13 }),
};

/**
 * One card for every size: the library with the player next to it when there
 * is room, otherwise one of them at a time.
 */
export const AudiobookCard = () => {
  const { config } = useContext(CardContext) as { config: AudiobookCardConfig };
  const [sizeRef, { width }] = useMeasure<HTMLDivElement>();
  const [selection, setSelection] = useState<AudiobookSelection | null>(null);
  const [isNowPlaying, setIsNowPlaying] = useState(false);
  const [isAutoOpened, setIsAutoOpened] = useState(false);
  const hasPickedView = useRef(false);
  const reloadRef = useRef<(() => void) | null>(null);
  const isWide = (width ?? 0) >= WIDE_CARD_WIDTH;
  const isSplit = (width ?? 0) >= SPLIT_CARD_WIDTH;

  const players = useMemo(
    () =>
      (config.players?.length ? config.players : [config.entity_id]).map(p =>
        typeof p === "string"
          ? { entity: p, name: null, sleepTimer: null }
          : {
              entity: p.entity,
              name: p.name ?? null,
              sleepTimer: p.sleep_timer ?? null,
            }
      ),
    [config.players, config.entity_id]
  );
  const playerIds = useMemo(() => players.map(p => p.entity), [players]);
  const [targetPlayer, setTargetPlayer] = useTargetPlayer(
    playerIds,
    config.entity_id
  );

  const states = getHass().states as Record<
    string,
    MediaPlayerEntity | undefined
  >;
  const player = states[targetPlayer];
  const loadedUri = getLoadedAudiobookUri(player);
  const target = players.find(p => p.entity === targetPlayer);
  const progressKey = playerIds
    .map(
      id => `${states[id]?.state}|${states[id]?.attributes.media_content_id}`
    )
    .join();

  // Without room for both, start on the player when a book is playing. Only
  // once: after that the choice of view is the user's.
  useLayoutEffect(() => {
    if (!width || hasPickedView.current) return;
    hasPickedView.current = true;
    if (isSplit) return;
    const playing = [targetPlayer, ...playerIds].find(id =>
      getIsAudiobookPlaying(states[id])
    );
    if (!playing) return;
    setTargetPlayer(playing, false);
    setIsAutoOpened(true);
    setIsNowPlaying(true);
  }, [width, isSplit, targetPlayer, playerIds, states, setTargetPlayer]);

  const closeSelection = useCallback(() => setSelection(null), []);
  const closeNowPlaying = useCallback(() => {
    setIsNowPlaying(false);
    setIsAutoOpened(false);
  }, []);
  const pickerProps = { players, onChange: setTargetPlayer };

  const detailProps = {
    isBesideLibrary: isSplit,
    onBack: closeSelection,
    onPlaying: () => {
      setSelection(null);
      setIsNowPlaying(true);
    },
    targetPlayer,
    ...pickerProps,
  };
  const detail =
    selection &&
    (selection.isSeason ? (
      <SeasonDetail
        key={selection.book.uri}
        selection={selection}
        {...detailProps}
      />
    ) : (
      <AudiobookDetail
        key={selection.book.uri}
        selection={selection}
        isWide={isWide && !isSplit}
        onFavoriteChange={() => reloadRef.current?.()}
        {...detailProps}
      />
    ));
  const isPlayerOpen = isSplit || isNowPlaying;
  const nowPlaying = !detail && isPlayerOpen && (
    <NowPlaying
      isWide={isWide}
      onBack={isSplit ? undefined : closeNowPlaying}
      shouldFocus={!isAutoOpened}
      value={targetPlayer}
      {...pickerProps}
    />
  );
  const front = detail || nowPlaying;

  return (
    <ha-card css={[isDarkMode() ? palettes.dark : palettes.light, styles.card]}>
      <div
        css={[
          styles.root,
          isWide && styles.rootWide,
          isSplit && styles.rootSplit,
        ]}
        ref={sizeRef}
      >
        {/* Stays in place behind the other views, to keep its place and search */}
        <div css={[styles.library, !isSplit && !!front && styles.hidden]}>
          <AudiobookLibrary
            seriesRules={config.series}
            progressKey={progressKey}
            onSelect={setSelection}
            reloadRef={reloadRef}
            header={
              !isSplit && (
                <div css={styles.header}>
                  <h2 css={[shared.ellipsis, styles.heading]}>
                    {config.title || "Audiobooks"}
                  </h2>
                  <PlayerPicker value={targetPlayer} {...pickerProps} />
                </div>
              )
            }
          >
            {!isSplit && (!player || player.state === "unavailable") && (
              <div css={styles.muted}>The chosen player is not available.</div>
            )}
            {!isSplit && player && loadedUri && (
              <MiniPlayer
                key={`${targetPlayer}|${loadedUri}`}
                entityId={targetPlayer}
                player={player}
                playerName={target ? getPlayerName(target) : ""}
                uri={loadedUri}
                onOpen={() => setIsNowPlaying(true)}
              />
            )}
          </AudiobookLibrary>
        </div>
        {isSplit ? <div css={styles.side}>{front}</div> : front}
      </div>
    </ha-card>
  );
};
