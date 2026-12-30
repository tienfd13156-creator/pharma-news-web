import type { Metadata, Viewport } from "next";
import { Radio_Canada } from "next/font/google";
import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { ThemeToggle } from "@/components/theme-toggle";
import { SITE } from "@/lib/site";
import "./globals.css";

// Chữ I, l và số 1 khác hẳn nhau, cần cho số lô và số đăng ký. Trục wdth để thu hẹp tiêu đề dài.
const font = Radio_Canada({ subsets: ["vietnamese", "latin", "latin-ext"], axes: ["wdth"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  alternates: { types: { "application/rss+xml": "/rss.xml" } },
};

/** Màu thanh trình duyệt trên điện thoại, trùng --brand trong globals.css. */
export const viewport: Viewport = { themeColor: "#0a3556" };

// Chạy trước khi vẽ để không nháy sai màu.
const THEME = `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={font.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <a className="skip button" href="#noi-dung">Tới nội dung</a>
        <header className="site">
          <Link href="/">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <g transform="rotate(45 12 12)">
                <path d="M7 11.4V6a5 5 0 0 1 10 0v5.4z" fill="currentColor" />
                <path d="M7 12.6V18a5 5 0 0 0 10 0v-5.4z" fill="currentColor" opacity=".55" />
              </g>
            </svg>
            Pharma News
          </Link>
          <ThemeToggle />
        </header>
        <div id="noi-dung" tabIndex={-1}>{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
