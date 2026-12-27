import { AudiobookCardConfig } from "@types";

type Field = { name: string };

const labels: Record<string, string> = {
  entity_id: "Default player",
  players: "Players to choose from",
  page_size: "Books per page",
  series: "Extra series",
};

const helpers: Record<string, string> = {
  entity_id: "A Music Assistant player.",
  players:
    "Leave empty to use only the default player. A sleep timer needs a timer helper and an automation; see the card's documentation.",
  page_size: "Leave empty for 8, or 6 on narrow screens.",
  series:
    "For series that book titles don't reveal. Add part of each title, in reading order.",
};

const player = {
  entity: {
    filter: [{ integration: "music_assistant", domain: "media_player" }],
  },
};

/** Settings form, drawn by Home Assistant's own card editor */
export const getAudiobookCardForm = () => ({
  schema: [
    { name: "entity_id", required: true, selector: player },
    {
      name: "players",
      selector: {
        object: {
          multiple: true,
          label_field: "name",
          description_field: "entity",
          fields: {
            entity: { label: "Player", required: true, selector: player },
            name: { label: "Name", selector: { text: {} } },
            sleep_timer: {
              label: "Sleep timer",
              selector: { entity: { filter: [{ domain: "timer" }] } },
            },
          },
        },
      },
    },
    {
      name: "page_size",
      selector: { number: { min: 1, max: 24, mode: "box" } },
    },
    {
      name: "series",
      selector: {
        object: {
          multiple: true,
          label_field: "name",
          fields: {
            name: { label: "Series", required: true, selector: { text: {} } },
            match: {
              label: "Parts of the titles",
              required: true,
              selector: { text: { multiple: true } },
            },
          },
        },
      },
    },
  ],
  computeLabel: ({ name }: Field) => labels[name],
  computeHelper: ({ name }: Field) => helpers[name],
  // Throwing hands the card over to the YAML editor
  assertConfig: (config: AudiobookCardConfig) => {
    if (config.players?.some(p => typeof p === "string")) {
      throw new Error(
        "Players listed as plain entity ids can only be edited as YAML"
      );
    }
  },
});
