import { type } from "arktype";

export const audiobookPlayerEntry = type({
  entity: "string",
  "name?": "string | null",
}).or("string");

export const AudiobookCardConfigSchema = type({
  type: "string",
  entity_id: "string", // default player
  "name?": "string | null",
  "players?": audiobookPlayerEntry.array(), // explicit player list for the picker
  "page_size?": "number", // covers per page (default 8)
  "grid_options?": "unknown",
  "visibility?": "unknown",
});

export type AudiobookCardConfig = typeof AudiobookCardConfigSchema.infer;
