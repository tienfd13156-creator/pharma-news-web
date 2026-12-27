"use client";

import { createContext, startTransition, useContext, useRef, useState, useTransition, type ReactNode, type SubmitEvent } from "react";
import type { Status } from "@/lib/news";
import { moveDrafts, undoMove, type FormState } from "./actions";

const boxes = (root: HTMLElement | null) => [...(root?.querySelectorAll<HTMLInputElement>('input[name="ids"]') ?? [])];

const Report = createContext<(result: FormState) => void>(() => {});
/** Thẻ tin báo kết quả lên đây, vì đổi trạng thái xong thì thẻ biến mất khỏi danh sách. */
export const useReport = () => useContext(Report);

/** Bọc danh sách tin: duyệt cả loạt tin nháp, báo kết quả và cho hoàn tác lần đổi trạng thái gần nhất. */
export function ReviewDesk({ status, empty, children }: { status: Status; empty: boolean; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const [result, setResult] = useState<FormState>({});
  const [pending, start] = useTransition();
  const { move } = result;
  const bulk = status === "draft" && !empty;

  const recount = () => setCount(boxes(root.current).filter((b) => b.checked).length);

  function selectAll(on: boolean) {
    for (const b of boxes(root.current)) b.checked = on;
    recount();
  }

  // Lỗi thì giữ lại nút Hoàn tác của lần trước.
  function report(next: FormState) {
    setResult((prev) => (next.error ? { error: next.error, move: prev.move } : next));
    for (const b of boxes(root.current)) if (next.move?.ids.includes(b.value)) b.checked = false;
    recount();
  }

  const run = (job: () => Promise<FormState>) =>
    start(async () => {
      const next = await job();
      startTransition(() => report(next));
    });

  function submit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    // Tin đang sửa dở mà đăng thì sẽ lên bản cũ và mất phần vừa sửa.
    const unsaved = boxes(root.current).filter((b) => b.checked && b.closest("article")?.querySelector("[data-dirty]"));
    if (unsaved.length) return report({ error: `${unsaved.length} tin đã chọn đang sửa dở. Hãy bấm Lưu thay đổi ở tin đó trước.` });
    const data = new FormData(e.currentTarget, e.nativeEvent.submitter);
    run(() => moveDrafts({}, data));
  }

  function changed(e: { target: EventTarget }) {
    if (!(e.target instanceof HTMLInputElement) || e.target.name !== "ids") return;
    recount();
    setResult((prev) => (prev.error ? { move: prev.move } : prev));
  }

  const message = pending ? "Đang lưu…" : result.error || result.ok;
  return (
    <Report value={report}>
      <div ref={root} onChange={changed}>
        {children}
        <form id="bulk" className="bulk" onSubmit={submit} data-idle={!bulk && !message ? "" : undefined}>
          <div className="row between note">
            <p role="status" className={!pending && result.error ? "error" : undefined}>{message}</p>
            {move && <button type="button" className="button" disabled={pending} onClick={() => run(() => undoMove(move))}>Hoàn tác</button>}
          </div>
          {bulk && (
            <div className="row">
              <button type="button" className="button" onClick={() => selectAll(!count)} disabled={pending}>
                {count ? "Bỏ chọn" : "Chọn tất cả"}
              </button>
              <button name="status" value="archived" className="button" disabled={pending || !count}>Bỏ qua</button>
              <button name="status" value="published" className="button primary" disabled={pending || !count}>
                {count ? `Đăng ${count} tin` : "Đăng"}
              </button>
            </div>
          )}
        </form>
      </div>
    </Report>
  );
}
