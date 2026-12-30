import { TOPICS, type Story } from "./news.ts";

/** XML 1.0 cấm hẳn ký tự điều khiển, kể cả khi đã mã hóa. */
const xml = (s: string) => s
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Item = Pick<Story, "id" | "slug" | "title" | "summary" | "topic" | "published_at" | "created_at">;

export function rssFeed(site: { name: string; description: string }, origin: string, stories: Item[]): string {
  const items = stories.map((s) => `<item>
<title>${xml(s.title)}</title>
<link>${xml(`${origin}/tin/${encodeURIComponent(s.slug)}`)}</link>
<guid isPermaLink="false">${s.id}</guid>
<pubDate>${new Date(s.published_at ?? s.created_at).toUTCString()}</pubDate>
<category>${xml(TOPICS[s.topic])}</category>
<description>${xml(s.summary)}</description>
</item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${xml(site.name)}</title>
<link>${xml(origin)}/</link>
<atom:link href="${xml(origin)}/rss.xml" rel="self" type="application/rss+xml"/>
<description>${xml(site.description)}</description>
<language>vi</language>
${items.join("\n")}
</channel>
</rss>
`;
}
