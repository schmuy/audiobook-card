import { cleanAudiobookTitle } from "./cleanAudiobookTitle";

describe("cleanAudiobookTitle", () => {
  it("strips unabridged markers", () => {
    expect(cleanAudiobookTitle("The Hobbit (Unabridged)")).toEqual({
      title: "The Hobbit",
      edition: "Unabridged",
    });
  });

  it("keeps the edition hint for full-cast books", () => {
    expect(
      cleanAudiobookTitle(
        "Harry Potter and the Chamber of Secrets (Full-Cast Edition)"
      )
    ).toEqual({
      title: "Harry Potter and the Chamber of Secrets",
      edition: "Full-Cast Edition",
    });
  });

  it("extracts a pipe series number", () => {
    expect(
      cleanAudiobookTitle(
        "The Princess in Black and the Hungry Bunny Party | #8"
      )
    ).toEqual({
      title: "The Princess in Black and the Hungry Bunny Party",
      seriesLabel: "#8",
    });
  });

  it("extracts 'Series, Book N' tails", () => {
    expect(
      cleanAudiobookTitle(
        "The Lion, the Witch and the Wardrobe | Narnia, Book 1"
      )
    ).toEqual({
      title: "The Lion, the Witch and the Wardrobe",
      seriesLabel: "Narnia, Book 1",
    });
  });

  it.each([
    [
      "Calling on Dragons - The Enchanted Forest Chronicles, Book 3",
      "Calling on Dragons",
      "The Enchanted Forest Chronicles, Book 3",
    ],
    [
      "The Magic Marks the Spot - League of Pirates Series, Book 1 | League of Pirates Series, Book 1",
      "The Magic Marks the Spot",
      "League of Pirates Series, Book 1",
    ],
    [
      "How to Train Your Dragon Collection: How to Train Your Dragon, Books 1-3 (Unabridged)",
      "How to Train Your Dragon Collection",
      "How to Train Your Dragon, Books 1-3",
    ],
    [
      "Harry Potter and the Goblet of Fire, Book 4 (Unabridged)",
      "Harry Potter and the Goblet of Fire",
      "Book 4",
    ],
  ])("strips the series tail from %s", (raw, title, seriesLabel) => {
    expect(cleanAudiobookTitle(raw)).toMatchObject({ title, seriesLabel });
  });

  it("treats binaural as an edition", () => {
    expect(
      cleanAudiobookTitle("Harry Potter and the Half-Blood Prince (Binaural)")
    ).toEqual({
      title: "Harry Potter and the Half-Blood Prince",
      edition: "Binaural",
    });
  });

  it("leaves plain titles alone", () => {
    expect(cleanAudiobookTitle("Charlotte's Web")).toEqual({
      title: "Charlotte's Web",
    });
  });
});
