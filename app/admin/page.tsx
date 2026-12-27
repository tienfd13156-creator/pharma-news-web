import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { formatDay, isStatus, STATUSES, STORY_COLUMNS, storyDay, type Status, type Story } from "@/lib/news";
import { logout } from "./actions";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "Duyệt tin", robots: { index: false } };

const LIMIT = 50;

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const supabase = await requireAdmin();
  const { trang_thai } = await searchParams;
  const status: Status = isStatus(trang_thai) ? trang_thai : "draft";

  const [list, run] = await Promise.all([
    supabase
      .from("stories")
      .select(STORY_COLUMNS, { count: "exact" })
      .eq("status", status)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(LIMIT)
      .overrideTypes<Story[], { merge: false }>(),
    supabase
      .from("runs")
      .select("started_at,status,stories_added,duplicates_skipped")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (list.error) throw new Error(`Không đọc được tin: ${list.error.message}`);
  const total = list.count ?? list.data.length;

  return (
    <main>
      <div className="row between">
        <h1>Duyệt tin</h1>
        <form action={logout}><button className="button">Đăng xuất</button></form>
      </div>
      <p className="muted">
        {run.data
          ? `Lần chạy gần nhất: ${new Date(run.data.started_at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}, ${run.data.stories_added} tin mới, ${run.data.duplicates_skipped} tin trùng.`
          : run.error ? "Không đọc được nhật ký chạy." : "Chưa có lần chạy nào."}
      </p>
      <nav className="chips" aria-label="Trạng thái">
        {(Object.keys(STATUSES) as Status[]).map((s) => (
          <Link key={s} href={`/admin?trang_thai=${s}`} className="chip" aria-current={s === status ? "page" : undefined}>
            {STATUSES[s]}
          </Link>
        ))}
      </nav>
      <p>{total} tin{total > LIMIT && `, đang hiện ${LIMIT} tin mới nhất`}</p>
      {list.data.map((s) => (
        <article key={s.id} className="card">
          <p className="meta">{formatDay(storyDay(s))}</p>
          <ReviewForm story={s} />
          <ul className="sources">
            {s.articles.map((a) => (
              <li key={a.id}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.sources?.name}: {a.title}</a></li>
            ))}
          </ul>
        </article>
      ))}
    </main>
  );
}
