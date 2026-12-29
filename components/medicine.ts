import {
  CapsuleGeometry, CylinderGeometry, type BufferGeometry, Group, LatheGeometry, type Material, Mesh, MeshPhysicalMaterial,
  SphereGeometry, Vector2, Vector3,
} from "three";

/** Màu do molecule-scene.ts đặt theo giao diện sáng hoặc tối. */
export type MedicineColors = { shell: string; pill: string; score: string; label: string; glass: string };

/** Ba dạng thuốc, cùng cỡ với phân tử (khoảng 9 đơn vị). Hạt bên trong là chính các nguyên tử bay vào. */
export function createMedicine() {
  const shell = new MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1 });
  const clear = new MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false });
  const pill = new MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  const glass = new MeshPhysicalMaterial({ roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.42, depthWrite: false });
  const score = new MeshPhysicalMaterial({ roughness: 0.6 });
  const label = new MeshPhysicalMaterial({ roughness: 0.55 });
  const metal = new MeshPhysicalMaterial({ color: "#c9d3d6", roughness: 0.3, metalness: 0.85 });
  const owned: (BufferGeometry | Material)[] = [shell, clear, pill, score, label, glass, metal];
  const add = (to: Group, geometry: BufferGeometry, material: Material, y = 0) => {
    owned.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.position.y = y;
    to.add(mesh);
    return mesh;
  };

  // Viên nang: nắp đục úp lên thân trong nhìn thấy hạt.
  const capsule = new Group();
  add(capsule, new CylinderGeometry(1.95, 1.95, 2.9, 48, 1, true), shell, 1.35);
  add(capsule, new SphereGeometry(1.95, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), shell, 2.8);
  add(capsule, new CapsuleGeometry(1.82, 5.4, 16, 48), clear, -0.1);
  capsule.rotation.z = -0.65;

  // Viên nén hai mặt lồi: hai nửa úp quanh một lõi sẫm hơn, khe hở giữa hai nửa là rãnh bẻ.
  const tablet = new Group();
  const face = Array.from({ length: 9 }, (_, i) => [i * 0.36, 1.1 - 0.3 * (i / 8) ** 2]);
  const side = [...face, [3.2, 0.66], [3.42, 0.48], [3.5, 0.26]];
  const outline = [...side, ...side.map(([x, y]) => [x, -y]).reverse()].map(([x, y]) => new Vector2(x, y)).reverse();
  for (const s of [1, -1]) add(tablet, new LatheGeometry(outline, 48, (-s * Math.PI) / 2, Math.PI), pill).position.z = s * 0.07;
  add(tablet, new LatheGeometry(outline, 48), score).scale.set(0.97, 0.9, 0.97);
  tablet.rotation.set(0.95, 0, -0.35);

  // Lọ thuốc tiêm: thủy tinh, nắp nhôm, bột ở đáy.
  const vial = new Group();
  const wall = [[0, -4], [2.1, -4], [2.3, -3.8], [2.3, 1.2], [2.05, 1.8], [1.15, 2.4], [1.05, 3.1]];
  add(vial, new LatheGeometry(wall.map(([x, y]) => new Vector2(x, y)), 64), glass);
  add(vial, new CylinderGeometry(2.33, 2.33, 2, 64, 1, true), label, -0.4);
  add(vial, new CylinderGeometry(2.34, 2.34, 0.4, 64, 1, true), shell, -1.1);
  add(vial, new CylinderGeometry(1.4, 1.4, 1, 48), metal, 3.4);
  add(vial, new CylinderGeometry(1.45, 1.45, 0.35, 48), shell, 4.05);
  vial.rotation.z = 0.14;

  const n = (i: number, k: number) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return s - Math.floor(s); };
  /** Hạt rải đều trong một khối trụ, đã xoay theo hình. */
  const beads = (group: Group, count: number, radius: number, low: number, high: number) => {
    group.updateMatrix();
    return Array.from({ length: count }, (_, i) => {
      const [r, a] = [radius * Math.sqrt(n(i, 1)), n(i, 2) * Math.PI * 2];
      return new Vector3(Math.cos(a) * r, low + ((high - low) * (i + 0.5)) / count, Math.sin(a) * r).applyMatrix4(group.matrix);
    });
  };

  return {
    groups: { capsule, tablet, vial },
    beads: (count: number) => ({
      capsule: { pos: beads(capsule, count, 1.35, -3.6, 0.2), size: 0.4 },
      tablet: { pos: beads(tablet, count, 2, -0.3, 0.3), size: 0 },
      vial: { pos: beads(vial, count, 1.75, -3.6, -2.1), size: 0.38 },
    }),
    paint(c: MedicineColors) {
      shell.color.set(c.shell);
      clear.color.set(c.glass);
      pill.color.set(c.pill);
      score.color.set(c.score);
      label.color.set(c.label);
      glass.color.set(c.glass);
    },
    dispose: () => owned.forEach((o) => o.dispose()),
  };
}
