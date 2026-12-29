import type { Figure } from "./figures";

/** Phần tối thiểu của một tin mà trình duyệt cần để hiện thẻ điểm tin. */
export type DigestCard = {
  slug: string; title: string; why: string; topic: string; recall: boolean; region: string; day: string; source: string;
  at: number; // giờ đăng, ms
  figure: Figure;
  other: Figure; // hình thay thế khi trùng thẻ liền trước
};

export const DIGEST_SIZE = 7;

/** Tin đăng sau lần ghé trước lên đầu, còn lại giữ thứ tự quan trọng của trang chủ. */
export function digestOrder(cards: DigestCard[], since: number | null, size = DIGEST_SIZE): DigestCard[] {
  const fresh = (c: DigestCard) => since !== null && c.at > since;
  const picked = [...cards.filter(fresh), ...cards.filter((c) => !fresh(c))].slice(0, size);
  let previous: Figure | undefined;
  return picked.map((c) => {
    const card = c.figure === previous ? { ...c, figure: c.other } : c;
    previous = card.figure;
    return card;
  });
}
