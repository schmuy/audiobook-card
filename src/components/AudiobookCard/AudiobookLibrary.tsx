import { css } from "@emotion/react";
import { ComponentChildren } from "preact";
import { useMemo, useRef, useState } from "preact/hooks";
import { useDebounce, useMeasure } from "@uidotdev/usehooks";
import { Icon, Input, Spinner } from "@components";
import { theme } from "@constants";
import { AudiobookCardConfig } from "@types";
import {
  AUDIOBOOK_GRID_GAP,
  cleanAudiobookTitle,
  getAudiobookGrid,
  getHasMassCommands,
  groupAudiobookAuthors,
  groupAudiobookSeries,
} from "@utils";
import { AudiobookTile, AudiobookTileProps } from "./AudiobookTile";
import { ContinueEntry, ContinueListening } from "./ContinueListening";
import { colors, shared, TOUCH } from "./palette";
import {
  AudiobookItem,
  AudiobookSelection,
  AudiobookShelf,
  AudiobookView,
} from "./types";
import { useAudiobookLibrary } from "./useAudiobookLibrary";
import { useAudiobookSummaries } from "./useAudiobookSummaries";

type Shelf = { id: AudiobookShelf; label: string; icon: string };

const shelves: Shelf[] = [
  { id: "all", label: "All", icon: "mdi:book-multiple" },
  { id: "continue", label: "Continue", icon: "mdi:book-open-variant" },
  { id: "recent", label: "Recent", icon: "mdi:clock-outline" },
  { id: "favorites", label: "Favourites", icon: "mdi:heart-outline" },
  { id: "most_played", label: "Most played", icon: "mdi:chart-bar" },
];

const views: { id: AudiobookView; label: string }[] = [
  { id: "books", label: "Books" },
  { id: "series", label: "Series" },
  { id: "authors", label: "Authors" },
];

/** Search and tabs side by side, and room for the continue strip */
const WIDE_LIBRARY_WIDTH = 600;
/** A shorter card needs its height for the covers */
const STRIP_MIN_HEIGHT = 560;
const STRIP_ITEM_WIDTH = 215;

const styles = {
  root: css({
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: 12,
  }),
  top: css({
    display: "flex",
    flexDirection: "column",
    gap: 12,
    flexShrink: 0,
  }),
  topWide: css({ flexDirection: "row" }),
  search: css({
    position: "relative",
    flex: 1,
    "& input": {
      boxSizing: "border-box",
      height: TOUCH,
      padding: "0 40px 0 48px",
      borderRadius: 16,
      boxShadow: "none",
      font: "inherit",
      fontSize: 16, // smaller makes iPhones zoom in
    },
    "& input::placeholder": { color: theme.colors.onCardMuted, opacity: 1 },
    "& input:focus": { boxShadow: `0 0 0 2px ${colors.accentText}` },
  }),
  searchIcon: css({
    position: "absolute",
    zIndex: 1,
    left: 14,
    top: "50%",
    transform: "translateY(-50%)",
    color: theme.colors.onCardMuted,
    pointerEvents: "none",
  }),
  tabs: css({
    display: "flex",
    flexShrink: 0,
    borderRadius: 16,
    background: colors.surface,
  }),
  tab: css({
    flex: 1,
    height: TOUCH,
    padding: "0 18px",
    borderRadius: 16,
    // The gap around the selected tab belongs to its touch area
    border: "4px solid transparent",
    backgroundClip: "padding-box",
    backgroundColor: "transparent",
    fontWeight: 600,
    fontSize: 15,
  }),
  tabSelected: css({
    backgroundColor: colors.accent,
    color: colors.onAccent,
  }),
  chips: css({
    display: "flex",
    gap: 8,
    overflowX: "auto",
    flexShrink: 0,
    scrollbarWidth: "none",
    "&::-webkit-scrollbar": { display: "none" },
  }),
  chip: css({ flexShrink: 0, padding: "0 16px" }),
  groupHeader: css({
    display: "flex",
    alignItems: "center",
    gap: 12,
    flexShrink: 0,
    fontWeight: 700,
    fontSize: 17,
  }),
  round: css({
    width: TOUCH,
    height: TOUCH,
    padding: 0,
    flexShrink: 0,
  }),
  // Its height comes from the card, never from the covers inside
  gridArea: css({ minHeight: 0, overflow: "hidden" }),
  grid: css({
    display: "grid",
    gap: AUDIOBOOK_GRID_GAP,
    alignContent: "start",
  }),
  message: css({
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 120,
    textAlign: "center",
    color: theme.colors.onCardMuted,
  }),
  footer: css({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    flexShrink: 0,
    color: theme.colors.onCardMuted,
    fontSize: 14,
    fontVariantNumeric: "tabular-nums",
  }),
};

type Tile = AudiobookTileProps & { key: string };

