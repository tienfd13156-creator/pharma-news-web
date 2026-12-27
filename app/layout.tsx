import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";

const font = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "600", "800"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Pharma News", template: "%s | Pharma News" },
  description: "Tóm tắt tin ngành dược Việt Nam và thế giới mỗi ngày, luôn kèm nguồn gốc.",
};

// Chạy trước khi vẽ để không nháy sai màu.
const THEME = `try{const t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch{}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={font.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <a className="skip button" href="#noi-dung">Tới nội dung</a>
        <header className="site"><Link href="/">Pharma News</Link><ThemeToggle /></header>
        <div id="noi-dung" tabIndex={-1}>{children}</div>
      </body>
    </html>
  );
}
