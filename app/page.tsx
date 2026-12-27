import Link from "next/link";
import { Listen } from "@/components/listen";
import { StoryCard } from "@/components/story-card";
import { filterHref, formatDay, groupByDay, parseFilters, REGIONS, speechText, TOPICS, type Region, type Topic } from "@/lib/news";
import { listStories } from "@/lib/stories";

export default async function Home({ searchParams }: PageProps<"/">) {
  const f = parseFilters(await searchParams);
  const { stories, hasNext } = await listStories(f);
  const filtered = Boolean(f.region || f.topic || f.q);

  return (
    <main>
      <h1>Tin ngành dược</h1>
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
      <nav className="chips" aria-label="Chủ đề">
        {(Object.keys(TOPICS) as Topic[]).map((t) => (
          <Link
            key={t}
            className="chip"
            href={filterHref({ region: f.region, q: f.q, topic: f.topic === t ? undefined : t })}
            aria-current={f.topic === t ? "page" : undefined}
          >
            {TOPICS[t]}
          </Link>
        ))}
      </nav>

      {stories.length === 0 && (
        <div className="empty">
          {filtered || f.page > 1 ? (
            <><p>Không có tin nào khớp.</p><Link href="/">Xem tất cả tin</Link></>
          ) : (
            <p>Chưa có tin nào được đăng.</p>
          )}
        </div>
      )}

      {groupByDay(stories).map(([day, items]) => (
        <section key={day}>
          <div className="row between day">
            <h2>{formatDay(day)}</h2>
            <Listen key={items.map((s) => s.id).join()} texts={items.map(speechText)} label={`Nghe ${items.length} tin`} />
          </div>
          {items.map((s) => <StoryCard key={s.id} story={s} />)}
        </section>
      ))}

      {(f.page > 1 || hasNext) && (
        <nav className="row between pager" aria-label="Phân trang">
          {f.page > 1 ? <Link href={filterHref({ ...f, page: f.page - 1 })}>Tin mới hơn</Link> : <span />}
          {hasNext && <Link href={filterHref({ ...f, page: f.page + 1 })}>Tin cũ hơn</Link>}
        </nav>
      )}
    </main>
  );
}