/** A series or an author */
type Group = {
  name: string;
  entries: { book: AudiobookItem; number?: number }[];
};

/** "Unabridged" is the norm here, so only unusual editions are worth a label */
const getEditionLabel = (edition?: string) =>
  edition
    ?.split(", ")
    .filter(e => !/^unabridged$/i.test(e))
    .join(", ");

export type AudiobookLibraryProps = {
  seriesRules: AudiobookCardConfig["series"];
  /** Changes when a player starts, stops or switches books */
  progressKey: string;
  onSelect: (selection: AudiobookSelection) => void;
  /** Receives a function that reloads the library */
  reloadRef: { current: (() => void) | null };
  header?: ComponentChildren;
  children?: ComponentChildren;
};

export const AudiobookLibrary = ({
  seriesRules,
  progressKey,
  onSelect,
  reloadRef,
  header,
  children,
}: AudiobookLibraryProps) => {
  const [sizeRef, size] = useMeasure<HTMLDivElement>();
  const [gridRef, gridSize] = useMeasure<HTMLDivElement>();
  const [view, setView] = useState<AudiobookView>("books");
  const [shelf, setShelf] = useState<AudiobookShelf>("all");
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // The first book shown, so a resize keeps the place in the list
  const [offset, setOffset] = useState(0);
  const search = useDebounce(query, 400);
  const isBooksView = view === "books";
  const isWide = (size.width ?? 0) >= WIDE_LIBRARY_WIDTH;

  // Keep the last size while hidden, when everything measures 0
  const lastGridSize = useRef(gridSize);
  if (gridSize.width) lastGridSize.current = gridSize;
  const grid = getAudiobookGrid(
    lastGridSize.current.width,
    lastGridSize.current.height
  );
  const pageSize = grid.columns * grid.rows;

  const whole = useAudiobookLibrary("all", "");
  // Series, authors and progress are worked out from the whole library
  const isFiltered = isBooksView && shelf !== "continue";
  const { items, loading, error, reload } = useAudiobookLibrary(
    isFiltered ? shelf : "all",
    isFiltered ? search : ""
  );
  reloadRef.current = reload;

  const { byUri, inProgress } = useAudiobookSummaries(progressKey);
  const hasAuthors = getHasMassCommands();
  const needle = search.trim().toLowerCase();

  const continueEntries = useMemo(() => {
    const books = new Map(whole.items.map(b => [b.uri, b]));
    return inProgress.flatMap((summary): ContinueEntry[] => {
      const book = books.get(summary.uri);
      return book ? [{ book, summary }] : [];
    });
  }, [whole.items, inProgress]);

  const groups = useMemo((): Group[] => {
    if (view === "series") return groupAudiobookSeries(items, seriesRules);
    if (view === "authors") {
      return groupAudiobookAuthors(
        items,
        uri => byUri.get(uri)?.authors ?? []
      ).map(({ name, books }) => ({
        name,
        entries: books.map(book => ({ book })),
      }));
    }
    return [];
  }, [view, items, seriesRules, byUri]);
  const currentGroup = groups.find(g => g.name === openGroup);

  const hasStripRoom = isWide && (size.height ?? 0) >= STRIP_MIN_HEIGHT;
  const hasStrip =
    isBooksView &&
    shelf !== "continue" &&
    hasStripRoom &&
    !needle &&
    continueEntries.length > 0;
  const stripCount = Math.max(
    1,
    Math.floor(((size.width ?? 0) + 12) / (STRIP_ITEM_WIDTH + 12))
  );
  const visibleShelves = shelves.filter(
    s =>
      s.id !== "continue" ||
      shelf === "continue" ||
      (!hasStripRoom && continueEntries.length > 0)
  );

  const toBookTile = (
    item: AudiobookItem,
    badge?: string,
    series?: string
  ): Tile => {
    const { title, edition } = cleanAudiobookTitle(item.name);
    const summary = byUri.get(item.uri);
    return {
      key: item.uri,
      title,
      subtitle: getEditionLabel(edition) || summary?.authors.join(", "),
      image: item.image,
      favorite: !!item.favorite,
      progress: summary?.duration
        ? Math.min(1, summary.position / summary.duration)
        : undefined,
      badge,
      onClick: () => onSelect({ book: item, series }),
    };
  };

  const getTiles = (): Tile[] => {
    if (isBooksView && shelf === "continue") {
      return continueEntries
        .filter(({ book }) => book.name.toLowerCase().includes(needle))
        .map(({ book }) => toBookTile(book));
    }
    if (isBooksView) {
      return items.map((item, index) =>
        toBookTile(item, shelf === "most_played" ? `#${index + 1}` : undefined)
      );
    }
    if (currentGroup) {
      const isSeries = view === "series";
      return currentGroup.entries.map(({ book, number }) =>
        toBookTile(
          book,
          number !== undefined ? String(number) : undefined,
          !isSeries
            ? undefined
            : number !== undefined
              ? `${currentGroup.name}, book ${number}`
              : currentGroup.name
        )
      );
    }
    return groups
      .filter(
        g =>
          !needle ||
          g.name.toLowerCase().includes(needle) ||
          g.entries.some(e => e.book.name.toLowerCase().includes(needle))
      )
      .map(g => ({
        key: g.name,
        title: g.name,
        count: g.entries.length === 1 ? "1 book" : `${g.entries.length} books`,
        image: g.entries.find(e => e.book.image)?.book.image ?? null,
        onClick: () => {
          setOpenGroup(g.name);
          setOffset(0);
        },
      }));
  };

  const tiles = getTiles();
  const pageCount = Math.max(1, Math.ceil(tiles.length / pageSize));
  const page = Math.min(Math.floor(offset / pageSize), pageCount - 1);
  const visible = tiles.slice(page * pageSize, (page + 1) * pageSize);

  const getEmptyMessage = () => {
    if (needle) return `Nothing matches "${search.trim()}".`;
    if (view === "series") return "No series found.";
    if (view === "authors") return "No authors found.";
    switch (shelf) {
      case "continue":
        return "No books are part-way through.";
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
        <div css={styles.message}>
          <div>Could not load audiobooks: {error}</div>
          <button
            type="button"
            css={[shared.button, shared.pill]}
            onClick={reload}
          >
            Try again
          </button>
        </div>
      );
    }
    if (visible.length === 0) {
      return (
        <div css={styles.message}>
          {loading ? <Spinner /> : getEmptyMessage()}
        </div>
      );
    }
    return (
      <div
        ref={gridRef}
        css={styles.gridArea}
        style={{ flex: `1 1 ${grid.autoHeight}px` }}
      >
        <div
          css={styles.grid}
          style={{
            gridTemplateColumns: `repeat(${grid.columns}, minmax(0, 1fr))`,
          }}
        >
          {visible.map(({ key, ...tile }) => (
            <AudiobookTile key={key} {...tile} coverSize={grid.coverSize} />
          ))}
        </div>
      </div>
    );
  };

  const renderPageButton = (label: string, icon: string, target: number) => (
    <button
      type="button"
      css={[shared.button, shared.pill, styles.round]}
      aria-label={label}
      disabled={target < 0 || target >= pageCount}
      onClick={() => setOffset(target * pageSize)}
    >
      <Icon size="small" icon={icon} />
    </button>
  );

  return (
    <div css={styles.root} ref={sizeRef}>
      {header}
      <div css={[styles.top, isWide && styles.topWide]}>
        <div css={styles.search}>
          <Icon size="small" icon="mdi:magnify" css={styles.searchIcon} />
          <Input
            placeholder={isBooksView ? "Search audiobooks" : `Search ${view}`}
            value={query}
            onChange={value => {
              setQuery(value);
              setOpenGroup(null);
              setOffset(0);
            }}
            loading={loading}
          />
        </div>
        <div css={styles.tabs}>
          {views
            .filter(v => v.id !== "authors" || hasAuthors)
            .map(v => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                css={[
                  shared.button,
                  styles.tab,
                  view === v.id && styles.tabSelected,
                ]}
                onClick={() => {
                  setView(v.id);
                  setOpenGroup(null);
                  setOffset(0);
                }}
              >
                {v.label}
              </button>
            ))}
        </div>
      </div>
      {hasStrip && (
        <ContinueListening
          entries={continueEntries.slice(0, stripCount)}
          onSelect={book => onSelect({ book })}
        />
      )}
      {isBooksView && (
        <div css={styles.chips}>
          {visibleShelves.map(s => (
            <button
              key={s.id}
              type="button"
              aria-pressed={shelf === s.id}
              css={[
                shared.button,
                shared.pill,
                styles.chip,
                shelf === s.id && shared.selected,
              ]}
              onClick={() => {
                setShelf(s.id);
                setOffset(0);
              }}
            >
              {isWide && s.id !== "all" && (
                <Icon size="x-small" icon={s.icon} />
              )}
              {s.label}
            </button>
          ))}
        </div>
      )}
      {currentGroup && (
        <div css={styles.groupHeader}>
          <button
            type="button"
            css={[shared.button, shared.pill, styles.round]}
            aria-label={`Back to all ${view}`}
            onClick={() => {
              setOpenGroup(null);
              setOffset(0);
            }}
          >
            <Icon size="small" icon="mdi:chevron-left" />
          </button>
          <span css={shared.ellipsis}>{currentGroup.name}</span>
        </div>
      )}
      {renderContent()}
      <div css={styles.footer}>
        {renderPageButton("Previous page", "mdi:chevron-left", page - 1)}
        <span>
          {page + 1} / {pageCount}
        </span>
        {renderPageButton("Next page", "mdi:chevron-right", page + 1)}
      </div>
      {children}
    </div>
  );
};
