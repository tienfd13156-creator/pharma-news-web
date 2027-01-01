import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { addresses, content, federalText, findDate, isEmptyYear, originals, parseItems, parseSources, wanted, wordText } from "../.claude/skills/tim-nguon-tin/nguon.mts";

test("mọi dòng trong bảng nguồn đều đọc được", () => {
  const list = readFileSync(new URL("../.claude/skills/tim-nguon-tin/nguon-tin.md", import.meta.url), "utf8");
  const tables = list.slice(list.indexOf("## Nguồn cố định"), list.indexOf("## Tìm trên web"));
  const rows = tables.split("\n").filter((line) => /^\|(?! Nguồn | :--)/.test(line));
  const sources = parseSources(tables);
  assert.deepEqual(sources.map((s) => s.name), rows.map((row) => row.split("|")[1].trim()));
  assert.equal(new Set(sources.map((s) => s.url)).size, sources.length);
  assert.equal(parseSources(list).length, sources.length, "bảng khác trong tệp bị đọc thành nguồn quét");
  for (const s of sources) {
    assert.match(s.tier, /^[1-4]$/, s.name);
    assert.ok(!s.words.some((w) => w.startsWith("#")), `${s.name}: bộ từ khóa chưa được định nghĩa`);
  }
});

test("đọc ngày theo kiểu Việt Nam, Mỹ và chữ", () => {
  assert.equal(findDate("68/2026/TT-BYT 28/12/2026"), "2026-12-28");
  assert.equal(findDate("12/08/2026", true), "2026-12-08");
  assert.equal(findDate("21 December, 2026 - 12:12 (CET)"), "2026-12-21");
  assert.equal(findDate("Posted December 8, 2026"), "2026-12-08");
  assert.equal(findDate("Nghị định 181/2024/NĐ-CP"), null);
});

test("lọc theo từ khóa giữ và từ khóa loại", () => {
  const [source] = parseSources("- `#dược`: thuốc, ~thuốc lá\n| Báo | 3 | https://a.vn/rss | #dược, -quảng cáo | |");
  const has = (text: string) => wanted(source, { date: null, text, url: "" });
  assert.deepEqual(
    [has("Thu hồi lô Thuốc A"), has("Phạt bán thuốc lá"), has("Nghị định về thuốc lá, thuốc"), has("Quảng cáo thuốc"), has("Mưa lớn")],
    [true, false, true, false, false],
  );
});

test("RSS: bỏ mã hóa và tham số theo dõi, dùng https", () => {
  const rss = `<rss><item><title><![CDATA[Thu hồi &amp;quot;A&amp;quot;]]></title>
    <link>http://a.vn/b?id=1&amp;utm_source=x</link><pubDate>12/29/2026 6:50:00 PM</pubDate></item></rss>`;
  assert.deepEqual(parseItems(rss, "https://a.vn/rss"), [
    { date: "2026-12-29", text: 'Thu hồi "A"', url: "https://a.vn/b?id=1" },
  ]);
});

test("trang văn bản Chính phủ: địa chỉ là trang chi tiết, bỏ phần tệp đính kèm", () => {
  const html = `<table><tr><th>Số</th></tr><tr><td><a href='/?pageid=27160&docid=1&classid=1&typegroupid=6'>63/2026/TT-BYT</a></td>
    <td>24/12/2026</td><td>Quy định GACP</td><td>24/12/2026 <a href="a.pdf">Tài liệu đính kèm</a></td></tr></table>`;
  assert.deepEqual(parseItems(html, "https://vanban.chinhphu.vn/he-thong-van-ban"), [
    { date: "2026-12-24", text: "63/2026/TT-BYT 24/12/2026 Quy định GACP", url: "https://vanban.chinhphu.vn/?pageid=27160&docid=1" },
  ]);
});

test("trang FDA gộp nhiều mục dưới một ngày", () => {
  const html = `<p><strong>December 21, 2026</strong></p><ul><li>Draft: <a href="/a">A</a></li><li><a href="/b">B</a></li></ul>
    <p><strong>December 17, 2026</strong></p><ul><li><a href="/c">C</a></li></ul>`;
  const items = parseItems(html, "https://www.fda.gov/drugs/news-events-human-drugs/whats-new-related-drugs");
  assert.deepEqual(items.map((i) => `${i.date} ${i.text} ${i.url}`), [
    "2026-12-21 Draft: A https://www.fda.gov/a",
    "2026-12-21 B https://www.fda.gov/b",
    "2026-12-17 C https://www.fda.gov/c",
  ]);
});

