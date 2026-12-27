"use client";

import { startTransition, useActionState, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { moveDrafts, type FormState } from "./actions";

const boxes = (root: HTMLElement | null) => [...(root?.querySelectorAll<HTMLInputElement>('input[name="ids"]') ?? [])];

/** Bọc danh sách tin nháp: đếm ô đã chọn và duyệt cả loạt trong một lần gửi. */
export function BulkReview({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [warning, setWarning] = useState("");
  const [state, action, pending] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await moveDrafts(prev, data);
    if (result.ok) selectAll(false);
    return result;
  }, {});

  function recount() {
    setCount(boxes(root.current).filter((b) => b.checked).length);
    setWarning("");
  }

  function selectAll(on: boolean) {
    for (const b of boxes(root.current)) b.checked = on;
    recount();
  }

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Tin đang sửa dở mà đăng thì sẽ lên bản cũ và mất phần vừa sửa.
    const unsaved = boxes(root.current).filter((b) => b.checked && b.closest("article")?.querySelector("[data-dirty]"));
    if (unsaved.length) return setWarning(`${unsaved.length} tin đã chọn đang sửa dở. Hãy bấm Lưu thay đổi ở tin đó trước.`);
    const data = new FormData(e.currentTarget, e.nativeEvent.submitter);
    startTransition(() => action(data));
  }

  const message = pending ? "Đang lưu…" : warning || state.error || (count ? "" : state.ok);
  return (
    <div ref={root} onChange={recount}>
      {children}
      <form id="bulk" className="bulk" onSubmit={submit}>
        {message && <p role="status" className={!pending && (warning || state.error) ? "error" : "muted"}>{message}</p>}
        <div className="row">
          <button type="button" className="button" onClick={() => selectAll(!count)} disabled={pending}>
            {count ? "Bỏ chọn" : "Chọn tất cả"}
          </button>
          <button name="status" value="archived" className="button" disabled={pending || !count}>Bỏ qua</button>
          <button name="status" value="published" className="button primary" disabled={pending || !count}>
            {count ? `Đăng ${count} tin` : "Đăng"}
          </button>
        </div>
      </form>
    </div>
  );
}
