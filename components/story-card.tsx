import Image from "next/image";
import Link from "next/link";
import { Digest } from "@/components/digest";
import { MoleculeCanvas } from "@/components/molecule-canvas";
import { NewBadge } from "@/components/new-badge";
import type { DigestCard } from "@/lib/digest";
import { figureImage, figureOf, type Figure } from "@/lib/figures";
import { formatDay, REGIONS, sourceNames, storyDay, TOP_PRIORITY, TOPICS, type Story } from "@/lib/news";

export function StoryMeta({ story, day, source, badge }: { story: Story; day?: string; source?: string; badge?: boolean }) {
  return (
    <p className="meta">
      {badge && <NewBadge at={postedAt(story)} />}
      {story.priority === TOP_PRIORITY && <strong className="top">Nổi bật</strong>}
      <span>{REGIONS[story.region]}</span>
      {story.topic === "recall_safety" ? <strong className="warn">{TOPICS[story.topic]}</strong> : <span>{TOPICS[story.topic]}</span>}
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

const TileTitle = ({ story }: { story: Story }) => <h2><Link href={href(story)}>{story.title}</Link></h2>;

/** Ô lớn đầu lưới, có hình 3D chuyển động. Ảnh chụp sẵn nằm dưới cho lúc chờ và cho máy không có WebGL. */
export function LeadTile({ story }: { story: Story }) {
  const figure = figureOf(story);
  return (
    <article className="tile lead-tile stage" data-topic={story.topic} data-figure={figure}>
      <div className="art">
        <Image src={figureImage(figure, story.slug)} alt="" width={480} height={360} unoptimized loading="eager" />
        <MoleculeCanvas view="tile" />
      </div>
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
      <div className="art"><Image src={figureImage(figure, story.slug)} alt="" width={480} height={360} unoptimized /></div>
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
  const other = figureOf(s, figure);
  return {
    slug: s.slug, title: s.title, why: s.why_it_matters, topic: s.topic, topicName: TOPICS[s.topic], region: REGIONS[s.region],
    day: shortDay(s), source: sourceLabel(s), at: Date.parse(postedAt(s)),
    figure, image: figureImage(figure, s.slug), other: { figure: other, image: figureImage(other, s.slug) },
  };
}

/** `stories` xếp theo mức quan trọng. */
export const DigestButton = ({ stories }: { stories: Story[] }) => <Digest cards={stories.map(digestCard)} />;

/** Bảng nhiều tiêu đề trong một ô cao. */
export function PanelTile({ id, title, stories, more }: { id: string; title: string; stories: Story[]; more?: string }) {
  if (!stories.length) return null;
  return (
    <section className={`tile panel panel-${id}${stories.length > 2 ? "" : " short"}`} aria-labelledby={id}>
      <div className="panel-head">
        <h2 id={id}>{title}</h2>
        {more && <Link href={more}>Xem tất cả</Link>}
      </div>
      <ul>
        {stories.map((s) => (
          <li key={s.id}>
            <Link href={href(s)}>{s.title}</Link>
            <span className="meta"><NewBadge at={postedAt(s)} /><span>{REGIONS[s.region]}</span><time dateTime={storyDay(s)}>{shortDay(s)}</time></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
