import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PanelTile, TopicRow } from "@/components/story-card";
import { byEffectiveDay, countdown, numericDay } from "@/lib/news";
import { upcomingStories } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Sắp có hiệu lực",
  description: "Các văn bản ngành dược sắp tới ngày áp dụng, xếp theo ngày.",
};

export default async function UpcomingPage() {
  await connection(); // "còn bao nhiêu ngày" phải tính lúc mở trang, không phải lúc build
  const days = byEffectiveDay(await upcomingStories());
  return (
    <main className="dates">
      <Link className="back" href="/">Tất cả tin</Link>
      <h1>Sắp có hiệu lực</h1>
      <p className="muted">Văn bản đã ban hành, xếp theo ngày bắt đầu áp dụng. Hãy đối chiếu ngày với nguồn gốc trong từng tin.</p>
      {days.map(([day, stories]) => (
        <PanelTile key={day} id={`ngay-${day}`} title={numericDay(day)} note={countdown(day)} stories={stories} row={TopicRow} />
      ))}
      {!days.length && <p>Chưa có văn bản nào sắp tới ngày áp dụng.</p>}
    </main>
  );
}
