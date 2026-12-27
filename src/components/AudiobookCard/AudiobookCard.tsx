import { css } from "@emotion/react";
import { useContext, useMemo, useState } from "preact/hooks";
import { useDebounce, useMeasure } from "@uidotdev/usehooks";
import { Chip, Icon, IconButton, Input, Spinner } from "@components";
import { CardContext } from "@components/CardContext";
import { theme } from "@constants";
import { AudiobookCardConfig, MediaPlayerEntity } from "@types";
import {
  cleanAudiobookTitle,
  getHasMassCommands,
  getHass,
  getLoadedAudiobookUri,
  groupAudiobookSeries,
} from "@utils";
import { AudiobookTile, AudiobookTileProps } from "./AudiobookTile";
import { AudiobookDetail } from "./AudiobookDetail";
import { NowPlaying } from "./NowPlaying";
import { PlayerPicker } from "./PlayerPicker";
import {
  AudiobookItem,
  AudiobookSelection,
  AudiobookShelf,
  AudiobookView,
} from "./types";
import { useAudiobookLibrary } from "./useAudiobookLibrary";
import { useTargetPlayer } from "./useTargetPlayer";

const shelves: { id: AudiobookShelf; label: string; icon: string }[] = [
  { id: "all", label: "All", icon: "mdi:book-multiple" },
  { id: "recent", label: "Recent", icon: "mdi:history" },
  { id: "favorites", label: "Favourites", icon: "mdi:heart" },
  { id: "most_played", label: "Most played", icon: "mdi:trophy" },
];

const views: { id: AudiobookView; label: string }[] = [
  { id: "books", label: "Books" },
  { id: "series", label: "Series" },
];

const WIDE_CARD_WIDTH = 600;

const styles = {
  card: css({ height: "100%", overflow: "hidden" }),
  root: css({
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: 12,
    height: "100%",
    boxSizing: "border-box",
    color: theme.colors.onCard,
  }),
  search: css({
    flexShrink: 0,
    "& input": { boxSizing: "border-box", minHeight: 44 },
  }),
  tabs: css({ display: "flex", gap: 8, flexShrink: 0 }),
  tab: css({
    flex: 1,
    minHeight: 44,
    background: "none",
    border: "none",
    borderBottom: `2px solid ${theme.colors.onCardDivider}`,
    color: theme.colors.onCardMuted,
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
  }),
  tabSelected: css({
    color: theme.colors.onCard,
    borderBottomColor: "currentColor",
  }),
  chips: css({ display: "flex", overflowX: "auto", flexShrink: 0 }),
  chip: css({ height: 44, borderRadius: 22, flexShrink: 0 }),
  seriesHeader: css({
    display: "flex",
    alignItems: "center",
    gap: 8,
    minHeight: 44,
    flexShrink: 0,
    fontWeight: 600,
  }),
  touchTarget: css({ minWidth: 44, minHeight: 44, flexShrink: 0 }),
  grid: css({
    flex: 1,
    minHeight: 0,
    display: "grid",
    gap: 12,
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gridTemplateRows: "repeat(2, minmax(0, 1fr))",
    gridAutoRows: "minmax(0, 1fr)",
  }),
  gridWide: css({ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }),
  message: css({
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
    textAlign: "center",
  }),
  footer: css({
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  }),
  retry: css({
    minHeight: 52,
    padding: "0 24px",
    borderRadius: 26,
    border: `1px solid ${theme.colors.onCardDivider}`,
    background: "none",
    color: theme.colors.onCard,
    font: "inherit",
    fontWeight: 600,
    cursor: "pointer",
  }),
  nowPlaying: css({
    display: "flex",
    alignItems: "center",
    gap: 8,
    minHeight: 52,
    padding: "0 12px",
    flexShrink: 0,
    background: theme.colors.onCardDivider,
    border: "none",
    borderRadius: 8,
    color: theme.colors.onCard,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
    touchAction: "manipulation",
  }),
  nowPlayingTitle: css({
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  }),
  muted: css({ color: theme.colors.onCardMuted, fontSize: 13 }),
};

