import { type } from "arktype";

export const audiobookPlayerEntry = type({
  entity: "string",
  "name?": "string | null",
  "sleep_timer?": "string | null", // timer entity that pauses this player
}).or("string");

export const audiobookSeriesEntry = type({
  name: "string",
  match: "string[]", // title fragments, in reading order
});

export const AudiobookCardConfigSchema = type({
  type: "string",
  entity_id: "string", // default player
  "name?": "string | null",
  "players?": audiobookPlayerEntry.array(), // explicit player list for the picker
  "page_size?": "number", // covers per page (default 8, or 6 on narrow cards)
  "series?": audiobookSeriesEntry.array(), // series that titles don't reveal
  "grid_options?": "unknown",
  "visibility?": "unknown",
});

export type AudiobookCardConfig = typeof AudiobookCardConfigSchema.infer;
