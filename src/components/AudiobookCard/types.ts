export type AudiobookView = "books" | "series";

export type AudiobookShelf = "all" | "recent" | "favorites" | "most_played";

export type AudiobookItem = {
  uri: string;
  name: string;
  image: string | null;
  favorite?: boolean | null;
  version?: string;
};

export type AudiobookPlayer = {
  entity: string;
  name: string | null;
  sleepTimer: string | null;
};

export type AudiobookSelection = {
  book: AudiobookItem;
  /** Series name and position, when opened from the series view */
  series?: string;
};
