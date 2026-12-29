import type { Figure } from "./figures";
import type { Topic } from "./news";

/** Phần tối thiểu của một tin mà trình duyệt cần để hiện thẻ điểm tin. */
export type DigestCard = {
  slug: string; title: string; why: string; topic: Topic; topicName: string; region: string; day: string; source: string;
  at: number; // giờ đăng, ms
  figure: Figure; image: string;
  other: { figure: Figure; image: string }; // hình thay thế khi trùng thẻ liền trước
};

export const DIGEST_SIZE = 7;

/** Tin đăng sau lần ghé trước lên đầu, còn lại giữ thứ tự quan trọng của trang chủ. */
export function digestOrder(cards: DigestCard[], since: number | null, size = DIGEST_SIZE): DigestCard[] {
  const fresh = (c: DigestCard) => since !== null && c.at > since;
  const picked = [...cards.filter(fresh), ...cards.filter((c) => !fresh(c))].slice(0, size);
  let previous: Figure | undefined;
  return picked.map((c) => {
    const card = c.figure === previous ? { ...c, ...c.other } : c;
    previous = card.figure;
    return card;
  });
}
