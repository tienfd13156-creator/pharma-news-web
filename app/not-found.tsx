import Link from "next/link";

export default function NotFound() {
  return (
    <main className="empty">
      <h1>Không tìm thấy tin</h1>
      <p>Tin có thể đã được gỡ hoặc đường dẫn không đúng.</p>
      <Link className="button" href="/">Xem tất cả tin</Link>
    </main>
  );
}
