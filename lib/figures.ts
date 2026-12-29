import type { Region, Story, Topic } from "./news";

/** Hình 3D. Tọa độ phân tử nằm ở components/molecule-data.ts; hình thuốc dựng trong components/medicine.ts. */
export const FIGURES = {
  aspirin: { name: "Aspirin", formula: "C9H8O4" },
  artemisinin: { name: "Artemisinin", formula: "C15H22O5" },
  penicillin: { name: "Penicillin G", formula: "C16H18N2O4S" },
  capsule: { name: "Viên nang", formula: "" },
  tablet: { name: "Viên nén", formula: "" },
  vial: { name: "Lọ thuốc tiêm", formula: "" },
} as const;

export type Figure = keyof typeof FIGURES;

const POSES = 3;

/** Ảnh chụp sẵn của hình 3D. Mỗi tin luôn giữ một góc nhìn; không có slug thì lấy góc 1, trùng với lúc hình 3D bắt đầu. */
export function figureImage(figure: Figure, slug = ""): string {
  let sum = 0;
  for (const c of slug) sum = (sum * 31 + c.codePointAt(0)!) % 9973;
  return `/hinh/${figure}-${(sum % POSES) + 1}.webp`;
}

const word = (list: string) => new RegExp(`(?<!\\p{L})(?:${list})(?!\\p{L})`, "u");
const SUBSTANCE = word("hoạt chất|nguyên liệu|dược chất|dược liệu|tá dược|api");
const MEDICINE = word("thuốc(?! lá| trừ sâu| nhuộm| nổ)|biệt dược|vaccine|vắc[- ]?xin|viên (?:nang|nén|sủi)|kháng sinh");
const FORMS: [Figure, RegExp][] = [
  ["vial", word("tiêm|truyền tĩnh mạch|đóng lọ|insulin")],
  ["capsule", word("viên nang")],
  ["tablet", word("viên nén|viên sủi|bao phim")],
];
const VACCINE = word("vaccine|vắc[- ]?xin");
const MEDICINE_TOPICS: Topic[] = ["approval", "registration", "recall_safety", "patent_generic", "tender_pricing", "supply_chain"];

/**
 * Tin nói về hoạt chất, nguyên liệu thì dùng phân tử; nói về thuốc thì dùng hình thuốc.
 * Tin không nói rõ dạng thuốc thì tránh trùng hình `previous` của ô tin liền trước.
 * Nhắc tới cả hai thì tính theo từ xuất hiện trước, tiêu đề trước tóm tắt. Không nhắc tới thì theo chủ đề.
 */
export function figureOf(s: Pick<Story, "title" | "summary" | "region" | "topic">, previous?: Figure): Figure {
  const text = `${s.title}. ${s.summary}`.normalize("NFC").toLowerCase();
  const at = (r: RegExp) => { const i = text.search(r); return i < 0 ? Infinity : i; };
  const [substance, medicine] = [at(SUBSTANCE), at(MEDICINE)];
  if (substance < medicine || (medicine === Infinity && !MEDICINE_TOPICS.includes(s.topic))) {
    if (/aspirin/.test(text)) return "aspirin";
    if (/penicil/.test(text)) return "penicillin";
    if (/artemisinin|artesunat/.test(text)) return "artemisinin";
    return ({ vietnam: "artemisinin", world: "penicillin" } satisfies Record<Region, Figure>)[s.region];
  }
  if (VACCINE.test(s.title.toLowerCase())) return "vial";
  const [form, first] = FORMS.map(([f, r]) => [f, at(r)] as const).sort((a, b) => a[1] - b[1])[0];
  if (first < Infinity) return form;
  const usual = s.region === "vietnam" ? "tablet" : "capsule";
  return usual !== previous ? usual : usual === "tablet" ? "capsule" : "tablet";
}

const MOLECULES: Figure[] = ["artemisinin", "aspirin", "penicillin"];

/** Hình khác vẫn hợp với tin, dùng khi hai thẻ liền nhau trùng hình. Tin nêu đích danh hoạt chất hoặc dạng thuốc thì giữ nguyên. */
export function otherFigure(s: Parameters<typeof figureOf>[0], figure: Figure): Figure {
  const i = MOLECULES.indexOf(figure);
  if (i < 0) return figureOf(s, figure);
  const named = /aspirin|penicil|artemisinin|artesunat/.test(`${s.title}. ${s.summary}`.toLowerCase());
  return named ? figure : MOLECULES[(i + 1) % MOLECULES.length];
}
