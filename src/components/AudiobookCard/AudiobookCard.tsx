import { css } from "@emotion/react";
import { useContext, useMemo, useState } from "preact/hooks";
import { useDebounce } from "@uidotdev/usehooks";
import { Chip, Icon, IconButton, Input, Spinner, usePlayer } from "@components";
import { CardContext } from "@components/CardContext";
import { theme } from "@constants";
import { AudiobookCardConfig } from "@types";
import { cleanAudiobookTitle, getHass } from "@utils";
import { AudiobookItem, AudiobookShelf } from "./types";
import { useAudiobookLibrary } from "./useAudiobookLibrary";

const shelves: { id: AudiobookShelf; label: string; icon: string }[] = [
  { id: "all", label: "All", icon: "mdi:book-multiple" },
  { id: "recent", label: "Recent", icon: "mdi:history" },
  { id: "favorites", label: "Favourites", icon: "mdi:heart" },
  { id: "most_played", label: "Most played", icon: "mdi:trophy" },
];

const styles = {
  root: css({
    containerType: "inline-size",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: 12,
    height: "100%",
    boxSizing: "border-box",
    color: theme.colors.onCard,
  }),
  header: css({ display: "flex", gap: 8, alignItems: "center" }),
  chips: css({ display: "flex", overflowX: "auto", flexShrink: 0 }),
  grid: css({
    flex: 1,
    minHeight: 0,
    display: "grid",
    gap: 12,
    gridTemplateColumns: "repeat(3, 1fr)",
    gridAutoRows: "1fr",
    "@container (min-width: 600px)": { gridTemplateColumns: "repeat(4, 1fr)" },
  }),
  tile: css({
    display: "flex",
    flexDirection: "column",
    gap: 4,
    minWidth: 0,
    minHeight: 0,
    background: "none",
    border: "none",
    padding: 0,
    color: "inherit",
    textAlign: "left",
    cursor: "pointer",
  }),
  cover: css({
    position: "relative",
    flex: 1,
    minHeight: 0,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: theme.colors.onCardDivider,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    "& img": { width: "100%", height: "100%", objectFit: "cover" },
  }),
  fallbackTitle: css({
    padding: 8,
    fontSize: 13,
    fontWeight: 600,
    textAlign: "center",
    overflow: "hidden",
  }),
  rank: css({
    position: "absolute",
    top: 4,
    left: 4,
    minWidth: 20,
    padding: "0 6px",
    borderRadius: 10,
    background: "rgba(0,0,0,0.65)",
    color: "#fff",
    fontSize: 12,
    lineHeight: "20px",
    textAlign: "center",
  }),
  heart: css({ position: "absolute", top: 4, right: 4, color: "#f2b04c" }),
  tileTitle: css({
    fontSize: 13,
    lineHeight: "16px",
    overflow: "hidden",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
  }),
  footer: css({ display: "flex", alignItems: "center", gap: 8 }),
  muted: css({ color: theme.colors.onCardMuted, fontSize: 13 }),
  select: css({
    flex: 1,
    minWidth: 0,
    background: "var(--secondary-background-color)",
    color: "inherit",
    border: "none",
    borderRadius: 6,
    padding: "6px 8px",
  }),
};

export const AudiobookCard = () => {
  const { config } = useContext(CardContext) as { config: AudiobookCardConfig };
  const player = usePlayer();
  const [shelf, setShelf] = useState<AudiobookShelf>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [targetPlayer, setTargetPlayer] = useState(config.entity_id);
  const search = useDebounce(query, 400);
  const pageSize = config.page_size ?? 8;

  const { items, loading, error } = useAudiobookLibrary(shelf, search);

  const players = useMemo(
    () =>
      (config.players?.length ? config.players : [config.entity_id]).map(p =>
        typeof p === "string"
          ? { entity: p, name: null }
          : { entity: p.entity, name: p.name ?? null }
      ),
    [config.players, config.entity_id]
  );

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visible = items.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const play = (item: AudiobookItem) =>
    getHass().callService("music_assistant", "play_media", {
      entity_id: targetPlayer,
      media_type: "audiobook",
      media_id: item.uri,
      enqueue: "replace",
    });

  const hasRank = shelf === "most_played";

  return (
    <ha-card>
      <div css={styles.root}>
        <div css={styles.header}>
          <Input
            placeholder="Search audiobooks"
            value={query}
            onChange={value => {
              setQuery(value);
              setPage(0);
            }}
            loading={loading}
          />
        </div>
        <div css={styles.chips}>
          {shelves.map(s => (
            <Chip
              key={s.id}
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
        {error ? (
          <div css={styles.muted}>Could not load audiobooks: {error}</div>
        ) : (
          <div css={styles.grid}>
            {visible.map((item, index) => {
              const { title } = cleanAudiobookTitle(item.name);
              return (
                <button
                  key={item.uri}
                  type="button"
                  css={styles.tile}
                  onClick={() => play(item)}
                >
                  <div css={styles.cover}>
                    {item.image ? (
                      <img src={item.image} alt="" loading="lazy" />
                    ) : (
                      <div css={styles.fallbackTitle}>{title}</div>
                    )}
                    {hasRank && (
                      <span css={styles.rank}>
                        #{safePage * pageSize + index + 1}
                      </span>
                    )}
                    {item.favorite && (
                      <span css={styles.heart}>
                        <Icon icon="mdi:heart" size="x-small" />
                      </span>
                    )}
                  </div>
                  <div css={styles.tileTitle}>{title}</div>
                </button>
              );
            })}
            {loading && visible.length === 0 && <Spinner />}
            {!loading && visible.length === 0 && (
              <div css={styles.muted}>No audiobooks found.</div>
            )}
          </div>
        )}
        <div css={styles.footer}>
          <IconButton
            icon="mdi:chevron-left"
            size="small"
            disabled={safePage === 0}
            onClick={() => setPage(safePage - 1)}
          />
          <span css={styles.muted}>
            {safePage + 1} / {pageCount}
          </span>
          <IconButton
            icon="mdi:chevron-right"
            size="small"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(safePage + 1)}
          />
          <select
            css={styles.select}
            value={targetPlayer}
            onChange={e => setTargetPlayer(e.currentTarget.value)}
          >
            {players.map(p => (
              <option key={p.entity} value={p.entity}>
                {p.name ??
                  getHass().states[p.entity]?.attributes?.friendly_name ??
                  p.entity}
              </option>
            ))}
          </select>
        </div>
        {player.state === "playing" && (
          <div css={styles.muted}>Now playing: {player.title}</div>
        )}
      </div>
    </ha-card>
  );
};