test("LuatVietnam: lọc theo ngày đăng, vẫn cho thấy ngày ký", () => {
  const html = `<main><article class="doc-article"><a href="/y-te/tt-68-d1.html">Thông tư 68</a>
    <div>Ban hành: 28/12/2026</div><div>Cập nhật: 29/12/2026</div></article></main>`;
  assert.deepEqual(parseItems(html, "https://luatvietnam.vn/y-te-suc-khoe-12-f1.html"), [
    { date: "2026-12-29", text: "Thông tư 68 (Ban hành: 28/12/2026)", url: "https://luatvietnam.vn/y-te/tt-68-d1.html" },
  ]);
});

test("liên kết gốc: tệp trước, rồi trang cơ quan quản lý, bỏ mạng xã hội", () => {
  const html = `<a href="https://facebook.com/x">Chia sẻ</a><a href="https://www.fda.gov/g">Guidance</a><a href="/t/a.pdf">Toàn văn</a>`;
  assert.deepEqual(originals(html, "https://bao.vn/tin"), [
    "Toàn văn | https://bao.vn/t/a.pdf",
    "Guidance | https://www.fda.gov/g",
  ]);
});

test("tệp của Thanh tra Chính phủ: nhận ra dù có mã sau tên, bỏ tham số tải về", () => {
  const html = `<a href="/documents/7/20261228.PDF/9a8ef72b-59dc-cfbc-19e4-a247ddf55c9d?download=true">5213.pdf</a>`;
  assert.deepEqual(originals(html, "https://thanhtra.gov.vn/web/guest/ket-luan-thanh-tra"), [
    "5213.pdf | https://thanhtra.gov.vn/documents/7/20261228.PDF/9a8ef72b-59dc-cfbc-19e4-a247ddf55c9d",
  ]);
});

test("đọc tệp Word: giữ chữ và chỗ xuống dòng, bỏ số tọa độ của khung hình", () => {
  const xml = "<w:p><wp:align>center</wp:align><wp:posOffset>249555</wp:posOffset><w:r><w:t>BỘ </w:t></w:r><w:r><w:t>Y TẾ</w:t></w:r></w:p>" +
    "<w:p><w:r><w:t>Số:</w:t><w:tab/><w:t>68/2026/TT-BYT</w:t></w:r></w:p>";
  assert.equal(wordText(xml), "BỘ Y TẾ\nSố: 68/2026/TT-BYT");
});

test("phần chính của trang: bỏ menu, lấy cả trang khi <main> quá ngắn", () => {
  const long = "Nội dung thông tư. ".repeat(40);
  assert.ok(!content(`<body><div>Menu</div><h1>Thông tư</h1><p>${long}</p></body>`, "").includes("Menu"));
  assert.match(content(`<body><main><h1>A</h1></main><p>${long}</p></body>`, ""), /Nội dung thông tư/);
});

test("PIC/S: đầu năm vẫn đọc tin năm cũ, năm chưa có tin không bị coi là lỗi", () => {
  const source = { name: "PIC/S", tier: "1", url: "https://picscheme.org/en/news?dateselect={NAM}", words: [], note: "" };
  const urls = (from: string, today: string) => addresses(source, from, today).map((s) => s.url.split("=")[1]);
  assert.deepEqual(urls("2026-12-30", "2027-01-01"), ["2026", "2027"]);
  assert.deepEqual(urls("2027-01-02", "2027-01-04"), ["2027"]);
  const url = "https://picscheme.org/en/news?dateselect=2027";
  const years = (...list: number[]) =>
    `<select name="dateselect" class="select_list">${list.map((y) => `<option value="${y}"> ${y}</option>`).join("")}</select>`;
  assert.equal(isEmptyYear(years(2026, 2025), url), true);
  assert.equal(isEmptyYear(years(2027, 2026), url), false, "có tin năm 2027 mà không tách được thì phải được báo");
  assert.equal(isEmptyYear("<main>trang mới</main>", url), false, "trang đổi cấu trúc phải được báo");
  const item = '<div class="pagecontenu "><span class="date_listing"> December 2026</span>\n<h2 >Concept Paper</h2><p>Geneva, 14 December 2026:</p></div>';
  assert.equal(parseItems(`<div class="page_listing">${item}</div>`, url)[0].date, "2026-12-14");
});

