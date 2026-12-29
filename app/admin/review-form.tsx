"use client";

import { startTransition, useActionState, useState, type SubmitEvent } from "react";
import { REGIONS, TOPICS, type Status, type Story } from "@/lib/news";
import { useReport } from "./bulk";
import { saveStory, type FormState } from "./actions";

const MOVES: Record<Status, [Status, string][]> = {
  draft: [["published", "Đăng tin"], ["archived", "Bỏ qua"]],
  published: [["draft", "Gỡ về nháp"], ["archived", "Lưu trữ"]],
  archived: [["draft", "Đưa về nháp"]],
};

const options = (o: Record<string, string>) =>
  Object.entries(o).map(([v, label]) => <option key={v} value={v}>{label}</option>);

/** Trình duyệt chưa hỗ trợ field-sizing thì dựa vào số dòng ước lượng này để không che chữ. */
const rows = (text: string) => Math.ceil(text.length / 32) + 1;

export function ReviewForm({ story }: { story: Story }) {
  const report = useReport();
  const [dirty, setDirty] = useState(false);
  const [state, action, pending] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await saveStory(prev, data);
    if (result.ok) setDirty(false);
    if (result.move) report(result);
    return result;
  }, {});

  // Tự gửi để React không xóa phần đang sửa khi lưu lỗi.
  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget, e.nativeEvent.submitter);
    startTransition(() => action(data));
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)} data-dirty={dirty || undefined} className="form">
      <input type="hidden" name="id" value={story.id} />
      <input type="hidden" name="from" value={story.status} />
      <details className="edit">
        <summary>Sửa nội dung và phân loại</summary>
        <div className="form">
          <label>Tiêu đề<textarea name="title" rows={rows(story.title)} defaultValue={story.title} /></label>
          <label>Tóm tắt<textarea name="summary" rows={rows(story.summary)} defaultValue={story.summary} /></label>
          <label>Vì sao quan trọng<textarea name="why_it_matters" rows={rows(story.why_it_matters)} defaultValue={story.why_it_matters} /></label>
          <div className="row">
            <label>Khu vực<select name="region" defaultValue={story.region}>{options(REGIONS)}</select></label>
            <label>Chủ đề<select name="topic" defaultValue={story.topic}>{options(TOPICS)}</select></label>
            <label>Ưu tiên
              <select name="priority" defaultValue={story.priority}>
                {options({ 1: "1 - Nổi bật", 2: "2 - Bình thường", 3: "3 - Phụ" })}
              </select>
            </label>
            <label>Mốc áp dụng (bỏ trống nếu không có)<input type="date" name="effective_on" min="2000-01-01" max="2099-12-31" defaultValue={story.effective_on ?? ""} /></label>
          </div>
          <button name="status" value={story.status} disabled={pending} className="button">Lưu thay đổi</button>
        </div>
      </details>
      <div className="row actions">
        {MOVES[story.status].map(([status, label]) => (
          <button key={status} name="status" value={status} disabled={pending} className={status === "published" ? "button primary" : "button"}>
            {label}
          </button>
        ))}
      </div>
      <p role="status" className={state.error ? "error" : "muted"}>{pending ? "Đang lưu…" : state.error ?? state.ok}</p>
    </form>
  );
}
