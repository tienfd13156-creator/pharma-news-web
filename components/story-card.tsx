import Link from "next/link";
import { REGIONS, sourceNames, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story }: { story: Story }) {
  return (
    <p className="meta">
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      <span>{REGIONS[story.region]}</span>
      <span>{TOPICS[story.topic]}</span>
    </p>
  );
}

export function StoryCard({ story }: { story: Story }) {
  const names = sourceNames(story);
  return (
    <article className="card">
      <StoryMeta story={story} />
      <h3><Link href={`/tin/${encodeURIComponent(story.slug)}`}>{story.title}</Link></h3>
      <p>{story.summary}</p>
      <p className="muted small">
        {names.slice(0, 3).join(", ")}{names.length > 3 && ` và ${names.length - 3} nguồn khác`}
      </p>
    </article>
  );
}
