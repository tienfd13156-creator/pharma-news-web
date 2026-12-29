import Link from "next/link";
import { Listen } from "@/components/listen";
import { MoleculeCanvas } from "@/components/molecule-canvas";
import { Specimen } from "@/components/specimen";
import { StoryList } from "@/components/story-card";
import { filterHref, formatDay, groupByDay, parseFilters, REGIONS, speechText, TOPICS, type Filters, type Region, type Story, type Topic } from "@/lib/news";
import { figureOf, type Figure } from "@/lib/figures";
import { homeStories, listStories } from "@/lib/stories";

const LEAD = "Tóm tắt tin dược Việt Nam và thế giới mỗi ngày, luôn kèm nguồn gốc.";

type StageProps = { id: "top" | Region; title: string; stories: Story[]; figure?: Figure; href?: string };

/** Mục Nổi bật không có `figure` vì hình của nó đã nằm ở đầu trang. */
function Stage({ id, title, stories, figure, href }: StageProps) {
  return (
    <section className={figure ? "stage region" : "stage"} aria-labelledby={id}>
      <header className="stage-head">
        <h2 id={id}>{title}</h2>
        {stories.length > 0 && <Listen texts={stories.map(speechText)} label={`Nghe ${stories.length} tin`} />}
      </header>
      {figure && <Specimen figure={figure} />}
      {stories.length ? (
        <StoryList stories={stories} showDay hideRegion={id !== "top"} hideTop={id === "top"}>
          {href && <Link className="more" href={href}>Xem tất cả tin {title}</Link>}
        </StoryList>
      ) : <p className="card muted">Chưa có tin nào được đăng.</p>}
    </section>
  );
}

function Results({ f, filtered, stories, hasNext }: { f: Filters; filtered: boolean; stories: Story[]; hasNext: boolean }) {
  return (
    <div className="results">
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
    </div>
  );
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const f = parseFilters(await searchParams);
  const filtered = Boolean(f.region || f.topic || f.q);
  const home = !filtered && f.page === 1;
  const front = home ? await homeStories() : undefined;
  const results = home ? undefined : await listStories(f);

  // Hình 3D lấy theo tin đầu của từng mục.
  const figures: Figure[] = [];
  for (const [first] of front ? [front.top, front.vietnam, front.world] : [results?.stories ?? []]) {
    figures.push(first ? figureOf(first, figures.at(-1)) : "aspirin");
  }

  return (
    <main className="news">
      <MoleculeCanvas />
      <header className="hero">
        <h1>Tin ngành dược</h1>
        {home && <p className="lead">{LEAD}</p>}
        {/* Khung bọc để trên màn hình rộng hình chỉ đi theo tới hết mục đầu. */}
        <div className="slot"><Specimen figure={figures[0]} /></div>
      </header>
      <div className="finder">
        <div className="controls">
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
        </div>
        {/* Màn hình rộng thì CSS cho bảng luôn mở, thành cột bên trái. key: đổi bộ lọc thì bảng tự đóng lại. */}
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
      {results && <Results f={f} filtered={filtered} {...results} />}
      {front && (
        <>
          <Stage id="top" title="Nổi bật" stories={front.top} />
          <Stage id="vietnam" title={REGIONS.vietnam} stories={front.vietnam} figure={figures[1]} href={filterHref({ region: "vietnam" })} />
          <Stage id="world" title={REGIONS.world} stories={front.world} figure={figures[2]} href={filterHref({ region: "world" })} />
        </>
      )}
    </main>
  );
}
