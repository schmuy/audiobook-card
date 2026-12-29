import { AudiobookCard } from "@components";
import { CARD_CONNECTED_EVENT } from "@constants";
import { AudiobookCardConfig, HomeAssistant, MediaPlayerEntity } from "@types";
import { CardWrapper } from "@wrappers";
import { FC } from "preact/compat";
import { getAudiobookCardForm, getDidMediaPlayerUpdate } from "@utils";

const getPlayerIds = (config: AudiobookCardConfig) => [
  config.entity_id,
  ...(config.players ?? []).map(p => (typeof p === "string" ? p : p.entity)),
];

const getTimerIds = (config: AudiobookCardConfig) =>
  (config.players ?? []).flatMap(p =>
    typeof p !== "string" && p.sleep_timer ? [p.sleep_timer] : []
  );

class SchmuAudiobookCardWrapper extends CardWrapper<AudiobookCardConfig> {
  Card: FC<{ className?: string }> = AudiobookCard;

  connectedCallback() {
    this.dispatchEvent(new Event(CARD_CONNECTED_EVENT));
  }

  shouldUpdate = (
    prevHass: HomeAssistant | null,
    hass: HomeAssistant | null
  ) => {
    if (!hass || !prevHass || !this.config) return true;
    if (
      getTimerIds(this.config).some(
        id => prevHass.states[id] !== hass.states[id]
      )
    ) {
      return true;
    }
    return getPlayerIds(this.config).some(id => {
      const prev = prevHass.states[id] as MediaPlayerEntity;
      const next = hass.states[id] as MediaPlayerEntity;
      return (
        prev?.attributes.media_content_id !==
          next?.attributes.media_content_id ||
        getDidMediaPlayerUpdate(prev, next)
      );
    });
  };

  setConfig(config: AudiobookCardConfig) {
    if (!config.entity_id) {
      throw new Error("You need to define an entity_id");
    }
    this.config = config;
  }

  static getConfigForm() {
    return getAudiobookCardForm();
  }

  static getStubConfig(hass: HomeAssistant) {
    const mediaPlayers = Object.keys(hass.states).filter(entity =>
      entity.startsWith("media_player.")
    );
    // Only Music Assistant's own players accept its play_media action
    const massPlayer = mediaPlayers.find(
      id => hass.states[id].attributes.mass_player_type
    );
    return { entity_id: massPlayer ?? mediaPlayers[0] ?? "" };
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
