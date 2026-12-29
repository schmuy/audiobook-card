export type AudiobookView = "books" | "series" | "authors" | "stories";

export type AudiobookShelf =
  | "all"
  | "continue"
  | "recent"
  | "favorites"
  | "most_played";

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
  /** A season of short stories, in place of a book */
  isSeason?: boolean;
};
