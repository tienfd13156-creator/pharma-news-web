"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { useSince } from "@/components/new-badge";
import { Specimen } from "@/components/specimen";
import { Title } from "@/components/title";
import { digestOrder, type DigestCard } from "@/lib/digest";

const SWIPE = 48;

export function Digest({ cards }: { cards: DigestCard[] }) {
  const [open, setOpen] = useState(false);
  const since = useSince();
  if (!cards.length) return null;
  return (
    <>
      <button type="button" className="button primary digest-open" onClick={() => setOpen(true)}>Điểm tin nhanh</button>
      {/* Đặt ở body để không nhận màu nút của thanh trên đầu trang. */}
      {open && createPortal(<DigestDialog cards={digestOrder(cards, since)} since={since} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

/** Mỗi tin một thẻ, người đọc tự chuyển. Khung hình giữ nguyên nên hình 3D biến đổi theo tin. */
function DigestDialog({ cards, since, onClose }: { cards: DigestCard[]; since: number | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const card = cards[index];
  const last = index === cards.length - 1;

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    next.current?.focus();
  }, []);

  const go = (step: number) => setIndex((i) => Math.min(cards.length - 1, Math.max(0, i + step)));

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  }
  function onTouchStart(e: TouchEvent) {
    touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }
  function onTouchEnd(e: TouchEvent) {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x;
    const dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  }

  return (
    <dialog ref={dialog} className="digest" aria-label="Điểm tin nhanh"
      onClose={onClose} onKeyDown={onKeyDown} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="digest-head">
        <span className="digest-steps" aria-hidden="true">{cards.map((c, i) => <i key={c.slug} data-done={i <= index || undefined} />)}</span>
        <span className="small muted">Tin {index + 1}/{cards.length}</span>
        <button type="button" className="button" onClick={() => dialog.current?.close()}>Đóng</button>
      </header>
      <div className="art"><Specimen figure={card.figure} /></div>
      <div key={card.slug} className="digest-text" aria-live="polite">
        <p className="meta">
          {since !== null && card.at > since && <strong className="new">Mới</strong>}
          <span className={card.recall ? "warn" : undefined}>{card.topic}</span>
          <span>{card.region}</span>
          <span>{card.day}</span>
          <span>{card.source}</span>
        </p>
        <h2><Title text={card.title} /></h2>
        <h3>Vì sao quan trọng</h3>
        <p className="digest-why">{card.why}</p>
        <Link href={`/tin/${encodeURIComponent(card.slug)}`}>Đọc đầy đủ và xem nguồn</Link>
      </div>
      <footer className="digest-foot">
        <button type="button" className="button" onClick={() => go(-1)} disabled={index === 0}>Tin trước</button>
        <button ref={next} type="button" className="button primary" onClick={() => (last ? dialog.current?.close() : go(1))}>{last ? "Xong" : "Tin tiếp"}</button>
      </footer>
    </dialog>
  );
}
