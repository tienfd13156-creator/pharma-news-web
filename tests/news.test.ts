import assert from "node:assert/strict";
import { test } from "node:test";
import { byEffectiveDay, cleanSearch, countdown, filterHref, formatMoment, isDay, keepUnits, padDates, parseFilters, relatedTo, searchForms, storyDay, today } from "../lib/news.ts";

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

test("mốc áp dụng: đếm ngược theo ngày Việt Nam", () => {
  assert.equal(today(new Date("2026-12-29T18:00:00Z")), "2026-12-30");
  assert.equal(countdown("2027-03-01", "2026-12-30"), "còn 61 ngày");
  assert.equal(countdown("2027-07-01", "2026-12-30"), "còn khoảng 6 tháng");
  assert.equal(countdown("2026-12-31", "2026-12-30"), "còn 1 ngày");
  assert.equal(countdown("2026-12-30", "2026-12-30"), "từ hôm nay");
});

test("mốc áp dụng: chỉ nhận ngày có thật và gom theo ngày", () => {
  assert.deepEqual(["2027-03-01", "2027-02-30", "2027-13-01", "01/03/2027", ""].map(isDay), [true, false, false, false, false]);
  const s = (id: string, effective_on: string | null) => ({ id, effective_on });
  const list = [s("a", "2027-03-01"), s("b", "2027-03-01"), s("c", null), s("d", "2027-07-01")];
  assert.deepEqual(byEffectiveDay(list).map(([day, l]) => [day, l.map((x) => x.id).join("")]), [["2027-03-01", "ab"], ["2027-07-01", "d"]]);
});

test("ngày trong nội dung tin luôn là DD/MM/YYYY, số văn bản giữ nguyên", () => {
  assert.equal(padDates("Từ 1/3/2027, họp 17-18/2/2027, hạn 14/1/2027."), "Từ 01/03/2027, họp 17-18/02/2027, hạn 14/01/2027.");
  for (const same of ["Thông tư 68/2026/TT-BYT", "Luật 54/2026/QH16", "tháng 7/2026", "ngày 15/12", "số 1/2/2026/AB", "lô 99/3/2027", "25/12/2026"]) assert.equal(padDates(same), same);
  assert.deepEqual(searchForms("từ 01/03/2027"), ["từ 01/03/2027", "từ 1/3/2027"]);
  assert.deepEqual(searchForms("thuốc"), ["thuốc"]);
  assert.equal(formatMoment("2026-03-05T01:02:03Z"), "05/03/2026, 08:02");
});

test("số và đơn vị không bị tách dòng", () => {
  const seen = (s: string) => keepUnits(s).replaceAll("\u00a0", "~");
  assert.equal(seen("hộp 8 fl oz tại Mỹ, 0,3 mg/kg, 3,8 tỷ USD, 250 mg."), "hộp 8~fl~oz tại Mỹ, 0,3~mg/kg, 3,8~tỷ~USD, 250~mg.");
  for (const same of ["52 lô dinh dưỡng", "3 giờ", "2 loại", "5 gói"]) assert.equal(seen(same), same);
});
