import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listen } from "@/components/listen";
import { MoleculeCanvas } from "@/components/molecule-canvas";
import { Specimen } from "@/components/specimen";
import { StoryMeta, StoryTiles } from "@/components/story-card";
import { figureOf } from "@/lib/figures";
import { formatDay, speechText, storyDay } from "@/lib/news";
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
  const figure = figureOf(s);
  const related = await relatedStories(s);
  return (
    <main className="home stage story" data-figure={figure}>
      <MoleculeCanvas view="corner" />
      <div className="story-top">
        <Link className="back" href="/">Tất cả tin</Link>
        <Specimen figure={figure} />
      </div>
      <article>
        <h1>{s.title}</h1>
        <StoryMeta story={s} day={formatDay(storyDay(s))} />
        <section className="card why">
          <h2>Vì sao quan trọng</h2>
          <p>{s.why_it_matters}</p>
        </section>
        <Listen texts={[speechText(s)]} label="Nghe tin này" />
        <p className="lead">{s.summary}</p>
        {s.organizations.length > 0 && (<><h2>Đơn vị liên quan</h2><p>{s.organizations.join(", ")}</p></>)}
        <h2>Nguồn gốc</h2>
        <ul className="card list sources">
          {s.articles.map((a) => (
            <li key={a.id}>
              <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a>
              <span className="muted small">{a.sources?.name}{a.published_on && `, ${a.published_on.split("-").reverse().join("/")}`}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">Bản tóm tắt do AI soạn. Hãy đối chiếu nguồn gốc trước khi dùng cho công việc.</p>
      </article>
      {related.length > 0 && (
        <section className="related" aria-labelledby="related">
          <h2 id="related">Tin liên quan</h2>
          <div className="grid"><StoryTiles stories={related} after={s} /></div>
        </section>
      )}
    </main>
  );
}
