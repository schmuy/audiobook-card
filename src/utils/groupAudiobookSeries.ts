import { cleanAudiobookTitle } from "./cleanAudiobookTitle";

export type AudiobookSeriesRule = { name: string; match: string[] };

export type AudiobookSeriesEntry<T> = { book: T; number?: number };

export type AudiobookSeries<T> = {
  name: string;
  entries: AudiobookSeriesEntry<T>[];
};

type SeriesHint = { name?: string; number?: number };

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/ series$/, "");

const displayName = (name: string) => name.trim().replace(/\s+series$/i, "");

const getSeriesHint = (raw: string): SeriesHint => {
  const { title, seriesLabel } = cleanAudiobookTitle(raw);

  if (seriesLabel) {
    const named = seriesLabel.match(/^(.+),\s*books?\s*(\d+)(\s*-\s*\d+)?$/i);
    if (named) {
      // A "Books 1-3" bundle has no single position in the series
      return {
        name: named[1],
        ...(named[3] ? {} : { number: Number(named[2]) }),
      };
    }
    const number = seriesLabel.match(/\d+/);
    return number ? { number: Number(number[0]) } : {};
  }

  // "The Misfits #1 - A Royal Conundrum", "Narnia 2: ...",
  // "The Princess in Black - 1", "Storybook Bible (Disc 1)"
  const inTitle =
    title.match(/^(.+?)\s+#(\d+)\s+-\s+/) ??
    title.match(/^(\D+?)\s+(\d+):\s+/) ??
    title.match(/^(.+?)\s+-\s+(\d+)$/) ??
    title.match(/^(.+?)\s+\(disc\s+(\d+)\)$/i);
  return inTitle ? { name: inTitle[1], number: Number(inTitle[2]) } : {};
};

/**
 * Music Assistant exposes no series data for audiobooks, so series are worked
 * out from the titles. `rules` cover series the titles don't reveal; they win
 * over title parsing, and the order of `match` is the reading order.
 */
export const groupAudiobookSeries = <T extends { name: string }>(
  books: T[],
  rules: AudiobookSeriesRule[] = []
): AudiobookSeries<T>[] => {
  const parsed = books.map(book => {
    const { title } = cleanAudiobookTitle(book.name);
    return {
      book,
      title,
      key: normalize(title),
      hint: getSeriesHint(book.name),
    };
  });

  const names = new Map<string, string>();
  const addName = (name: string) => {
    const key = normalize(name);
    if (key && !names.has(key)) names.set(key, displayName(name));
  };
  parsed.forEach(({ hint }) => hint.name && addName(hint.name));

  // "Harry Potter and the ..." shared by several different books
  const prefixes = new Map<string, { name: string; titles: Set<string> }>();
  parsed.forEach(({ title, key }) => {
    const prefix = title.match(/^(.+?) and the /i)?.[1];
    if (!prefix) return;
    const entry = prefixes.get(normalize(prefix)) ?? {
      name: prefix,
      titles: new Set<string>(),
    };
    entry.titles.add(key);
    prefixes.set(normalize(prefix), entry);
  });
  prefixes.forEach(({ name, titles }) => titles.size > 1 && addName(name));

  const namesByLength = [...names.keys()].sort((a, b) => b.length - a.length);

  type Member = (typeof parsed)[number] & { order: number };
  const groups = new Map<string, { name: string; members: Member[] }>();

  parsed.forEach(item => {
    const raw = normalize(item.book.name);
    let id: string | undefined;
    let name: string | undefined;
    let order = 0;

    for (const [index, rule] of rules.entries()) {
      const position = rule.match.findIndex(fragment => {
        const needle = normalize(fragment);
        return !!needle && raw.includes(needle);
      });
      if (position >= 0) {
        id = `rule:${index}`;
        name = rule.name;
        order = position;
        break;
      }
    }
    if (!id) {
      const key = item.hint.name
        ? normalize(item.hint.name)
        : namesByLength.find(n => `${item.key} `.startsWith(`${n} `));
      if (!key) return;
      id = key;
      name = names.get(key);
    }

    const group = groups.get(id) ?? { name: name ?? id, members: [] };
    group.members.push({ ...item, order });
    groups.set(id, group);
  });

  return [...groups.values()]
    .filter(({ members }) => new Set(members.map(m => m.key)).size > 1)
    .map(({ name, members }) => {
      // One edition often carries the number while another doesn't
      const numbers = new Map<string, number>();
      members.forEach(({ key, hint }) => {
        if (hint.number !== undefined) numbers.set(key, hint.number);
      });
      const numberOf = (m: Member) => m.hint.number ?? numbers.get(m.key);

      return {
        name,
        entries: [...members]
          .sort(
            (a, b) =>
              a.order - b.order ||
              (numberOf(a) ?? Infinity) - (numberOf(b) ?? Infinity) ||
              a.title.localeCompare(b.title)
          )
          .map(m => {
            const number = numberOf(m);
            return {
              book: m.book,
              ...(number !== undefined ? { number } : {}),
            };
          }),
      };
    })
    .sort((a, b) => normalize(a.name).localeCompare(normalize(b.name)));
};
