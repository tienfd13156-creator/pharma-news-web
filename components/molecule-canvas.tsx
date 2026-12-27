"use client";

import { useEffect, useRef } from "react";

/** Nền 3D cố định. Three.js chỉ tải sau khi chữ đã hiện; máy không có WebGL vẫn đọc tin bình thường.
 * corner: trên màn hình hẹp, thu nhỏ vào góc phải cạnh tiêu đề. */
export function MoleculeCanvas({ corner = false }: { corner?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./molecule-scene")
      .then(({ startScene }) => { if (!gone && ref.current) stop = startScene(ref.current); })
      .catch((e) => console.warn("Không bật được nền 3D", e));
    return () => { gone = true; stop?.(); };
  }, []);
  return <div ref={ref} className="scene" data-corner={corner || undefined} aria-hidden="true" />;
}
