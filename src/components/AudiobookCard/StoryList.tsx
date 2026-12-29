import { AudiobookStory, formatTrackTime } from "@utils";
import { ItemList, ItemListProps } from "./ItemList";

const getAside = ({ duration, position }: AudiobookStory) => {
  if (!duration) return "";
  return position > 0
    ? `${formatTrackTime(Math.max(0, duration - position))} left`
    : formatTrackTime(duration);
};

export type StoryListProps = Pick<
  ItemListProps,
  "currentIndex" | "disabled" | "isBoxed" | "onSelect"
> & { stories: AudiobookStory[] };

export const StoryList = ({ stories, ...props }: StoryListProps) => (
  <ItemList
    {...props}
    heading="Stories"
    items={stories.map(story => ({
      key: story.uri,
      title: story.title,
      aside: getAside(story),
      isPast: story.isFinished,
      isDone: story.isFinished,
    }))}
  />
);
