import { FIGURES, type Figure } from "@/lib/figures";

/** Tên hình đang hiện ở nền, kèm công thức nếu là phân tử. */
export function Specimen({ figure }: { figure: Figure }) {
  const { name, formula } = FIGURES[figure];
  return (
    <p className="specimen">{name}{formula && <span>{formula.split(/(\d+)/).map((p, i) => (i % 2 ? <sub key={i}>{p}</sub> : p))}</span>}</p>
  );
}
