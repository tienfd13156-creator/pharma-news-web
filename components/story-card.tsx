import type { ReactNode } from "react";
import Link from "next/link";
import { formatDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

/** Tiêu đề tin; cụm có cả số và gạch nối như 63/2026/TT-BYT hay GLP-1 luôn nằm trọn trên một dòng. */
export function Title({ text }: { text: string }) {
  return text.split(/(\S*(?:\d\S*-|-\S*\d)\S*)/).map((part, i) => (i % 2 ? <span key={i} className="whole">{part}</span> : part));
}

type Hidden = { hideRegion?: boolean; hideTop?: boolean };

export function StoryMeta({ story, day, source, hideRegion, hideTop }: { story: Story; day?: string; source?: string } & Hidden) {
  return (
    <p className="meta">
      {story.priority === TOP_PRIORITY && !hideTop && <strong className="top">Nổi bật</strong>}
      {story.topic === "recall_safety" ? <strong className="warn">{TOPICS[story.topic]}</strong> : <span>{TOPICS[story.topic]}</span>}
      {!hideRegion && <span>{REGIONS[story.region]}</span>}
      {day && <time dateTime={storyDay(story)}>{day}</time>}
      {source && <span>{source}</span>}
    </p>
  );
}

const href = (s: Story) => `/tin/${encodeURIComponent(s.slug)}`;

function ShortDay({ story }: { story: Story }) {
  const day = storyDay(story);
  return <time dateTime={day}>{formatDay(day).split(", ")[1].slice(0, 5)}</time>;
}

function sourceLabel(story: Story) {
  const names = sourceNames(story);
  return names.length > 1 ? `${names[0]} +${names.length - 1} nguồn` : names[0];
}

/** Một trang giấy trắng: tin chính chữ to ở đầu, các tin còn lại xếp thành dòng. Chạm vào đâu trong tin cũng mở trang đọc. */
export function StoryList({ stories, lead = true, showDay, children, ...hidden }: { stories: Story[]; lead?: boolean; showDay?: boolean; children?: ReactNode } & Hidden) {
  return (
    <div className={showDay ? "sheet dated" : "sheet"}>
      {stories.map((s, i) => lead && i === 0 ? (
        <article key={s.id} className="lead-story">
          <StoryMeta story={s} {...hidden} />
          {showDay && <ShortDay story={s} />}
          <h3><Link href={href(s)}><Title text={s.title} /></Link></h3>
          <p className="teaser">{s.summary}</p>
          <p className="foot">
            <span>{sourceLabel(s)}</span>
            <span className="go" aria-hidden="true">Đọc tiếp</span>
          </p>
        </article>
      ) : (
        <article key={s.id}>
          <h3><Link href={href(s)}><Title text={s.title} /></Link></h3>
          <StoryMeta story={s} source={sourceLabel(s)} {...hidden} />
          {showDay && <ShortDay story={s} />}
        </article>
      ))}
      {children}
    </div>
  );
}
