// Đọc nguồn cho skill tim-nguon-tin. Cần Node 22.18 trở lên và curl; đọc PDF cần pdftotext, đọc Word cần unzip.
//   node nguon.mts quet 2026-12-25   mục đăng từ ngày đó ở mọi nguồn trong bảng của nguon-tin.md
//   node nguon.mts doc <địa chỉ>     phần chữ và liên kết tới văn bản gốc của một bài (HTML, PDF, DOCX)
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

export type Source = { name: string; tier: string; url: string; words: string[]; note: string };
export type Item = { date: string | null; text: string; url: string };

const run = promisify(execFile);
const USER_AGENT = "Claude-User (claude-code; +https://support.anthropic.com/)";
const MAX_LINE = 400;
const MAX_LINKS = 25;

// Cách tách mục của từng trang HTML, tìm theo phần đầu địa chỉ; trang khác được tách theo <article>, <tr>, <li>.
// `each`: một khối chung ngày có nhiều mục. `end`: phần chữ thừa ở cuối mục.
// `years`: ô chọn năm của trang {NAM}. Ô này chưa có năm đang xem là năm đó chưa có tin, không phải trang hỏng.
// `lead`: RSS có tiêu đề không nói rõ ngành ("Văn phòng đại diện A bị phạt"), nên in và xét từ khóa cả phần mô tả.
// `lag`: trang ghi ngày ký và đăng sau đó vài ngày, nên lùi mốc thêm chừng ấy ngày.
type Page = {
  split: RegExp; each?: RegExp; end?: RegExp; date?: RegExp; note?: RegExp; us?: boolean; undated?: boolean; years?: RegExp; lead?: boolean; lag?: number;
};
const PAGES: Record<string, Page> = {
  "vanban.chinhphu.vn": { split: /(?=<tr\b)/i, end: /( [\d/]+)? Tài liệu đính kèm.*/, lag: 14 },
  "chinhphu.vn": { split: /(?=<tr\b)/i, end: / Lượt xem:.*/, date: /Ngày bắt đầu:\s*(\S+)/, lag: 14 },
  "luatvietnam.vn": {
    split: /(?=<article class="doc-article)/i, date: /Cập nhật:\s*(\S+)/, note: /Ban hành:\s*[\d/]+/,
  },
  // Ngày đăng là ngày cuối cùng trong dòng: trước nó là số, tên kết luận, sau nó là tên tệp.
  "thanhtra.gov.vn": {
    split: /(?=<tr\b)/i, date: /.*\s(\d\d\/\d\d\/20\d\d)(?!\S)/, end: /\s\d\d\/\d\d\/20\d\d(?!\S)(?!.*\s\d\d\/\d\d\/20\d\d(?!\S)).*/,
  },
  "doanhnhan.baophapluat.vn": { split: /(?=<article\b)/i, lead: true },
  // Mục đầu trang không ghi ngày nên vẫn giữ lại.
  "canhgiacduoc.org.vn": { split: /(?=<h[23]><a\b)/i, end: / xem tiếp >>.*/i, undated: true },
  "www.fda.gov/drugs/news-events-human-drugs/": {
    split: /(?=<strong>[a-z]+ \d{1,2}, 20\d\d)/i, each: /(?=<li\b)/i, us: true,
  },
  "www.fda.gov": { split: /(?=<tr\b)/i, us: true },
  "www.who.int": { split: /(?=<a\b[^>]*href="[^"]*medical-product-alert)/i },
  "extranet.who.int": {
    split: /(?=<article\b[^>]*about="\/prequal\/news\/)/i, date: /(\d{1,2} \w+,? \d{4}) - \d\d:\d\d/,
  },
  "picscheme.org": { split: /(?=<h2\b)/i, years: /<select name="dateselect"[\s\S]*?<\/select>/i },
  "www.hsa.gov.sg": { split: /(?=<a\b[^>]*href="\/announcements\/[^"]+")/i },
};
const OTHER_PAGE: Page = { split: /(?=<(?:article|tr|li)\b)/i };
function pageOf(address: string): Page {
  const { hostname, pathname } = new URL(address);
  return Object.entries(PAGES).find(([start]) => `${hostname}${pathname}`.startsWith(start))?.[1] ?? OTHER_PAGE;
}

// Tên của các ký tự 160-255, đúng thứ tự mã.
const LATIN1 =
  "nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml";
const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", hellip: "…", bull: "•", trade: "™", euro: "€", le: "≤", ge: "≥",
  ...Object.fromEntries(LATIN1.split(" ").map((name, i) => [name, String.fromCodePoint(160 + i)])),
};

export function decode(s: string): string {
  return s
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (all, name: string) => {
      if (!name.startsWith("#")) return ENTITIES[name] ?? all;
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code <= 0x10ffff ? String.fromCodePoint(code) : all;
    })
    .normalize("NFC");
}

