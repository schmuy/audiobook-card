import { groupAudiobookAuthors } from "./groupAudiobookAuthors";

it("groups books by author, listing shared books under each", () => {
  const authors: Record<string, string[]> = {
    a: ["Shannon Hale", "Dean Hale"],
    b: ["Bram Stoker", "Bram Stoker"],
    c: ["Shannon Hale"],
  };
  const books = ["a", "b", "c", "unknown"].map(uri => ({ uri }));
  expect(
    groupAudiobookAuthors(books, uri => authors[uri] ?? []).map(a => [
      a.name,
      a.books.map(b => b.uri).join(),
    ])
  ).toEqual([
    ["Bram Stoker", "b"],
    ["Dean Hale", "a"],
    ["Shannon Hale", "a,c"],
  ]);
});
