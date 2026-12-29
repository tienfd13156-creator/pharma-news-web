"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { figureImage, FIGURES, type Figure } from "@/lib/figures";

/** Khung hình 3D, kèm tên và công thức nếu là phân tử. Ảnh chụp sẵn hiện ngay cùng chữ và ở lại trên máy không có WebGL;
 * Three.js tải sau rồi vẽ đè lên. Đổi `figure` thì hình cũ tan ra, ráp thành hình mới. */
export function Specimen({ figure }: { figure: Figure }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("./molecule-scene")
      .then(({ startScene }) => { if (!gone && ref.current) stop = startScene(ref.current); })
      .catch((e) => console.warn("Không bật được hình 3D", e));
    return () => { gone = true; stop?.(); };
  }, []);
  const { name, formula } = FIGURES[figure];
  return (
    <figure ref={ref} className="specimen" data-figure={figure}>
      <Image src={figureImage(figure)} alt="" width={480} height={480} unoptimized loading="eager" />
      <figcaption>{name}{formula && <span>{formula.split(/(\d+)/).map((p, i) => (i % 2 ? <sub key={i}>{p}</sub> : p))}</span>}</figcaption>
    </figure>
  );
}