const strip = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|noscript|nav|footer)\b[\s\S]*?<\/\1>/gi, " ");

export function toText(html: string): string {
  return decode(
    strip(html)
      .replace(/<\/?(?:p|div|li|tr|h\d|section|article|table|ul|ol|blockquote|br)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

const oneLine = (html: string) => toText(html).replace(/\n/g, " ");

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const DATE =
  /(20\d\d)-(\d\d)-(\d\d)|(\d{1,2})[/.](\d{1,2})[/.](20\d\d)|(\d{1,2})\s+([a-z]{3,9})\.?,?\s+(20\d\d)|([a-z]{3,9})\.?\s+(\d{1,2}),\s*(20\d\d)/gi;

/** Ngày hợp lệ đầu tiên trong chuỗi. `us`: 12/08/2026 là ngày 8 tháng 12. */
export function findDate(s: string, us = false): string | null {
  const month = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  for (const m of s.matchAll(DATE)) {
    const [y, mo, d] = (
      m[1] ? [m[1], m[2], m[3]]
      : m[4] ? [m[6], us ? m[4] : m[5], us ? m[5] : m[4]]
      : m[7] ? [m[9], month(m[8]), m[7]]
      : [m[12], month(m[10]), m[11]]
    ).map(Number);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }
  return null;
}

const wordList = (s: string) => s.normalize("NFC").toLowerCase().split(",").map((w) => w.trim()).filter(Boolean);

/** Bảng nguồn: | Nguồn | Cấp | Địa chỉ | Từ khóa | Lưu ý |, và các bộ từ khóa dạng - `#tên`: từ, từ. */
export function parseSources(markdown: string): Source[] {
  const sets = new Map([...markdown.matchAll(/^- `(#[^`]+)`: (.+)$/gm)].map((m) => [m[1].normalize("NFC"), wordList(m[2])]));
  return markdown.split("\n").flatMap((line) => {
    const cells = line.split("|").map((cell) => cell.trim());
    const url = cells[3]?.match(/^https:\/\/\S+$/)?.[0];
    if (!url) return [];
    const words = wordList(cells[4] ?? "").flatMap((word) => sets.get(word) ?? word);
    return [{ name: cells[1], tier: cells[2], url, words, note: cells[5] ?? "" }];
  });
}

/** Từ thường: phải có ít nhất một. `-từ`: loại mục có từ đó. `~từ`: không tính cụm đó khi xét. */
export function wanted(source: Source, item: Item): boolean {
  const marked = (mark: string) => source.words.filter((w) => w.startsWith(mark)).map((w) => w.slice(1));
  const keep = source.words.filter((w) => !/^[-~]/.test(w));
  const text = marked("~").reduce((rest, w) => rest.replaceAll(w, " "), item.text.toLowerCase());
  return (!keep.length || keep.some((w) => text.includes(w))) && !marked("-").some((w) => text.includes(w));
}

/** Địa chỉ đầy đủ, bỏ tham số thừa để hàm ghi nhận ra bài đã có trong database. */
function cleanUrl(href: string, base: string): string {
  const url = new URL(decode(href).trim(), base);
  if (url.protocol === "http:") url.protocol = "https:";
  for (const [key, value] of [...url.searchParams]) {
    if (/^(utm_|classid=|typegroupid=|download=true$)/.test(`${key}=${value}`)) url.searchParams.delete(key);
  }
  return url.href;
}

function parseFeed(xml: string, base: string): Item[] {
  return [...xml.matchAll(/<(item|entry)\b[\s\S]*?<\/\1>/g)].map(([block]) => {
    const tag = (name: string) =>
      decode((block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`))?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, ""));
    const href = tag("link") || (block.match(/<link\b[^>]*rel="alternate"[^>]*>/)?.[0] ?? block).match(/href="([^"]+)"/)?.[1];
    return {
      date: findDate(tag("pubDate") || tag("published") || tag("updated") || tag("dc:date"), true),
      text: [tag("title"), pageOf(base).lead ? tag("description") : ""].map(oneLine).filter(Boolean).join(". "),
      url: href ? cleanUrl(href, base) : base,
    };
  });
}

