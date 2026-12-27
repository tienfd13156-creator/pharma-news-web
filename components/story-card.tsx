import Link from "next/link";
import { formatDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story, day, hideRegion, source }: { story: Story; day?: string; hideRegion?: boolean; source?: string }) {
  return (
    <p className="meta">
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      {!hideRegion && <span>{REGIONS[story.region]}</span>}
      {story.topic === "recall_safety" ? <strong className="warn">{TOPICS[story.topic]}</strong> : <span>{TOPICS[story.topic]}</span>}
      {day && <time dateTime={storyDay(story)}>{day}</time>}
      {source && <span>{source}</span>}
    </p>
  );
}

const shortDay = (s: Story) => formatDay(storyDay(s)).split(", ")[1].slice(0, 5);
const href = (s: Story) => `/tin/${encodeURIComponent(s.slug)}`;

function sourceLabel(story: Story) {
  const names = sourceNames(story);
  return names.length > 1 ? `${names[0]} +${names.length - 1} nguồn` : names[0];
}

/** Một tin chính thật to, các tin còn lại xếp thành danh sách gọn. Chạm vào đâu cũng mở trang đọc đầy đủ. */
export function StoryList({ stories, lead = true, showDay, hideRegion }: { stories: Story[]; lead?: boolean; showDay?: boolean; hideRegion?: boolean }) {
  const [first, rest] = lead ? [stories[0], stories.slice(1)] : [undefined, stories];
  return (
    <>
      {first && (
        <article className="card lead-story rise">
          <StoryMeta story={first} hideRegion={hideRegion} day={showDay ? shortDay(first) : undefined} />
          <h3><Link href={href(first)}>{first.title}</Link></h3>
          <p className="teaser">{first.summary}</p>
          <p className="card-foot small">
            <span className="muted">{sourceLabel(first)}</span>
            <span className="go" aria-hidden="true">Đọc tiếp</span>
          </p>
        </article>
      )}
      {rest.length > 0 && (
        <div className="card list rise">
          {rest.map((s) => (
            <article key={s.id}>
              <h3><Link href={href(s)}>{s.title}</Link></h3>
              <StoryMeta story={s} hideRegion={hideRegion} day={showDay ? shortDay(s) : undefined} source={sourceLabel(s)} />
            </article>
          ))}
        </div>
      )}
    </>
  );
}
