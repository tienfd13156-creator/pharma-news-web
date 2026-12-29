"use client";

import { useEffect, useRef } from "react";

/** Hình 3D. Three.js chỉ tải sau khi chữ đã hiện; máy không có WebGL vẫn đọc tin bình thường.
 * page: nền cố định sau trang. corner: như page, nhưng trên màn hình hẹp thu nhỏ vào góc phải cạnh tiêu đề.
 * tile: nằm gọn trong ô tin chính. */
export function MoleculeCanvas({ view = "page" }: { view?: "page" | "corner" | "tile" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./molecule-scene")
      .then(({ startScene }) => { if (!gone && ref.current) stop = startScene(ref.current); })
      .catch((e) => console.warn("Không bật được nền 3D", e));
    return () => { gone = true; stop?.(); };
  }, []);
  return <div ref={ref} className="scene" data-view={view} aria-hidden="true" />;
}