test("Công báo Liên bang Mỹ: suy ra địa chỉ toàn văn ở govinfo.gov", () => {
  assert.deepEqual(federalText("https://www.federalregister.gov/documents/2026/12/21/2026-25972/responsibilities-of-sponsors"), {
    id: "2026-25972", url: "https://www.govinfo.gov/content/pkg/FR-2026-12-21/html/2026-25972.htm",
  });
  assert.equal(federalText("https://www.federalregister.gov/api/v1/documents.json"), null);
});

test("Thanh tra Chính phủ: lấy ngày đăng, bỏ tên tệp, từ khóa giữ được kết luận về y tế", () => {
  const row = (no: string, name: string, day: string, file: string) => `<tr><td>1</td><td>${no}</td>
    <td><a href="https://thanhtra.gov.vn/web/guest/ket-luan-thanh-tra?baiVietId=${file.length}">${name}</a></td><td>${day}</td>
    <td><a href="#"><i></i></a><a href="/documents/7/a.pdf/9a8ef72b?download=true">${file}</a></td></tr>`;
  const html = `<table><thead><tr><th>Số văn bản</th><th>Ngày xuất bản</th></tr></thead><tbody>
    ${row("Số: 4793/TB-TTCP", "Thông báo Kết luận thanh tra về quản lý, kinh doanh dược", "11/12/2026", "4793.pdf")}
    ${row("Số: 5213/TB-TTCP", "Kết luận ngày 01/12/2026 về lĩnh vực phòng bệnh tại Viện Pasteur Nha Trang", "27/12/2026", "document - 2026-12-28T093349.798.pdf")}
    ${row("", "Kết luận thanh tra về kinh doanh xăng dầu", "10/11/2026", "(2026.10.28) thuốc.pdf")}</tbody></table> Hiển thị 10 20`;
  const source = parseSources(readFileSync(new URL("../.claude/skills/tim-nguon-tin/nguon-tin.md", import.meta.url), "utf8"))
    .find((s) => s.url.startsWith("https://thanhtra.gov.vn/"))!;
  const items = parseItems(html, source.url);
  assert.deepEqual(items.map((i) => `${i.date} ${i.text}`), [
    "2026-12-11 1 Số: 4793/TB-TTCP Thông báo Kết luận thanh tra về quản lý, kinh doanh dược",
    "2026-12-27 1 Số: 5213/TB-TTCP Kết luận ngày 01/12/2026 về lĩnh vực phòng bệnh tại Viện Pasteur Nha Trang",
    "2026-11-10 1 Kết luận thanh tra về kinh doanh xăng dầu",
  ]);
  assert.deepEqual(items.map((i) => wanted(source, i)), [true, true, false]);
});

test("RSS có tiêu đề không nhắc tới ngành dược: xét cả phần mô tả, chỉ ở trang được khai báo", () => {
  const rss = `<?xml version="1.0"?><rss><channel><item><title><![CDATA[Văn phòng đại diện A bị phạt 105 triệu đồng]]></title>
    <link>https://doanhnhan.baophapluat.vn/a.html</link><pubDate>Sat, 12 Dec 2026 03:00:00 GMT</pubDate>
    <description><![CDATA[Cục Quản lý Dược vừa ban hành quyết định xử phạt.]]></description></item></channel></rss>`;
  const source = parseSources(readFileSync(new URL("../.claude/skills/tim-nguon-tin/nguon-tin.md", import.meta.url), "utf8"))
    .find((s) => s.url.startsWith("https://doanhnhan.baophapluat.vn/"))!;
  const [item] = parseItems(rss, source.url);
  assert.equal(item.text, "Văn phòng đại diện A bị phạt 105 triệu đồng. Cục Quản lý Dược vừa ban hành quyết định xử phạt.");
  assert.equal(wanted(source, item), true);
  assert.equal(parseItems(rss, "https://a.vn/rss")[0].text, "Văn phòng đại diện A bị phạt 105 triệu đồng");
});
