import type { NextRequest } from "next/server";
import { rssFeed } from "@/lib/rss";
import { SITE } from "@/lib/site";
import { listStories } from "@/lib/stories";

/** 30 tin mới nhất cho trình đọc RSS. */
export async function GET(request: NextRequest) {
  const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin;
  const { stories } = await listStories({ page: 1 });
  return new Response(rssFeed(SITE, origin, stories), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
