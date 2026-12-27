import Link from "next/link";
import { formatDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story, day, hideRegion }: { story: Story; day?: string; hideRegion?: boolean }) {
  return (
    <p className="meta">
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      {!hideRegion && <span>{REGIONS[story.region]}</span>}
      <span>{TOPICS[story.topic]}</span>
      {day && <time dateTime={storyDay(story)}>{day}</time>}
    </p>
  );
}

/** Thẻ gọn: tóm tắt cắt ở 3 dòng, chạm vào đâu cũng mở trang đọc đầy đủ. */
export function StoryCard({ story, showDay, hideRegion }: { story: Story; showDay?: boolean; hideRegion?: boolean }) {
  const names = sourceNames(story);
  return (
    <article className="card rise">
      <StoryMeta story={story} hideRegion={hideRegion} day={showDay ? formatDay(storyDay(story)).split(", ")[1].slice(0, 5) : undefined} />
      <h3><Link href={`/tin/${encodeURIComponent(story.slug)}`}>{story.title}</Link></h3>
      <p className="teaser">{story.summary}</p>
      <p className="card-foot small">
        <span className="muted">{names[0]}{names.length > 1 && ` +${names.length - 1} nguồn`}</span>
        <span className="go" aria-hidden="true">Đọc tiếp</span>
      </p>
    </article>
  );
}
