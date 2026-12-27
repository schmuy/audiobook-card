import { getAudiobookCardForm } from "./getAudiobookCardForm";

const base = { type: "custom:schmu-audiobook-card", entity_id: "a" };

describe("getAudiobookCardForm", () => {
  const form = getAudiobookCardForm();

  it("covers and labels every option", () => {
    expect(form.schema.map(f => f.name)).toEqual([
      "entity_id",
      "players",
      "page_size",
      "series",
    ]);
    form.schema.forEach(f => {
      expect(form.computeLabel(f)).toBeTruthy();
      expect(form.computeHelper(f)).toBeTruthy();
    });
  });

  it("leaves players written as plain ids to the YAML editor", () => {
    expect(() =>
      form.assertConfig({ ...base, players: ["media_player.a"] })
    ).toThrow("YAML");
    expect(() =>
      form.assertConfig({ ...base, players: [{ entity: "media_player.a" }] })
    ).not.toThrow();
    expect(() => form.assertConfig(base)).not.toThrow();
  });
});
