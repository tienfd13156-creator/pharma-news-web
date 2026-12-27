import Link from "next/link";
import { formatDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story, showDay }: { story: Story; showDay?: boolean }) {
  return (
    <p className="meta">
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      <span>{REGIONS[story.region]}</span>
      <span>{TOPICS[story.topic]}</span>
      {showDay && <span>{formatDay(storyDay(story))}</span>}
    </p>
  );
}

export function StoryCard({ story, showDay }: { story: Story; showDay?: boolean }) {
  const names = sourceNames(story);
  return (
    <article className="card rise">
      <StoryMeta story={story} showDay={showDay} />
      <h3><Link href={`/tin/${encodeURIComponent(story.slug)}`}>{story.title}</Link></h3>
      <p>{story.summary}</p>
      <p className="muted small">
        {names.slice(0, 3).join(", ")}{names.length > 3 && ` và ${names.length - 3} nguồn khác`}
      </p>
    </article>
  );
}