type Tile = AudiobookTileProps & { key: string };

/** "Unabridged" is the norm here, so only unusual editions are worth a label */
const getEditionLabel = (edition?: string) =>
  edition
    ?.split(", ")
    .filter(e => !/^unabridged$/i.test(e))
    .join(", ");

export const AudiobookCard = () => {
  const { config } = useContext(CardContext) as { config: AudiobookCardConfig };
  const [sizeRef, { width }] = useMeasure<HTMLDivElement>();
  const [view, setView] = useState<AudiobookView>("books");
  const [shelf, setShelf] = useState<AudiobookShelf>("all");
  const [openSeries, setOpenSeries] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [selection, setSelection] = useState<AudiobookSelection | null>(null);
  const [isNowPlaying, setIsNowPlaying] = useState(false);
  const search = useDebounce(query, 400);
  const isWide = (width ?? 0) >= WIDE_CARD_WIDTH;
  const pageSize = config.page_size ?? (isWide ? 8 : 6);
  const isSeriesView = view === "series";

  // Series are worked out from the whole library, then filtered here
  const { items, loading, error, reload } = useAudiobookLibrary(
    isSeriesView ? "all" : shelf,
    isSeriesView ? "" : search
  );

  const allSeries = useMemo(
    () => (isSeriesView ? groupAudiobookSeries(items, config.series) : []),
    [isSeriesView, items, config.series]
  );
  const currentSeries = allSeries.find(s => s.name === openSeries);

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
  const player = getHass().states[targetPlayer] as
    | MediaPlayerEntity
    | undefined;

  const toBookTile = (
    item: AudiobookItem,
    badge?: string,
    series?: string
  ): Tile => {
    const { title, edition } = cleanAudiobookTitle(item.name);
    return {
      key: item.uri,
      title,
      subtitle: getEditionLabel(edition),
      image: item.image,
      favorite: !!item.favorite,
      badge,
      onClick: () => setSelection({ book: item, series }),
    };
  };

  const getTiles = (): Tile[] => {
    if (!isSeriesView) {
      return items.map((item, index) =>
        toBookTile(item, shelf === "most_played" ? `#${index + 1}` : undefined)
      );
    }
    if (currentSeries) {
      return currentSeries.entries.map(({ book, number }) =>
        toBookTile(
          book,
          number !== undefined ? String(number) : undefined,
          number !== undefined
            ? `${currentSeries.name}, book ${number}`
            : currentSeries.name
        )
      );
    }
    const needle = search.trim().toLowerCase();
    return allSeries
      .filter(
        s =>
          !needle ||
          s.name.toLowerCase().includes(needle) ||
          s.entries.some(e => e.book.name.toLowerCase().includes(needle))
      )
      .map(s => ({
        key: s.name,
        title: s.name,
        subtitle: `${s.entries.length} books`,
        image: s.entries.find(e => e.book.image)?.book.image ?? null,
        onClick: () => {
          setOpenSeries(s.name);
          setPage(0);
        },
      }));
  };

  const tiles = getTiles();
  const pageCount = Math.max(1, Math.ceil(tiles.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = tiles.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const getEmptyMessage = () => {
    if (search.trim()) return `Nothing matches "${search.trim()}".`;
    if (isSeriesView) return "No series found.";
    switch (shelf) {
      case "recent":
      case "most_played":
        return "Nothing has been played yet.";
      case "favorites":
        return getHasMassCommands()
          ? "No favourites yet. Open a book and tap the heart."
          : "No favourites yet. Add them in Music Assistant.";
      default:
        return "There are no audiobooks in Music Assistant yet.";
    }
  };

  const renderContent = () => {
    if (error) {
      return (
        <div css={[styles.message, styles.muted]}>
          <div>Could not load audiobooks: {error}</div>
          <button type="button" css={styles.retry} onClick={reload}>
            Try again
          </button>
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <div css={[styles.message, styles.muted]}>
          {loading ? <Spinner /> : getEmptyMessage()}
        </div>
      );
    }
    return (
      <div css={[styles.grid, isWide && styles.gridWide]}>
        {visible.map(({ key, ...tile }) => (
          <AudiobookTile key={key} {...tile} />
        ))}
      </div>
    );
  };

  if (isNowPlaying) {
    return (
      <ha-card css={styles.card}>
        <div css={styles.root} ref={sizeRef}>
          <NowPlaying
            isWide={isWide}
            onBack={() => setIsNowPlaying(false)}
            players={players}
            value={targetPlayer}
            onChange={setTargetPlayer}
          />
        </div>
      </ha-card>
    );
  }

  if (selection) {
    return (
      <ha-card css={styles.card}>
        <div css={styles.root} ref={sizeRef}>
          <AudiobookDetail
            key={selection.book.uri}
            selection={selection}
            isWide={isWide}
            onBack={() => setSelection(null)}
            onFavoriteChange={reload}
            onPlaying={() => {
              setSelection(null);
              setIsNowPlaying(true);
            }}
            players={players}
            targetPlayer={targetPlayer}
            onChange={setTargetPlayer}
          />
        </div>
      </ha-card>
    );
  }

  return (
    <ha-card css={styles.card}>
      <div css={styles.root} ref={sizeRef}>
        <Input
          css={styles.search}
          placeholder={isSeriesView ? "Search series" : "Search audiobooks"}
          value={query}
          onChange={value => {
            setQuery(value);
            setOpenSeries(null);
            setPage(0);
          }}
          loading={loading}
        />
        <div css={styles.tabs}>
          {views.map(v => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              css={[styles.tab, view === v.id && styles.tabSelected]}
              onClick={() => {
                setView(v.id);
                setOpenSeries(null);
                setPage(0);
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
        {!isSeriesView && (
          <div css={styles.chips}>
            {shelves.map(s => (
              <Chip
                key={s.id}
                css={styles.chip}
                icon={s.icon}
                invertedColors={shelf !== s.id}
                onClick={() => {
                  setShelf(s.id);
                  setPage(0);
                }}
              >
                {s.label}
              </Chip>
            ))}
          </div>
        )}
        {currentSeries && (
          <div css={styles.seriesHeader}>
            <IconButton
              css={styles.touchTarget}
              icon="mdi:arrow-left"
              size="small"
              aria-label="Back to all series"
              onClick={() => {
                setOpenSeries(null);
                setPage(0);
              }}
            />
            {currentSeries.name}
          </div>
        )}
        {renderContent()}
        <div css={styles.footer}>
          <IconButton
            css={styles.touchTarget}
            aria-label="Previous page"
            icon="mdi:chevron-left"
            size="small"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          />
          <span css={styles.muted}>
            {safePage + 1} / {pageCount}
          </span>
          <IconButton
            css={styles.touchTarget}
            aria-label="Next page"
            icon="mdi:chevron-right"
            size="small"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          />
          <PlayerPicker
            players={players}
            value={targetPlayer}
            onChange={setTargetPlayer}
          />
        </div>
        {(!player || player.state === "unavailable") && (
          <div css={styles.muted}>The chosen player is not available.</div>
        )}
        {player && getLoadedAudiobookUri(player) && (
          <button
            type="button"
            css={styles.nowPlaying}
            onClick={() => setIsNowPlaying(true)}
          >
            <Icon
              size="small"
              icon={
                player.state === "playing" ? "mdi:volume-high" : "mdi:pause"
              }
            />
            <span css={styles.nowPlayingTitle}>
              {player.state === "playing" ? "Now playing" : "Paused"}:{" "}
              {cleanAudiobookTitle(player.attributes.media_title ?? "").title}
            </span>
            <Icon size="small" icon="mdi:chevron-right" />
          </button>
        )}
      </div>
    </ha-card>
  );
};
