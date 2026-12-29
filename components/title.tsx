/** Tiêu đề tin; cụm có gạch nối như 63/2026/TT-BYT hay GLP-1 luôn nằm trọn trên một dòng. */
export function Title({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span key={i} className="whole">{part}</span> : part));
}
