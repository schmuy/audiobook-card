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

  it("leaves plain titles alone", () => {
    expect(cleanAudiobookTitle("Charlotte's Web")).toEqual({
      title: "Charlotte's Web",
    });
  });
});
