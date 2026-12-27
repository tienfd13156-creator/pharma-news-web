"use client";

import { useActionState } from "react";
import { REGIONS, STATUSES, TOPICS, type Status, type Story } from "@/lib/news";
import { saveStory } from "./actions";

const NEXT: Record<Status, [Status, string][]> = {
  draft: [["published", "Lưu và đăng"], ["draft", "Lưu nháp"], ["archived", "Bỏ qua"]],
  published: [["published", "Lưu"], ["draft", "Gỡ về nháp"], ["archived", "Lưu trữ"]],
  archived: [["draft", "Đưa về nháp"]],
};

const options = (o: Record<string, string>) =>
  Object.entries(o).map(([v, label]) => <option key={v} value={v}>{label}</option>);

export function ReviewForm({ story }: { story: Story }) {
  const [state, action, pending] = useActionState(saveStory, {});
  return (
    <form action={action} className="form">
      <input type="hidden" name="id" value={story.id} />
      <label>Tiêu đề<input name="title" defaultValue={story.title} required /></label>
      <label>Tóm tắt<textarea name="summary" rows={4} defaultValue={story.summary} required /></label>
      <label>Vì sao quan trọng<textarea name="why_it_matters" rows={2} defaultValue={story.why_it_matters} required /></label>
      <div className="row">
        <label>Khu vực<select name="region" defaultValue={story.region}>{options(REGIONS)}</select></label>
        <label>Chủ đề<select name="topic" defaultValue={story.topic}>{options(TOPICS)}</select></label>
        <label>Ưu tiên
          <select name="priority" defaultValue={story.priority}>
            {options({ 1: "1 - Nổi bật", 2: "2 - Bình thường", 3: "3 - Phụ" })}
          </select>
        </label>
      </div>
      <div className="row">
        {NEXT[story.status].map(([status, label], i) => (
          <button key={status + label} name="status" value={status} disabled={pending} className={i ? "button" : "button primary"}>
            {label}
          </button>
        ))}
        <span role="status" className={state.error ? "error" : "muted"}>
          {pending ? `Đang lưu…` : state.error ?? state.ok}
        </span>
      </div>
      <p className="muted small">Trạng thái hiện tại: {STATUSES[story.status]}</p>
    </form>
  );
}
