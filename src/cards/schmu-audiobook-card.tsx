import { AudiobookCard } from "@components";
import { AudiobookCardConfig, HomeAssistant, MediaPlayerEntity } from "@types";
import { CardWrapper } from "@wrappers";
import { FC } from "preact/compat";
import { getDidMediaPlayerUpdate } from "@utils";

const getPlayerIds = (config: AudiobookCardConfig) => [
  config.entity_id,
  ...(config.players ?? []).map(p => (typeof p === "string" ? p : p.entity)),
];

class SchmuAudiobookCardWrapper extends CardWrapper<AudiobookCardConfig> {
  Card: FC<{ className?: string }> = AudiobookCard;

  shouldUpdate = (
    prevHass: HomeAssistant | null,
    hass: HomeAssistant | null
  ) => {
    if (!hass || !prevHass || !this.config) return true;
    return getPlayerIds(this.config).some(id =>
      getDidMediaPlayerUpdate(
        prevHass.states[id] as MediaPlayerEntity,
        hass.states[id] as MediaPlayerEntity
      )
    );
  };

  setConfig(config: AudiobookCardConfig) {
    if (!config.entity_id) {
      throw new Error("You need to define an entity_id");
    }
    this.config = config;
  }

  static getStubConfig(hass: HomeAssistant) {
    const mediaPlayers = Object.keys(hass.states).filter(entity =>
      entity.startsWith("media_player.")
    );
    return { entity_id: mediaPlayers[0] ?? "" };
  }
}

customElements.define(
  import.meta.env.VITE_AUDIOBOOK_CARD,
  SchmuAudiobookCardWrapper
);

window.customCards = window.customCards || [];
window.customCards.push({
  type: import.meta.env.VITE_AUDIOBOOK_CARD,
  name: "Audiobook Card",
  preview: false,
  description: "Browse and play Music Assistant audiobooks.",
});
