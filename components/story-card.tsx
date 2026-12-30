import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Digest } from "@/components/digest";
import { NewBadge } from "@/components/new-badge";
import { Specimen } from "@/components/specimen";
import { Title } from "@/components/title";
import type { DigestCard } from "@/lib/digest";
import { figureImage, figureOf, otherFigure, type Figure } from "@/lib/figures";
import { countdown, formatDay, numericDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story, day, source, badge }: { story: Story; day?: string; source?: string; badge?: boolean }) {
  return (
    <p className="meta">
      {badge && <NewBadge at={postedAt(story)} />}
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      {story.topic === "recall_safety" ? <strong className="warn">{TOPICS[story.topic]}</strong> : <span>{TOPICS[story.topic]}</span>}
      <span>{REGIONS[story.region]}</span>
      {day && <time dateTime={storyDay(story)}>{day}</time>}
      {source && <span>{source}</span>}
    </p>
  );
}

const postedAt = (s: Story) => s.published_at ?? s.created_at;
const shortDay = (s: Story) => formatDay(storyDay(s)).split(", ")[1].slice(0, 5);
const href = (s: Story) => `/tin/${encodeURIComponent(s.slug)}`;

function sourceLabel(story: Story) {
  const names = sourceNames(story);
  return names.length > 1 ? `${names[0]} +${names.length - 1} nguồn` : names[0];
}

const TileTitle = ({ story }: { story: Story }) => <h2><Link href={href(story)}><Title text={story.title} /></Link></h2>;

/** Ô lớn đầu lưới, có hình 3D chuyển động. */
export function LeadTile({ story }: { story: Story }) {
  return (
    <article className="tile lead-tile">
      <div className="art"><Specimen figure={figureOf(story)} /></div>
      <div className="tile-text">
        <TileTitle story={story} />
        <p className="teaser">{story.summary}</p>
        <StoryMeta story={story} day={shortDay(story)} source={sourceLabel(story)} badge />
      </div>
    </article>
  );
}

function StoryTile({ story, figure }: { story: Story; figure: Figure }) {
  return (
    <article className="tile" data-topic={story.topic}>
      <div className="art"><Image src={figureImage(figure, story.slug)} alt="" width={480} height={480} unoptimized /></div>
      <div className="tile-text">
        <TileTitle story={story} />
        <StoryMeta story={story} day={shortDay(story)} source={sourceLabel(story)} badge />
      </div>
    </article>
  );
}

export function StoryTiles({ stories, after }: { stories: Story[]; after?: Story }) {
  const figures: Figure[] = after ? [figureOf(after)] : [];
  const tiles = stories.map((s) => {
    const figure = figureOf(s, figures.at(-1));
    figures.push(figure);
    return <StoryTile key={s.id} story={s} figure={figure} />;
  });
  return <>{tiles}</>;
}

function digestCard(s: Story): DigestCard {
  const figure = figureOf(s);
  return {
    slug: s.slug, title: s.title, why: s.why_it_matters, topic: TOPICS[s.topic], recall: s.topic === "recall_safety", region: REGIONS[s.region],
    day: shortDay(s), source: sourceLabel(s), at: Date.parse(postedAt(s)), figure, other: otherFigure(s, figure),
  };
}

/** `stories` xếp theo mức quan trọng. */
export const DigestButton = ({ stories }: { stories: Story[] }) => <Digest cards={stories.map(digestCard)} />;

type Row = { story: Story };
const NewsRow = ({ story }: Row) => (
  <span className="meta"><NewBadge at={postedAt(story)} /><span>{REGIONS[story.region]}</span><time dateTime={storyDay(story)}>{shortDay(story)}</time></span>
);

export const UpcomingRow = ({ story }: Row) => story.effective_on && (
  <span className="meta"><NewBadge at={postedAt(story)} /><time dateTime={story.effective_on}>{numericDay(story.effective_on)}</time><span>{countdown(story.effective_on)}</span></span>
);

export const TopicRow = ({ story }: Row) => (
  <span className="meta"><NewBadge at={postedAt(story)} /><span>{TOPICS[story.topic]}</span><span>{REGIONS[story.region]}</span></span>
);

type Panel = { id: string; title: string; stories: Story[]; more?: string; note?: string; row?: (props: Row) => ReactNode };

/** Bảng nhiều tiêu đề trong một ô cao. `row`: dòng phụ dưới mỗi tiêu đề. */
export function PanelTile({ id, title, stories, more, note, row: Meta = NewsRow }: Panel) {
  if (!stories.length) return null;
  return (
    <section className={`tile panel panel-${id}${stories.length > 2 ? "" : " short"}`} aria-labelledby={id}>
      <div className="panel-head">
        <h2 id={id}>{title}</h2>
        {more && <Link href={more} aria-label={`Tất cả tin ${title}`}>Tất cả</Link>}
        {note && <span className="muted">{note}</span>}
      </div>
      <ul>
        {stories.map((s) => (
          <li key={s.id}>
            <Link href={href(s)}><Title text={s.title} /></Link>
            <Meta story={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}
