import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group,
  InstancedMesh, MathUtils, Matrix4, MeshPhysicalMaterial, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Points,
  PointsMaterial, Quaternion, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Figure } from "@/lib/figures";
import { createMedicine } from "./medicine";
import { MOLECULE_DATA, type Atom } from "./molecule-data";

const RADIUS: Record<Atom[0], number> = { C: 0.42, H: 0.24, O: 0.44, N: 0.44, S: 0.56 };
/** bg phải trùng --bg trong globals.css. Nguyên tử theo quy ước màu CPK: cacbon xám, oxy đỏ, nitơ xanh, lưu huỳnh vàng, hydro trắng. */
const PALETTE = {
  dark: { C: "#7d8c99", H: "#f2f7fb", O: "#ff5a4d", N: "#5c8dff", S: "#ffd23f", bond: "#5b6f80", bg: "#0b1721", shell: "#2f86d6", pill: "#dfe9f1", score: "#6b8294", label: "#dbe6ee", glass: "#5fa8de" },
  light: { C: "#54626e", H: "#ffffff", O: "#d92d20", N: "#1f5fd6", S: "#e5a50a", bond: "#a7b6c2", bg: "#f1f5f8", shell: "#0b5a9d", pill: "#dbe8f4", score: "#4f7396", label: "#ffffff", glass: "#8fc1e6" },
};
const BOND = 0.11;
const HALO = 3.2;
/** Lớp vẽ rộng gấp mấy lần khung .specimen, trùng với globals.css; phần rộng thêm để nguyên tử tỏa ra khi đổi hình. */
const FRAME = 1.6;
const MORPH = 1.1; // số giây đổi từ hình này sang hình khác
const ATOMS = Math.max(...MOLECULE_DATA.map((m) => m.atoms.length));
const BONDS = Math.max(...MOLECULE_DATA.map((m) => m.bonds.length));
const UP = new Vector3(0, 1, 0);

const fract = (n: number) => n - Math.floor(n);
const noise = (i: number, k: number) => fract(Math.sin(i * 127.1 + k * 311.7) * 43758.5453) * 2 - 1;

/** reach: từ tâm ra xa nhất bao nhiêu, để thu phóng cho hình xoay hướng nào cũng nằm gọn trong khung. */
type Shape = { bonds: [number, number][]; el: Atom[0][]; size: number[]; pos: Vector3[]; glow: number; reach: number };

