import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const font = Be_Vietnam_Pro({ subsets: ["vietnamese", "latin"], weight: ["400", "600", "700"], variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "Pharma News", template: "%s | Pharma News" },
  description: "Tóm tắt tin ngành dược Việt Nam và thế giới mỗi ngày, luôn kèm nguồn gốc.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={font.variable}>
      <body>
        <header className="site"><Link href="/">Pharma News</Link></header>
        {children}
      </body>
    </html>
  );
}
