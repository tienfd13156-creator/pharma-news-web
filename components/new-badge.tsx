"use client";

import { useSyncExternalStore } from "react";
import { visitStart, type Visit } from "@/lib/visit";

const KEY = "visit";
let since: number | null | undefined; // undefined: chưa đọc trong lần tải trang này

/** Mốc của lần ghé trước, chỉ lưu trên trình duyệt này. */
function readSince(): number | null {
  if (since !== undefined) return since;
  since = null;
  try {
    const visit = visitStart(JSON.parse(localStorage.getItem(KEY) ?? "null") as Visit | null, Date.now());
    localStorage.setItem(KEY, JSON.stringify(visit));
    since = visit.since;
  } catch { /* trình duyệt chặn lưu trữ hoặc dữ liệu hỏng: không gắn nhãn */ }
  return since;
}

const none = () => () => {};

/** Mốc của lần ghé trước; null khi chưa biết hoặc mới vào lần đầu. */
export const useSince = () => useSyncExternalStore(none, readSince, () => null);

/** Nhãn cho tin đăng sau lần ghé trước. Lần đầu vào web thì không gắn nhãn tin nào. */
export function NewBadge({ at }: { at: string }) {
  const from = useSince();
  return from !== null && Date.parse(at) > from ? <strong className="new">Mới</strong> : null;
}
