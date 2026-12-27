import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Listen } from "@/components/listen";
import { StoryMeta } from "@/components/story-card";
import { formatDay, speechText, storyDay } from "@/lib/news";
import { getStory } from "@/lib/stories";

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
  return (
    <main className="story">
      <Link href="/">Tất cả tin</Link>
      <article>
        <StoryMeta story={s} />
        <h1>{s.title}</h1>
        <p className="muted">{formatDay(storyDay(s))}</p>
        <Listen texts={[speechText(s)]} label="Nghe tin này" />
        <p className="lead">{s.summary}</p>
        <h2>Vì sao quan trọng</h2>
        <p>{s.why_it_matters}</p>
        {s.organizations.length > 0 && (<><h2>Đơn vị liên quan</h2><p>{s.organizations.join(", ")}</p></>)}
        <h2>Nguồn gốc</h2>
        <ul className="sources">
          {s.articles.map((a) => (
            <li key={a.id}>
              <a href={a.url} target="_blank" rel="noopener noreferrer">{a.title}</a>
              <span className="muted small"> {a.sources?.name}{a.published_on && `, ${a.published_on.split("-").reverse().join("/")}`}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">Bản tóm tắt do AI soạn. Hãy đối chiếu nguồn gốc trước khi dùng cho công việc.</p>
      </article>
    </main>
  );
}
