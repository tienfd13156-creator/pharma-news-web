/** Mỗi mục tin trên trang chủ có một phân tử. Tọa độ nằm ở components/molecule-data.ts, cùng thứ tự. */
export const MOLECULES = [
  { name: "Aspirin", formula: "C9H8O4" },
  { name: "Artemisinin", formula: "C15H22O5" },
  { name: "Penicillin G", formula: "C16H18N2O4S" },
] as const;

export const MOLECULE_OF = { top: 0, vietnam: 1, world: 2 } as const;
