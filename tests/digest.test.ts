import assert from "node:assert/strict";
import { test } from "node:test";
import { digestOrder, type DigestCard } from "../lib/digest.ts";

const card = (slug: string, at: number, figure = "capsule", other = "tablet") =>
  ({ slug, at, figure, image: figure, other: { figure: other, image: other } }) as DigestCard;
const slugs = (list: DigestCard[]) => list.map((c) => c.slug);

test("tin mới lên đầu, còn lại giữ thứ tự, cắt đúng số thẻ", () => {
  const list = [card("a", 1), card("b", 9), card("c", 2), card("d", 8)];
  assert.deepEqual(slugs(digestOrder(list, 5)), ["b", "d", "a", "c"]);
  assert.deepEqual(slugs(digestOrder(list, null)), ["a", "b", "c", "d"]);
  assert.equal(digestOrder(list, 5, 2).length, 2);
});

test("hai thẻ liền nhau tránh trùng hình khi có hình thay thế", () => {
  const list = [card("a", 1), card("b", 1), card("c", 1), card("v", 1, "vial", "vial"), card("w", 1, "vial", "vial")];
  assert.deepEqual(digestOrder(list, null).map((c) => c.image), ["capsule", "tablet", "capsule", "vial", "vial"]);
});
