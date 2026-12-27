"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="empty">
      <h1>Chưa tải được tin</h1>
      <p>Kết nối tới kho tin đang gặp lỗi. Hãy thử lại sau ít phút.</p>
      <button className="button primary" onClick={reset}>Thử lại</button>
    </main>
  );
}
