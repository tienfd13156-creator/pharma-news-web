import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanSearch, filterHref, parseFilters, relatedTo, storyDay } from "../lib/news.ts";

test("bỏ qua bộ lọc không hợp lệ", () => {
  assert.deepEqual(parseFilters({ khu_vuc: "toString", chu_de: "x", trang: "-2" }), {
    region: undefined, topic: undefined, q: undefined, page: 1,
  });
});

test("ô tìm kiếm không chèn được cú pháp lọc", () => {
  assert.equal(cleanSearch("a%,status.eq.draft)"), "a status.eq.draft");
  assert.equal(cleanSearch("  thuốc   ung thư "), "thuốc ung thư");
});

test("đường dẫn lọc đọc lại đúng giá trị", () => {
  const f = { region: "vietnam", topic: "approval", q: "thuốc mới", page: 3 } as const;
  const params = Object.fromEntries(new URL(filterHref(f), "http://x").searchParams);
  assert.deepEqual(parseFilters(params), f);
});

test("ngày của tin tính theo giờ Việt Nam", () => {
  assert.equal(storyDay({ news_date: null, created_at: "2026-12-27T18:00:00Z" }), "2026-12-28");
  assert.equal(storyDay({ news_date: "2026-12-27", created_at: "2026-12-28T00:00:00Z" }), "2026-12-27");
});

test("tin liên quan: cùng chủ đề hoặc đơn vị, không gồm chính nó hay tin chỉ cùng khu vực", () => {
  const s = (id: string, topic: string, region: string, organizations: string[] = []) => ({ id, topic, region, organizations }) as Parameters<typeof relatedTo>[0];
  const me = s("a", "approval", "world", ["FDA"]);
  const list = [me, s("region", "business", "world"), s("org", "business", "vietnam", ["FDA"]), s("topic", "approval", "vietnam"), s("both", "approval", "world", ["FDA"])];
  assert.deepEqual(relatedTo(me, list).map((o) => o.id), ["both", "topic", "org"]);
  assert.equal(relatedTo(me, list, 1).length, 1);
});
