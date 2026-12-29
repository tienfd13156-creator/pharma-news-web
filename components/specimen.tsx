import { FIGURES, type Figure } from "@/lib/figures";

/** Khung dành riêng cho hình 3D, kèm tên và công thức nếu là phân tử. molecule-scene.ts vẽ hình vào đúng khung này. */
export function Specimen({ figure }: { figure: Figure }) {
  const { name, formula } = FIGURES[figure];
  return (
    <figure className="specimen" data-figure={figure}>
      <figcaption>{name}{formula && <span>{formula.split(/(\d+)/).map((p, i) => (i % 2 ? <sub key={i}>{p}</sub> : p))}</span>}</figcaption>
    </figure>
  );
}
