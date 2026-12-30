import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { StoryMeta } from "@/components/story-card";
import { Title } from "@/components/title";
import { formatDay, isStatus, numericDay, STATUSES, STORY_COLUMNS, storyDay, type Status, type Story } from "@/lib/news";
import { logout } from "./actions";
import { ReviewDesk } from "./bulk";
import { ReviewForm } from "./review-form";
import { Verdict, type Review } from "./verdict";

export const metadata: Metadata = { title: "Duyệt tin", robots: { index: false } };

const LIMIT = 50;

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const supabase = await requireAdmin();
  const { trang_thai } = await searchParams;
  const status: Status = isStatus(trang_thai) ? trang_thai : "draft";

  const [list, run] = await Promise.all([
    supabase
      .from("stories")
      .select(`${STORY_COLUMNS},reviews(verdict,note,changes,created_at)`, { count: "exact" })
      .eq("status", status)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(LIMIT)
      .order("created_at", { referencedTable: "reviews", ascending: false })
      .limit(1, { referencedTable: "reviews" })
      .overrideTypes<(Story & { reviews: Review[] })[], { merge: false }>(),
    supabase
      .from("runs")
      .select("started_at,status,stories_added,duplicates_skipped")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (list.error) throw new Error(`Không đọc được tin: ${list.error.message}`);
  const total = list.count ?? list.data.length;

  const cards = list.data.map((s) => (
        <article key={s.id} className="card">
          {status === "draft" && (
            <label className="pick"><input type="checkbox" name="ids" value={s.id} form="bulk" />Chọn tin này</label>
          )}
          <StoryMeta story={s} day={formatDay(storyDay(s))} />
          <h2><Title text={s.title} /></h2>
          <p className="teaser">{s.summary}</p>
          {s.effective_on && <p>Mốc áp dụng: <strong>{numericDay(s.effective_on)}</strong></p>}
          {s.reviews.map((r) => <Verdict key={r.created_at} review={r} />)}
          <details className="full">
            <summary>Đọc đầy đủ và {s.articles.length} nguồn</summary>
            <p>{s.summary}</p>
            <h3>Vì sao quan trọng</h3>
            <p>{s.why_it_matters}</p>
            <h3>Nguồn để đối chiếu</h3>
            <ul className="sources">
              {s.articles.map((a) => (
                <li key={a.id}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.sources?.name}: {a.title}</a></li>
              ))}
            </ul>
          </details>
          <ReviewForm story={s} />
        </article>
      ));

  return (
    <main className="admin">
      <div className="row between">
        <h1>Duyệt tin</h1>
        <form action={logout}><button className="button">Đăng xuất</button></form>
      </div>
      <p className="muted">
        {run.data
          ? `Lần tìm tin gần nhất: ${new Date(run.data.started_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}, ${run.data.stories_added} tin mới, ${run.data.duplicates_skipped} tin trùng.`
          : run.error ? "Không đọc được nhật ký chạy." : "Chưa có lần chạy nào."}
      </p>
      <nav className="tabs" aria-label="Trạng thái">
        {(Object.keys(STATUSES) as Status[]).map((s) => (
          <Link key={s} href={`/admin?trang_thai=${s}`} aria-current={s === status ? "page" : undefined} data-status={s}>
            {STATUSES[s]}
          </Link>
        ))}
      </nav>
      <p>{total} tin{total > LIMIT && `, đang hiện ${LIMIT} tin mới nhất`}</p>
      <ReviewDesk key={status} status={status} empty={!cards.length}>{cards}</ReviewDesk>
    </main>
  );
}
