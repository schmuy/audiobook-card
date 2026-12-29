import { AudiobookChapter, formatTrackTime } from "@utils";
import { ItemList, ItemListProps } from "./ItemList";

type ListProps = Pick<ItemListProps, "currentIndex" | "disabled" | "isBoxed">;

export type ChapterListProps = ListProps & {
  heading?: string;
  chapters: AudiobookChapter[];
  onSelect: (start: number) => void;
};

export const ChapterList = ({
  heading = "Chapters",
  chapters,
  onSelect,
  ...props
}: ChapterListProps) => (
  <ItemList
    {...props}
    heading={heading}
    items={chapters.map((chapter, index) => ({
      key: chapter.start,
      title: chapter.title,
      aside: formatTrackTime(chapter.start),
      isPast: index < props.currentIndex,
    }))}
    onSelect={index => onSelect(chapters[index].start)}
  />
);
