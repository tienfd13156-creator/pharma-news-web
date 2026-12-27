import type { CSSProperties } from "react";
import Link from "next/link";
import { Listen } from "@/components/listen";
import { MoleculeCanvas } from "@/components/molecule-canvas";
import { Specimen } from "@/components/specimen";
import { StoryList } from "@/components/story-card";
import { filterHref, formatDay, groupByDay, parseFilters, REGIONS, speechText, TOPICS, type Filters, type Region, type Story, type Topic } from "@/lib/news";
import { figureOf, type Figure } from "@/lib/figures";
import { homeStories, listStories } from "@/lib/stories";

const LEAD = "Tóm tắt tin dược Việt Nam và thế giới mỗi ngày, luôn kèm nguồn gốc.";

function Stage({ id, figure, title, stories, href }: { id: "top" | Region; figure: Figure; title: string; stories: Story[]; href?: string }) {
  return (
    <section className="stage" data-figure={figure} aria-labelledby={id}>
      <header className="stage-head">
        <Specimen figure={figure} />
        <div className="row between">
          <h2 id={id}>{title}</h2>
          {stories.length > 0 && <Listen texts={stories.map(speechText)} label={`Nghe ${stories.length} tin`} />}
        </div>
      </header>
      {stories.length ? <StoryList stories={stories} showDay hideRegion={id !== "top"} /> : <p className="card muted">Chưa có tin nào được đăng.</p>}
      {href && stories.length > 0 && <Link className="button more" href={href}>Xem tất cả tin {title}</Link>}
    </section>
  );
}

async function Stages() {
  const { top, vietnam, world } = await homeStories();
  const figures: Figure[] = [];
  for (const [first] of [top, vietnam, world]) figures.push(first ? figureOf(first, figures.at(-1)) : "aspirin");
  return (
    <>
      <Stage id="top" figure={figures[0]} title="Nổi bật" stories={top} />
      <Stage id="vietnam" figure={figures[1]} title={REGIONS.vietnam} stories={vietnam} href={filterHref({ region: "vietnam" })} />
      <Stage id="world" figure={figures[2]} title={REGIONS.world} stories={world} href={filterHref({ region: "world" })} />
    </>
  );
}

function Results({ f, filtered, stories, hasNext }: { f: Filters; filtered: boolean; stories: Story[]; hasNext: boolean }) {
  return (
    <>
      {stories.length === 0 && (
        <div className="empty">
          {filtered || f.page > 1 ? (
            <><p>Không có tin nào khớp.</p><Link className="button" href="/">Xem tất cả tin</Link></>
          ) : (
            <p>Chưa có tin nào được đăng.</p>
          )}
        </div>
      )}

      {groupByDay(stories).map(([day, items], i) => (
        <section key={day}>
          <div className="row between day">
            <h2>{formatDay(day)}</h2>
            <Listen key={items.map((s) => s.id).join()} texts={items.map(speechText)} label={`Nghe ${items.length} tin`} />
          </div>
          <StoryList stories={items} lead={i === 0 && f.page === 1} hideRegion={Boolean(f.region)} />
        </section>
      ))}

      {(f.page > 1 || hasNext) && (
        <nav className="row between pager" aria-label="Phân trang">
          {f.page > 1 ? <Link className="button" href={filterHref({ ...f, page: f.page - 1 })}>Tin mới hơn</Link> : <span />}
          {hasNext && <Link className="button" href={filterHref({ ...f, page: f.page + 1 })}>Tin cũ hơn</Link>}
        </nav>
      )}
    </>
  );
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const f = parseFilters(await searchParams);
  const filtered = Boolean(f.region || f.topic || f.q);
  const home = !filtered && f.page === 1;
  const results = home ? undefined : await listStories(f);

  return (
    <main className={home ? "home" : "home stage"} data-figure={results && (results.stories.length ? figureOf(results.stories[0]) : "aspirin")}>
      <MoleculeCanvas corner={Boolean(results)} />
      <div className={home ? "hero" : "hero small-hero"}>
      <h1>{home ? "Tin ngành dược".split(" ").map((w, i) => <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>) : "Tin ngành dược"}</h1>
      {home && <p className="lead">{LEAD}</p>}
      <form className="search" role="search" action="/">
        {f.region && <input type="hidden" name="khu_vuc" value={f.region} />}
        {f.topic && <input type="hidden" name="chu_de" value={f.topic} />}
        <input name="q" type="search" defaultValue={f.q} placeholder="Tìm trong tiêu đề và tóm tắt" aria-label="Tìm tin" />
        <button className="button">Tìm</button>
      </form>
      <nav className="tabs" aria-label="Khu vực">
        <Link href={filterHref({ topic: f.topic, q: f.q })} aria-current={f.region ? undefined : "page"}>Tất cả</Link>
        {(Object.keys(REGIONS) as Region[]).map((r) => (
          <Link key={r} href={filterHref({ topic: f.topic, q: f.q, region: r })} aria-current={f.region === r ? "page" : undefined}>
            {REGIONS[r]}
          </Link>
        ))}
      </nav>
      {/* key: đổi bộ lọc thì bảng tự đóng lại */}
      <details key={filterHref(f)} className="topics">
        <summary><span className="muted">Chủ đề</span> {f.topic ? TOPICS[f.topic] : "Tất cả"}</summary>
        <nav aria-label="Chủ đề">
          <Link href={filterHref({ region: f.region, q: f.q })} aria-current={f.topic ? undefined : "page"}>Tất cả</Link>
          {(Object.keys(TOPICS) as Topic[]).map((t) => (
            <Link key={t} href={filterHref({ region: f.region, q: f.q, topic: t })} aria-current={f.topic === t ? "page" : undefined}>
              {TOPICS[t]}
            </Link>
          ))}
        </nav>
      </details>
      </div>
      {results ? <Results f={f} filtered={filtered} {...results} /> : <Stages />}
    </main>
  );
}
