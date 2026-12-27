import { MOLECULES } from "@/lib/molecules";

/** Tên và công thức của phân tử đang hiện ở nền. */
export function Specimen({ index }: { index: number }) {
  const { name, formula } = MOLECULES[index];
  return (
    <p className="specimen">{name} <span>{formula.split(/(\d+)/).map((p, i) => (i % 2 ? <sub key={i}>{p}</sub> : p))}</span></p>
  );
}