/** Nguyên tử thừa của phân tử nhỏ hơn thì ẩn (cỡ 0) ở quanh rìa để bay vào khi đổi hình. */
const [aspirin, artemisinin, penicillin] = MOLECULE_DATA.map(({ atoms, bonds }): Shape => ({
  bonds,
  glow: 1,
  reach: Math.max(...atoms.map(([e, x, y, z]) => Math.max(Math.hypot(x, z), Math.abs(y)) + RADIUS[e])),
  el: Array.from({ length: ATOMS }, (_, i) => atoms[i]?.[0] ?? "H"),
  size: Array.from({ length: ATOMS }, (_, i) => (atoms[i] ? RADIUS[atoms[i][0]] : 0)),
  pos: Array.from({ length: ATOMS }, (_, i) =>
    atoms[i] ? new Vector3(atoms[i][1], atoms[i][2], atoms[i][3]) : new Vector3(noise(i, 1), noise(i, 2), noise(i, 3)).setLength(7)),
}));
const SCATTER = Array.from({ length: ATOMS }, (_, i) => new Vector3(noise(i, 4), noise(i, 5), noise(i, 6)).multiplyScalar(2.4));

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,.35)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** Quầng sáng quanh từng nguyên tử, chỉ hiện ở nền tối. */
function createHalo(map: CanvasTexture) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(ATOMS * 3), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(ATOMS * 3), 3));
  const material = new PointsMaterial({ size: HALO, map, vertexColors: true, transparent: true, opacity: 0.3, blending: AdditiveBlending, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/** Vẽ vào khung `host`; `data-figure` của khung quyết định hình, đổi giá trị thì hình cũ tan ra và ráp thành hình mới. */
export function startScene(host: HTMLElement): () => void {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping; // giữ chi tiết ở viên thuốc trắng, không bị cháy sáng
  const canvas = renderer.domElement;
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 20;
  const view = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.position.z; // bề rộng nhìn thấy

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();
  const key = new DirectionalLight("#ffffff");
  key.position.set(4, 6, 8);
  const rim = new DirectionalLight("#6db4ff");
  rim.position.set(-7, -3, -5);
  scene.add(key, rim);

  const ball = new SphereGeometry(1, 40, 28);
  const stick = new CylinderGeometry(1, 1, 1, 14, 1, true);
  const atomMat = new MeshPhysicalMaterial({ roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
  const bondMat = new MeshPhysicalMaterial({ roughness: 0.3, metalness: 0.5 });
  const atoms = new InstancedMesh(ball, atomMat, ATOMS);
  const bonds = new InstancedMesh(stick, bondMat, BONDS * 2);
  atoms.frustumCulled = bonds.frustumCulled = false;
  const glow = glowTexture();
  const halo = createHalo(glow);
  const medicine = createMedicine();
  const beads = medicine.beads(ATOMS);
  const filled = (kind: keyof typeof beads): Shape => ({
    bonds: [], glow: 0, reach: 4.6, pos: beads[kind].pos, size: Array(ATOMS).fill(beads[kind].size),
    el: Array.from({ length: ATOMS }, (_, i) => (kind === "vial" || i % 3 ? "H" : "N")),
  });
  const shapes: Record<Figure, Shape> = { aspirin, artemisinin, penicillin, capsule: filled("capsule"), tablet: filled("tablet"), vial: filled("vial") };
  const body = new Group();
  body.add(atoms, bonds, halo, ...Object.values(medicine.groups));
  scene.add(body);

  // Sáng / tối
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  const colors: Record<Atom[0], Color> = { C: new Color(), H: new Color(), O: new Color(), N: new Color(), S: new Color() };
  function paint() {
    const chosen = document.documentElement.dataset.theme;
    const dark = chosen ? chosen === "dark" : systemDark.matches;
    const p = PALETTE[dark ? "dark" : "light"];
    for (const e of Object.keys(colors) as Atom[0][]) colors[e].set(p[e]);
    bondMat.color.set(p.bond);
    medicine.paint(p);
    renderer.setClearColor(p.bg, 1);
    scene.environmentIntensity = dark ? 0.5 : 0.75;
    key.intensity = dark ? 1.8 : 1.5;
    rim.intensity = dark ? 4 : 1.5;
    halo.visible = dark;
    wake();
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wanted = () => host.dataset.figure as Figure;
  let [from, to] = [wanted(), wanted()]; // đang đổi từ hình nào sang hình nào
  let t = 1; // 0 là hình cũ, 1 là hình mới

  let drawn = 0;
  /** Thu phóng cho hình vừa khung, xoay hướng nào cũng không chạm mép. */
  function fit() {
    const width = canvas.clientWidth;
    const ratio = Math.min(devicePixelRatio, 2);
    if (drawn !== width * ratio) {
      drawn = width * ratio;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, width, false);
    }
    body.scale.setScalar((0.47 * view) / FRAME / MathUtils.lerp(shapes[from].reach, shapes[to].reach, t));
    halo.material.size = HALO * body.scale.x; // cỡ điểm không tự co theo nhóm
  }

  const at = Array.from({ length: ATOMS }, () => new Vector3());
  const mat = new Matrix4();
  const quat = new Quaternion();
  const dir = new Vector3();
  const mid = new Vector3();
  const scale = new Vector3();
  const tint = new Color();

  function shape() {
    const [a, b] = [shapes[from], shapes[to]];
    for (const [name, group] of Object.entries(medicine.groups)) {
      const k = MathUtils.smoothstep(name === to ? t : name === from ? 1 - t : 0, 0.45, 0.95);
      group.visible = k > 0.001;
      group.scale.setScalar(k);
    }
    const haloPos = halo.geometry.getAttribute("position");
    const haloColor = halo.geometry.getAttribute("color");
    for (let i = 0; i < ATOMS; i++) {
      const ti = MathUtils.smootherstep(t, 0.12 * (noise(i, 10) + 1), 1 - 0.12 * (noise(i, 11) + 1));
      at[i].lerpVectors(a.pos[i], b.pos[i], ti).addScaledVector(SCATTER[i], Math.sin(Math.PI * ti));
      const r = MathUtils.lerp(a.size[i], b.size[i], ti);
      atoms.setMatrixAt(i, mat.compose(at[i], quat.identity(), scale.setScalar(r)));
      atoms.setColorAt(i, tint.lerpColors(colors[a.el[i]], colors[b.el[i]], ti));
      haloPos.setXYZ(i, at[i].x, at[i].y, at[i].z);
      const g = (r / 0.45) * MathUtils.lerp(a.glow, b.glow, ti);
      haloColor.setXYZ(i, tint.r * g, tint.g * g, tint.b * g);
    }
    const link = (mol: Shape, offset: number, strength: number) => {
      for (let i = 0; i < BONDS; i++) {
        const pair = mol.bonds[i];
        const r = pair ? BOND * MathUtils.clamp(strength, 0, 1) : 0;
        if (r < 0.001) { bonds.setMatrixAt(offset + i, mat.makeScale(0, 0, 0)); continue; }
        const [p, q] = [at[pair[0]], at[pair[1]]];
        dir.subVectors(q, p);
        const length = dir.length();
        quat.setFromUnitVectors(UP, dir.divideScalar(length));
        bonds.setMatrixAt(offset + i, mat.compose(mid.addVectors(p, q).multiplyScalar(0.5), quat, scale.set(r, length, r)));
      }
    };
    link(a, 0, 1 - t * 4);
    link(b, BONDS, t * 4 - 3);
    atoms.instanceMatrix.needsUpdate = bonds.instanceMatrix.needsUpdate = true;
    atoms.instanceColor!.needsUpdate = haloPos.needsUpdate = haloColor.needsUpdate = true;
  }

  const pointer = { x: 0, y: 0 };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  };

  let frame = 0;
  let last = 0;
  let spin = 0;
  let seen = true; // khung cuộn khỏi màn hình thì ngừng vẽ cho đỡ tốn pin
  function draw(time: number) {
    frame = 0;
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    const still = calm.matches;
    if (wanted() !== to) {
      if (t > 0.5) from = to;
      to = wanted();
      t = 0;
    }
    t = still ? 1 : Math.min(t + dt / MORPH, 1);
    if (!still) {
      spin += dt * 0.22;
      body.rotation.x = MathUtils.damp(body.rotation.x, 0.25 + pointer.y * 0.35, 4, dt);
      body.rotation.z = Math.sin(spin * 0.8) * 0.12;
    }
    body.rotation.y = Math.sin(spin) * 0.6 + MathUtils.smootherstep(t, 0, 1) * Math.PI * 2 + (still ? 0 : pointer.x * 0.4);
    fit();
    shape();
    renderer.render(scene, camera);
    host.toggleAttribute("data-ready", true);
    host.toggleAttribute("data-morph", t < 1); // ẩn tên hình để nguyên tử không bay ngang sau chữ
    if (!still) wake();
  }
  const covered = () => !host.closest("dialog") && document.querySelector("dialog[open]") !== null;
  function wake() {
    if (!frame && seen && !covered() && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const onVisible = () => { last = performance.now(); wake(); };

  const themeWatch = new MutationObserver(paint);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const figureWatch = new MutationObserver(wake);
  figureWatch.observe(host, { attributes: true, attributeFilter: ["data-figure"] });
  const seenWatch = new IntersectionObserver((list) => { seen = list.at(-1)!.isIntersecting; onVisible(); });
  seenWatch.observe(host);
  const sizeWatch = new ResizeObserver(wake);
  sizeWatch.observe(host);
  systemDark.addEventListener("change", paint);
  calm.addEventListener("change", wake);
  addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  document.addEventListener("close", onVisible, true); // đóng Điểm tin nhanh thì vẽ tiếp
  host.append(canvas);
  paint();

  return () => {
    cancelAnimationFrame(frame);
    themeWatch.disconnect();
    figureWatch.disconnect();
    seenWatch.disconnect();
    sizeWatch.disconnect();
    systemDark.removeEventListener("change", paint);
    calm.removeEventListener("change", wake);
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisible);
    document.removeEventListener("close", onVisible, true);
    medicine.dispose();
    atoms.dispose();
    bonds.dispose();
    for (const d of [ball, stick, atomMat, bondMat, glow, env, halo.geometry, halo.material]) d.dispose();
    renderer.dispose();
    canvas.remove();
    host.removeAttribute("data-morph");
    host.removeAttribute("data-ready");
  };
}
