"use client";

import { useEffect, useRef } from "react";

/** Bật hình 3D cho các khung Specimen trong trang; thẻ div chỉ ghi lại hình đã sẵn sàng hay máy không vẽ được.
 * Three.js chỉ tải sau khi chữ đã hiện; máy không có WebGL vẫn đọc tin bình thường. */
export function MoleculeCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./molecule-scene")
      .then(({ startScene }) => { if (!gone && ref.current) stop = startScene(ref.current); })
      .catch((e) => {
        console.warn("Không bật được nền 3D", e);
        if (ref.current) ref.current.dataset.off = "";
      });
    return () => { gone = true; stop?.(); };
  }, []);
  return <div ref={ref} className="scene" hidden />;
}