type FederalRegister = { publication_date: string; type: string; title: string; abstract: string | null; html_url: string };
type EcaNews = { date_formatted: string; headline: string; alias: string };

function parseJson(body: string): Item[] {
  const data = JSON.parse(body) as { results?: FederalRegister[]; news?: EcaNews[] | Record<string, EcaNews> };
  if (data.results) {
    return data.results.map((r) => ({
      date: r.publication_date, text: `[${r.type}] ${r.title}. ${r.abstract ?? ""}`.trim(), url: r.html_url,
    }));
  }
  return Object.values(data.news ?? {}).map((n) => ({
    date: findDate(n.date_formatted), text: decode(n.headline), url: `https://www.gmp-compliance.org/gmp-news/${n.alias}`,
  }));
}

const linksIn = (html: string) =>
  [...html.matchAll(/<a\b[^>]*?href=["']\s*([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({ href: m[1], text: oneLine(m[2]) }));

function parsePage(html: string, base: string): Item[] {
  const page = pageOf(base);
  return strip(html).split(page.split).slice(1).flatMap((block) => {
    const all = oneLine(block);
    const date = findDate(page.date ? (all.match(page.date)?.[1] ?? "") : all, page.us);
    if (!date && !page.undated) return [];
    return (page.each ? block.split(page.each).slice(1) : [block]).flatMap((part) => {
      const link = linksIn(part).find((l) => l.text);
      if (!link && page === OTHER_PAGE) return [];
      const text = oneLine(part).replace(page.end ?? /$/, "");
      const note = page.note && text.match(page.note)?.[0];
      return [{ date, text: note && link ? `${link.text} (${note})` : text, url: link ? cleanUrl(link.href, base) : base }];
    });
  });
}

export function parseItems(body: string, base: string): Item[] {
  const start = body.trimStart().slice(0, 500);
  const items = /^[{[]/.test(start) ? parseJson(body)
    : /<(rss|feed|rdf:RDF)\b/.test(start) ? parseFeed(body, base)
    : parsePage(body, base);
  const same = (a: Item, b: Item) => a.url === b.url && a.date === b.date && (a.url !== base || a.text === b.text);
  return items.filter((item, i) => items.findIndex((other) => same(item, other)) === i);
}

async function download(url: string): Promise<{ type: string; body: Buffer }> {
  if (!/^https?:\/\//.test(url)) throw new Error("địa chỉ phải bắt đầu bằng http");
  const { hostname } = new URL(url);
  const args = [
    "-gsSL", "--compressed", ...(SLOW[hostname] ?? ["--max-time", "45"]),
    "--retry", "1", "--retry-delay", String(CRAWL_DELAY[hostname] ?? 3), "--retry-all-errors",
    "-A", USER_AGENT, "-w", "%{stderr}\n%{http_code} %{content_type}", "--url", url,
  ];
  try {
    const { stdout, stderr } = await run("curl", args, { encoding: "buffer", maxBuffer: 60_000_000 });
    const [code, type = ""] = (String(stderr).trim().split("\n").at(-1) ?? "").split(/\s+/);
    if (code !== "200") throw new Error(`HTTP ${code}`);
    return { type, body: stdout };
  } catch (error) {
    const stderr = String((error as { stderr?: Buffer }).stderr ?? "");
    throw new Error(stderr.match(/curl: .*/)?.[0] ?? (error as Error).message);
  }
}

// Trang gửi chậm, có lúc 120 KB mất nửa phút: chờ lâu hơn, và chỉ thử lại khi lần đầu hỏng sớm để cả lượt quét dưới 2 phút.
const SLOW: Record<string, string[]> = { "thanhtra.gov.vn": ["--max-time", "75", "--retry-max-time", "40"] };
// Số giây robots.txt của trang yêu cầu chờ giữa hai lần mở.
const CRAWL_DELAY: Record<string, number> = { "www.fda.gov": 30, "picscheme.org": 10 };
const queues = new Map<string, Promise<unknown>>();

/** Các địa chỉ cùng trang có CRAWL_DELAY được mở lần lượt; còn lại mở song song. */
function inTurn<T>(url: string, job: () => Promise<T>): Promise<T> {
  const host = new URL(url).hostname;
  const delay = CRAWL_DELAY[host];
  if (!delay) return job();
  const before = queues.get(host);
  const result = before ? before.then(() => setTimeout(delay * 1000)).then(job) : job();
  queues.set(host, result.catch(() => undefined));
  return result;
}

const daysBefore = (day: string, n: number) => new Date(Date.parse(day) - n * 86_400_000).toISOString().slice(0, 10);

/** Năm đang xem chưa có trong ô chọn năm của trang. */
export function isEmptyYear(body: string, url: string): boolean {
  const years = pageOf(url).years && body.match(pageOf(url).years!)?.[0];
  const year = url.match(/\b20\d\d$/)?.[0];
  return !!years && !!year && !years.includes(`value="${year}"`);
}

/** {MOC}: ngày bắt đầu quét. {NAM}: trang chỉ hiện tin của một năm, nên mở mỗi năm từ mốc tới nay một lần. */
export function addresses(source: Source, from: string, today: string): Source[] {
  const url = source.url.replace("{MOC}", from);
  if (!url.includes("{NAM}")) return [{ ...source, url }];
  const first = Number(from.slice(0, 4)), last = Number(today.slice(0, 4));
  return Array.from({ length: Math.max(last - first, 0) + 1 }, (_, i) => String(first + i))
    .map((year) => ({ ...source, name: `${source.name} ${year}`, url: url.replace("{NAM}", year) }));
}

async function scan(from: string): Promise<void> {
  const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
  const listed = parseSources(await readFile(new URL("nguon-tin.md", import.meta.url), "utf8"));
  // Nguồn tự lọc theo ngày hoặc theo năm: danh sách ngắn không có nghĩa là thiếu tin.
  const sources = listed.flatMap((source) =>
    addresses(source, from, today).map((one) => ({ ...one, dated: source.url.includes("{MOC}"), whole: /\{(MOC|NAM)\}/.test(source.url) })));
  const results = await Promise.all(sources.map(async (source) => {
    const { url } = source;
    try {
      const body = String((await inTurn(url, () => download(url))).body);
      const items = parseItems(body, url);
      return { source, url, items, empty: source.dated || isEmptyYear(body, url), error: "" };
    } catch (error) {
      return { source, url, items: [], empty: false, error: (error as Error).message };
    }
  }));

  const found: string[] = [], quiet: string[] = [], failed: string[] = [], unreadable: string[] = [];
  const seen = new Set<string>();
  for (const { source, url, items, empty, error } of results) {
    if (error) { failed.push(`- ${source.name}: ${new URL(url).hostname}, ${error}`); continue; }
    if (!items.length && !empty) { unreadable.push(`- ${source.name}: ${url}`); continue; }
    const dates = items.flatMap((item) => item.date ?? []).sort();
    const start = daysBefore(from, pageOf(url).lag ?? 0);
    const recent = items.filter((item) => !item.date || item.date >= start);
    const kept = recent.filter((item) => wanted(source, item));
    const short = dates.length && dates[0] > start && !source.whole ? `, trang chỉ lùi tới ${dates[0]}` : "";
    const cut = recent.length > kept.length ? `, từ khóa loại ${recent.length - kept.length}` : "";
    if (!kept.length) { quiet.push(`- ${source.name}: mục gần nhất ${dates.at(-1) ?? "không rõ ngày"}${cut}${short}`); continue; }
    const fresh = kept.filter((item) => item.url === url || !seen.has(item.url));
    fresh.forEach((item) => seen.add(item.url));
    found.push([
      `## ${source.name} (cấp ${source.tier}): ${kept.length} mục${cut}${short}`,
      ...(source.note ? [`Lưu ý: ${source.note}`] : []),
      ...fresh.map((item) => `${item.date ?? "không ghi ngày"} | ${item.text.length > MAX_LINE ? `${item.text.slice(0, MAX_LINE)}…` : item.text} | ${item.url}`),
      ...(fresh.length < kept.length ? [`(${kept.length - fresh.length} mục đã in ở nguồn phía trên)`] : []),
    ].join("\n"));
  }
  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title}\n${lines.join("\n")}`] : []);
  console.log([
    `# Quét từ ${from}: ${sources.length} nguồn, ${failed.length} không mở được, ${unreadable.length} không tách được mục`,
    ...section("KHÔNG MỞ ĐƯỢC", failed),
    ...section("MỞ ĐƯỢC NHƯNG KHÔNG TÁCH ĐƯỢC MỤC NÀO (trang có thể đã đổi cấu trúc, đọc bằng lệnh doc)", unreadable),
    ...found,
    ...section("KHÔNG CÓ MỤC MỚI", quiet),
  ].join("\n\n"));
}

// Trang Công báo Liên bang Mỹ chặn đọc tự động. API của họ cho đọc ngày, hạn góp ý và phần tóm tắt;
// toàn văn lấy ở govinfo.gov, nơi Nhà xuất bản Chính phủ Mỹ đăng bản chính thức.
const FEDERAL_API = "https://www.federalregister.gov/api/v1/documents/";
const FEDERAL_FIELDS = "title type action publication_date effective_on comments_close_on dates abstract docket_ids".split(" ");

const OFFICIAL = /(^|\.)(gov|gov\.\w\w|chinhphu\.vn|europa\.eu|who\.int|ich\.org|picscheme\.org)$/;
// Cổng của Thanh tra Chính phủ ghi thêm mã sau tên tệp: /documents/…/4793.pdf/313ef179-4bae-159d-7b36-5590f625bdc2
const FILE = /\.(pdf|docx?)(\/[\da-f-]{36})?$|\/media\/\d+\/download/i;

/** Tệp đính kèm và liên kết sang trang của cơ quan quản lý: nơi tìm văn bản gốc mà bài nhắc tới. */
export function originals(html: string, base: string): string[] {
  const host = new URL(base).hostname;
  const lines = linksIn(html).flatMap(({ href, text }) => {
    if (!URL.canParse(decode(href).trim(), base)) return [];
    const url = new URL(cleanUrl(href, base));
    const file = FILE.test(url.pathname);
    return file || (OFFICIAL.test(url.hostname) && url.hostname !== host && !/nchmf\.gov\.vn$/.test(url.hostname))
      ? [{ file, line: `${text || "(không có chữ)"} | ${url.href}` }] : [];
  });
  return [...new Set([...lines.filter((l) => l.file), ...lines].map((l) => l.line))];
}

/** Phần chính của trang: trong <main>, từ chỗ hiện tiêu đề trở đi để bỏ menu. Phần nào quá ngắn thì lấy rộng hơn. */
export function content(html: string, title: string): string {
  const page = strip(html.replace(/^[\s\S]*?<body\b[^>]*>/i, ""));
  const main = page.match(/<main\b[\s\S]*<\/main>/i)?.[0] ?? page;
  const heading = main.search(/<h1\b/i);
  const start = heading < 0 && title ? main.indexOf(title.slice(0, 40)) : heading;
  return [main.slice(Math.max(start, 0)), main].find((part) => toText(part).length > 500) ?? page;
}

/** Chữ trong document.xml của tệp Word; bỏ số tọa độ của khung hình và mã trường. */
export const wordText = (xml: string) =>
  toText(
    xml
      .replace(/<(wp\d*:\w+|w:instrText)\b[^>]*>[^<]*<\/\1>/g, "")
      .replace(/<\/w:p>|<w:br\b[^>]*>/g, "\n")
      .replace(/<w:tab\/>/g, " ")
      .replace(/<[^>]+>/g, ""),
  );

/** Địa chỉ toàn văn ở govinfo.gov của một bài trên federalregister.gov. */
export function federalText(address: string): { id: string; url: string } | null {
  const m = address.match(/federalregister\.gov\/documents\/(\d{4})\/(\d\d)\/(\d\d)\/([\w-]+)/);
  return m && { id: m[4], url: `https://www.govinfo.gov/content/pkg/FR-${m[1]}-${m[2]}-${m[3]}/html/${m[4]}.htm` };
}

async function read(address: string): Promise<void> {
  const federal = federalText(address);
  if (federal) {
    const query = FEDERAL_FIELDS.map((field) => `fields%5B%5D=${field}`).join("&");
    const data = JSON.parse(String((await download(`${FEDERAL_API}${federal.id}.json?${query}`)).body)) as Record<string, unknown>;
    console.log(FEDERAL_FIELDS.map((field) => `${field}: ${data[field] ?? "không ghi"}`).join("\n"));
    try {
      console.log(`---\nToàn văn, ${federal.url}\n${toText(String((await download(federal.url)).body))}`);
    } catch (error) {
      console.log(`---\nCHƯA ĐỌC ĐƯỢC TOÀN VĂN, phần trên chỉ là tóm tắt: ${federal.url}, ${(error as Error).message}`);
    }
    return;
  }
  const { type, body } = await download(address);
  const pdf = type.includes("pdf") || body.subarray(0, 5).toString() === "%PDF-";
  if (pdf || body.subarray(0, 2).toString() === "PK") {
    const dir = await mkdtemp(join(tmpdir(), "nguon-"));
    try {
      const file = join(dir, "tep");
      await writeFile(file, body);
      const [tool, args] = pdf ? ["pdftotext", ["-layout", file, "-"]] : ["unzip", ["-p", file, "word/document.xml"]];
      const { stdout } = await run(tool, args, { maxBuffer: 60_000_000 });
      const text = pdf ? stdout.trim() : wordText(stdout);
      console.log(text || "Tệp là ảnh quét, không có chữ để đọc.");
    } finally {
      await rm(dir, { recursive: true });
    }
    return;
  }
  if (/\.doc$/i.test(new URL(address).pathname) && !type.includes("html")) throw new Error("tệp .doc kiểu cũ, chưa đọc được");
  const html = String(body);
  const title = oneLine(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const main = content(html, title);
  const posted = html.match(/(?:article:published_time|datePublished|pubdate)[^>]{0,60}?(20\d\d-\d\d-\d\d)/i)?.[1];
  const links = originals(main, address);
  console.log([
    `Tiêu đề: ${title}`,
    `Ngày đăng ghi trong mã trang: ${posted ?? "không có, tìm trong bài"}`,
    `---\n${toText(main)}\n---`,
    `Tệp và liên kết tới cơ quan quản lý: ${links.length || "không có"}`,
    ...links.slice(0, MAX_LINKS),
  ].join("\n"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [command, value = ""] = process.argv.slice(2);
  try {
    if (command === "quet" && /^\d{4}-\d\d-\d\d$/.test(value)) await scan(value);
    else if (command === "doc" && value) await read(value);
    else throw new Error("cách dùng: node nguon.mts quet <YYYY-MM-DD> | node nguon.mts doc <địa chỉ>");
  } catch (error) {
    console.error(`Không đọc được: ${(error as Error).message}`);
    process.exitCode = 1;
  }
}
