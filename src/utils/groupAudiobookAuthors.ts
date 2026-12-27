export type AudiobookAuthor<T> = { name: string; books: T[] };

/** Books by author, keeping their order; one with two authors is under both */
export const groupAudiobookAuthors = <T extends { uri: string }>(
  books: T[],
  getAuthors: (uri: string) => string[]
): AudiobookAuthor<T>[] => {
  const authors = new Map<string, T[]>();
  books.forEach(book =>
    new Set(getAuthors(book.uri)).forEach(name =>
      authors.set(name, [...(authors.get(name) ?? []), book])
    )
  );
  return [...authors]
    .map(([name, items]) => ({ name, books: items }))
    .sort((a, b) => a.name.localeCompare(b.name));
};
