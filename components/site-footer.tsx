import Link from "next/link";
import { SITE } from "@/lib/site";

const ICONS = {
  terms: <><path d="M9 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3" /><path d="M9 3h6v3H9zM8.5 11h7M8.5 15h4.5" /></>,
  privacy: <><path d="M12 3l7.5 2.5V11c0 5-3.2 8.3-7.5 10-4.3-1.7-7.5-5-7.5-10V5.5z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  cookies: <><path d="M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4.5-4.5A4 4 0 0 1 12 3z" /><path d="M9 10h.01M8.5 15h.01M13 13h.01M15 17h.01" /></>,
  rss: <path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14M6 18h.01" />,
  mail: <path d="M3.5 6h17v12h-17zM4 6.5l8 6.5 8-6.5" />,
  phone: <path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.5-2.5L20 15v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1z" />,
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <section className="foot-about">
        <h2>{SITE.name}</h2>
        <p>{SITE.description}</p>
        <p className="muted small">Trang tổng hợp tin, không phải cơ quan báo chí. Tóm tắt do AI soạn, hãy đối chiếu nguồn gốc khi cần.</p>
        {SITE.publisher.map((line) => <p key={line} className="small">{line}</p>)}
      </section>
      {(SITE.email || SITE.phone) && (
        <section>
          <h2>Liên hệ</h2>
          {SITE.email && <a href={`mailto:${SITE.email}`}><Icon name="mail" />{SITE.email}</a>}
          {SITE.phone && <a href={`tel:${SITE.phone.replace(/[^\d+]/g, "")}`}><Icon name="phone" />{SITE.phone}</a>}
        </section>
      )}
      <nav aria-labelledby="foot-policy">
        <h2 id="foot-policy">Chính sách</h2>
        <Link href="/dieu-khoan"><Icon name="terms" />Điều khoản sử dụng</Link>
        <Link href="/bao-mat"><Icon name="privacy" />Chính sách bảo mật</Link>
        <Link href="/cookies"><Icon name="cookies" />Cookies</Link>
      </nav>
      <section>
        <h2>Theo dõi</h2>
        <a href="/rss.xml"><Icon name="rss" />RSS</a>
        {SITE.social.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a>)}
      </section>
    </footer>
  );
}
