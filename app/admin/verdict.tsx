import { formatDay, numericDay, REGIONS, TOPICS } from "@/lib/news";

type Change = { field: string; from: string; to: string };
/** Một lần agent duyệt tin (/duyet-tin) xem tin, lấy từ bảng `reviews`. */
export type Review = { verdict: "published" | "held"; note: string; changes: Change[]; created_at: string };

const LABELS: Record<string, string> = {
  title: "Tiêu đề", summary: "Tóm tắt", why_it_matters: "Vì sao quan trọng", news_date: "Ngày", effective_on: "Mốc áp dụng",
  region: "Khu vực", topic: "Chủ đề", priority: "Ưu tiên", organizations: "Đơn vị", articles: "Nguồn",
};
const NAMES: Record<string, string> = { ...REGIONS, ...TOPICS };

const read = (field: string, value: string) =>
  field === "news_date" ? formatDay(value)
    : field === "effective_on" ? numericDay(value)
    : ["region", "topic"].includes(field) ? NAMES[value] ?? value
    : value;

/** Agent đã đăng hay giữ lại tin, vì sao, và đã sửa những gì. */
export function Verdict({ review: { verdict, note, changes, created_at } }: { review: Review }) {
  const at = new Date(created_at).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
  });
  return (
    <section className="verdict">
      <h3 data-status={verdict === "held" ? "draft" : "published"}>
        {verdict === "held" ? "Agent giữ lại" : "Agent đã đăng"} <time dateTime={created_at}>{at}</time>
      </h3>
      <p>{note}</p>
      {changes.length > 0 && (
        <details>
          <summary>Agent đã sửa {changes.length} chỗ</summary>
          <ul>
            {changes.map(({ field, from, to }, i) => (
              <li key={i}>
                <strong>{LABELS[field] ?? field}</strong>
                {from && <p>{to ? "Trước" : "Bỏ"}: {read(field, from)}</p>}
                {to && <p>{from ? "Sau" : "Thêm"}: {read(field, to)}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
