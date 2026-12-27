export type AudiobookShelf = "all" | "recent" | "favorites" | "most_played";

export type AudiobookItem = {
  uri: string;
  name: string;
  image: string | null;
  favorite?: boolean;
  version?: string;
};
