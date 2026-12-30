import { connection } from "next/server";
import { siteUrl } from "@/lib/env";
import { rssFeed } from "@/lib/rss";
import { SITE } from "@/lib/site";
import { listStories } from "@/lib/stories";

/** 30 tin mới nhất cho trình đọc RSS. */
export async function GET() {
  await connection(); // đọc tin lúc có người mở, không phải lúc build
  const { stories } = await listStories({ page: 1 });
  return new Response(rssFeed(SITE, siteUrl().origin, stories), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
