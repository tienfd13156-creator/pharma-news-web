import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Specimen } from "@/components/specimen";
import { StoryMeta, StoryTiles } from "@/components/story-card";
import { Title } from "@/components/title";
import { figureOf } from "@/lib/figures";
import { countdown, formatDay, numericDay, storyDay, today } from "@/lib/news";
import { getStory, relatedStories } from "@/lib/stories";

async function load(params: PageProps<"/tin/[slug]">["params"]) {
  const { slug } = await params;
  let decoded: string;
  try { decoded = decodeURIComponent(slug); } catch { notFound(); }
  return (await getStory(decoded)) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/tin/[slug]">): Promise<Metadata> {
  const s = await load(params);
  return {
    title: s.title,
    description: s.summary.slice(0, 160),
    openGraph: { title: s.title, description: s.summary.slice(0, 160), type: "article", locale: "vi_VN" },
  };
}

export default async function StoryPage({ params }: PageProps<"/tin/[slug]">) {
  const s = await load(params);
  const related = await relatedStories(s);
  return (
    <main className="story">
      <Link className="back" href="/">Tất cả tin</Link>
      <Specimen figure={figureOf(s)} />
      <article>
        <h1><Title text={s.title} /></h1>
        <StoryMeta story={s} day={formatDay(storyDay(s))} />
        <section className="why">
          <h2>Vì sao quan trọng</h2>
          <p>{s.why_it_matters}</p>
        </section>
        <p className="lead">{s.summary}</p>
        <p className="muted small">Bản tóm tắt do AI soạn. Hãy đối chiếu nguồn gốc trước khi dùng cho công việc.</p>
      </article>
      <div className="facts">
        {s.effective_on && (
          <section>
            <h2>Mốc áp dụng</h2>
            <p><time dateTime={s.effective_on}>{numericDay(s.effective_on)}</time>{s.effective_on >= today() && `, ${countdown(s.effective_on)}`}</p>
          </section>
        )}
        {s.organizations.length > 0 && <section><h2>Đơn vị liên quan</h2>{s.organizations.map((o) => <p key={o}>{o}</p>)}</section>}
        <section>
          <h2>Nguồn gốc</h2>
          <ul className="sources">
            {s.articles.map((a) => (
              <li key={a.id}>
                <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a>
                <span className="muted small">{a.sources?.name}{a.published_on && `, ${numericDay(a.published_on)}`}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {related.length > 0 && (
        <section className="related" aria-labelledby="related">
          <h2 id="related">Tin liên quan</h2>
          <div className="grid"><StoryTiles stories={related} after={s} /></div>
        </section>
      )}
    </main>
  );
}
