import Link from "next/link";
import { numericDay } from "@/lib/news";
import { POLICY_DAY, SITE } from "@/lib/site";

/** Khung chung của các trang điều khoản, bảo mật, cookies. */
export function Policy({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="policy">
      <Link className="back" href="/">Tất cả tin</Link>
      <h1>{title}</h1>
      <p className="muted">Cập nhật ngày <time dateTime={POLICY_DAY}>{numericDay(POLICY_DAY)}</time></p>
      {children}
      {SITE.email && (
        <>
          <h2>Liên hệ</h2>
          <p>Báo tin sai, yêu cầu gỡ nội dung hoặc hỏi về dữ liệu cá nhân: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
        </>
      )}
    </main>
  );
}
