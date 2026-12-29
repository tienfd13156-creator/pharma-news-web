/** last: lần tải trang gần nhất. since: kết thúc của lần ghé trước, null nếu mới vào lần đầu. */
export type Visit = { last: number; since: number | null };

const GAP = 30 * 60_000;

/** Nghỉ quá 30 phút mới tính là lần ghé mới, để nhãn "Mới" không mất khi đang đọc dở. */
export function visitStart(old: Visit | null, now: number): Visit {
  if (!old || !Number.isFinite(old.last)) return { last: now, since: null };
  return { last: now, since: now - old.last > GAP ? old.last : old.since };
}
