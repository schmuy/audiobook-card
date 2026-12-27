import { groupAudiobookSeries } from "./groupAudiobookSeries";

const books = (...names: string[]) => names.map(name => ({ name }));
const summary = (...args: Parameters<typeof groupAudiobookSeries>) =>
  groupAudiobookSeries(...args).map(s => ({
    name: s.name,
    books: s.entries.map(e => [e.number, e.book.name]),
  }));

describe("groupAudiobookSeries", () => {
  it("orders books by the number in a named series tail", () => {
    expect(
      summary(
        books(
          "Searching for Dragons - The Enchanted Forest Chronicles, Book 2",
          "Dealing With Dragons - The Enchanted Forest Chronicles, Book 1"
        )
      )
    ).toEqual([
      {
        name: "The Enchanted Forest Chronicles",
        books: [
          [1, "Dealing With Dragons - The Enchanted Forest Chronicles, Book 1"],
          [
            2,
            "Searching for Dragons - The Enchanted Forest Chronicles, Book 2",
          ],
        ],
      },
    ]);
  });

  it("merges the different title styles of one series", () => {
    const [series, ...rest] = summary(
      books(
        "The Princess in Black - ALL",
        "The Princess in Black and the Mermaid Princess: Princess in Black, Book 9 (Unabridged)",
        "The Princess in Black Takes a Vacation | #4",
        "The Princess in Black and the Prince in Pink (Unabridged)",
        "The Princess in Black - 1",
        "Princess Academy"
      )
    );
    expect(rest).toEqual([]);
    expect(series.books.map(([number]) => number)).toEqual([
      1,
      4,
      9,
      undefined,
      undefined,
    ]);
  });

  it("shares a number between editions of the same book", () => {
    const [series] = summary(
      books(
        "Harry Potter and the Goblet of Fire (Full-Cast Edition) (Unabridged)",
        "Harry Potter and the Prisoner of Azkaban, Book 3 (Unabridged)",
        "Harry Potter and the Goblet of Fire, Book 4 (Unabridged)"
      )
    );
    expect(series.name).toBe("Harry Potter");
    expect(series.books.map(([number]) => number)).toEqual([3, 4, 4]);
  });

  it("reads numbers at the start of a title", () => {
    const [series] = summary(
      books("Narnia 2: The Lion", "Narnia 1: The Magician's Nephew")
    );
    expect(series).toEqual({
      name: "Narnia",
      books: [
        [1, "Narnia 1: The Magician's Nephew"],
        [2, "Narnia 2: The Lion"],
      ],
    });
  });

  it("does not number a multi-book bundle", () => {
    const [series] = summary(
      books(
        "How to Train Your Dragon Collection: How to Train Your Dragon, Books 1-3",
        "How to Train Your Dragon"
      )
    );
    expect(series.books.every(([number]) => number === undefined)).toBe(true);
  });

  it("ignores single books and editions of just one book", () => {
    expect(
      summary(
        books(
          "Ben-Hur",
          "The Misfits #1 - A Royal Conundrum | A Royal Conundrum",
          "Peter and the Starcatchers",
          "Peter and the Starcatchers (Unabridged)"
        )
      )
    ).toEqual([]);
  });

  it("uses configured rules, in the order they list the books", () => {
    expect(
      summary(books("The Valley of Fear", "Ben-Hur", "A Study in Scarlet"), [
        { name: "Sherlock Holmes", match: ["study in scarlet", "Valley of"] },
      ])
    ).toEqual([
      {
        name: "Sherlock Holmes",
        books: [
          [undefined, "A Study in Scarlet"],
          [undefined, "The Valley of Fear"],
        ],
      },
    ]);
  });
});
