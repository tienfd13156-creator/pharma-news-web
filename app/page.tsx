import Link from "next/link";
import { DigestButton, LeadTile, PanelTile, StoryTiles, UpcomingRow } from "@/components/story-card";
import { filterHref, parseFilters, REGIONS, TOPICS, type Filters, type Region, type Story, type Topic } from "@/lib/news";
import { homeStories, listStories } from "@/lib/stories";

/** Đủ dư để chọn 7 tin, ưu tiên tin mới. */
const DIGEST_POOL = 20;

async function load(f: Filters, home: boolean) {
  if (home) return homeStories();
  const { stories: [lead, ...feed], hasNext } = await listStories(f);
  return { lead, feed, hasNext, tops: [], recalls: [], upcoming: [] };
}

/** Tin nổi bật trước, kể cả tin nổi bật nằm ở bảng mốc áp dụng; mỗi tin một lần. */
const digestPool = (stories: Story[]) => [...new Map(stories.map((s) => [s.id, s])).values()].sort((a, b) => a.priority - b.priority).slice(0, DIGEST_POOL);

export default async function Home({ searchParams }: PageProps<"/">) {
  const f = parseFilters(await searchParams);
  const filtered = Boolean(f.region || f.topic || f.q);
  const home = !filtered && f.page === 1;
  const { lead, tops, recalls, upcoming, feed, hasNext } = await load(f, home);

  return (
    <main>
      <div className="bar">
        <h1>Tin ngành dược</h1>
        <form className="search" role="search" action="/">
          {f.region && <input type="hidden" name="khu_vuc" value={f.region} />}
          {f.topic && <input type="hidden" name="chu_de" value={f.topic} />}
          <input key={f.q} name="q" type="search" defaultValue={f.q} placeholder="Tìm trong tiêu đề và tóm tắt" aria-label="Tìm tin" />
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
        {home && lead && <DigestButton stories={digestPool([lead, ...tops, ...recalls, ...upcoming, ...feed])} />}
      </div>

      {lead ? (
        <div className="grid">
          <LeadTile story={lead} />
          <PanelTile id="tops" title="Nổi bật" stories={tops} />
          <PanelTile id="upcoming" title="Sắp có hiệu lực" stories={upcoming} more="/hieu-luc" row={UpcomingRow} />
          <PanelTile id="recalls" title={TOPICS.recall_safety} stories={recalls} more={filterHref({ topic: "recall_safety" })} />
          <StoryTiles stories={feed} after={lead} />
        </div>
      ) : (
        <div className="empty">
          {home ? <p>Chưa có tin nào được đăng.</p> : <><p>Không có tin nào khớp.</p><Link className="button" href="/">Xem tất cả tin</Link></>}
        </div>
      )}

      {(f.page > 1 || hasNext) && (
        <nav className="row between pager" aria-label="Phân trang">
          {f.page > 1 ? <Link className="button" href={filterHref({ ...f, page: f.page - 1 })}>Tin mới hơn</Link> : <span />}
          {hasNext && <Link className="button" href={filterHref({ ...f, page: f.page + 1 })}>Tin cũ hơn</Link>}
        </nav>
      )}
    </main>
  );
}
