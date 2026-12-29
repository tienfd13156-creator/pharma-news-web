import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group,
  InstancedMesh, MathUtils, Matrix4, MeshPhysicalMaterial, NormalBlending, PerspectiveCamera, PMREMGenerator, Points,
  PointsMaterial, Quaternion, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Figure } from "@/lib/figures";
import { createMedicine } from "./medicine";
import { MOLECULE_DATA, type Atom } from "./molecule-data";

const RADIUS: Record<Atom[0], number> = { C: 0.42, H: 0.24, O: 0.44, N: 0.44, S: 0.56 };
/** bg phải trùng --bg trong globals.css. */
const PALETTE = {
  dark: { C: "#4a9df0", H: "#e6f0fb", O: "#ff5f56", N: "#c08bff", S: "#fff07a", bond: "#7d9cc0", dust: "#8fc4ff", bg: "#0a1a30", shell: "#3b8fe6", pill: "#bcd6f2", score: "#0b5cad", label: "#d6e2f0", glass: "#5f9fdc" },
  light: { C: "#1668c1", H: "#ffffff", O: "#e5484d", N: "#8a3fd1", S: "#e8a100", bond: "#9fb0c6", dust: "#1668c1", bg: "#eef3f9", shell: "#1668c1", pill: "#b4d0ee", score: "#0b5cad", label: "#ffffff", glass: "#86b4dc" },
};
const BOND = 0.11;
const HALO = 3.2;
const DUST = 260;
const ATOMS = Math.max(...MOLECULE_DATA.map((m) => m.atoms.length));
const BONDS = Math.max(...MOLECULE_DATA.map((m) => m.bonds.length));
const UP = new Vector3(0, 1, 0);

const fract = (n: number) => n - Math.floor(n);
const noise = (i: number, k: number) => fract(Math.sin(i * 127.1 + k * 311.7) * 43758.5453) * 2 - 1;

type Shape = { bonds: [number, number][]; el: Atom[0][]; size: number[]; pos: Vector3[]; glow: number };

/** Nguyên tử thừa của phân tử nhỏ hơn thì ẩn (cỡ 0) ở quanh rìa để bay vào khi đổi hình. */
const [aspirin, artemisinin, penicillin] = MOLECULE_DATA.map(({ atoms, bonds }): Shape => ({
  bonds,
  glow: 1,
  el: Array.from({ length: ATOMS }, (_, i) => atoms[i]?.[0] ?? "H"),
  size: Array.from({ length: ATOMS }, (_, i) => (atoms[i] ? RADIUS[atoms[i][0]] : 0)),
  pos: Array.from({ length: ATOMS }, (_, i) =>
    atoms[i] ? new Vector3(atoms[i][1], atoms[i][2], atoms[i][3]) : new Vector3(noise(i, 1), noise(i, 2), noise(i, 3)).setLength(7)),
}));
const SCATTER = Array.from({ length: ATOMS }, (_, i) => new Vector3(noise(i, 4), noise(i, 5), noise(i, 6)).multiplyScalar(3.4));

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

function cloud(count: number, size: number, map: CanvasTexture) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(count * 3), 3));
  const material = new PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

export function startScene(host: HTMLElement): () => void {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  host.append(renderer.domElement);
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 20;

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04);
  scene.environment = env.texture;
  room.dispose();
  pmrem.dispose();
  const key = new DirectionalLight("#ffffff", 2);
  key.position.set(4, 6, 8);
  const rim = new DirectionalLight();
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
  const halo = cloud(ATOMS, HALO, glow);
  const dust = cloud(DUST, 0.16, glow);
  const medicine = createMedicine();
  const beads = medicine.beads(ATOMS);
  const filled = (kind: keyof typeof beads): Shape => ({
    bonds: [], glow: 0, pos: beads[kind].pos, size: Array(ATOMS).fill(beads[kind].size),
    el: Array.from({ length: ATOMS }, (_, i) => (kind === "vial" || i % 3 ? "H" : "C")),
  });
  const shapes: Record<Figure, Shape> = { aspirin, artemisinin, penicillin, capsule: filled("capsule"), tablet: filled("tablet"), vial: filled("vial") };
  const body = new Group();
  body.add(atoms, bonds, halo, ...Object.values(medicine.groups));
  scene.add(body, dust);
  const dustPos = dust.geometry.getAttribute("position");
  for (let i = 0; i < DUST; i++) dustPos.setXYZ(i, noise(i, 7) * 16, noise(i, 8) * 10, noise(i, 9) * 8 - 2);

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
    scene.environmentIntensity = dark ? 0.55 : 1;
    rim.color.set(dark ? "#5fb0ff" : "#7a6bff");
    rim.intensity = dark ? 5 : 1.5;
    halo.visible = dark;
    halo.material.blending = AdditiveBlending;
    halo.material.opacity = 0.4;
    dust.material.blending = dark ? AdditiveBlending : NormalBlending;
    dust.material.opacity = dark ? 0.8 : 0.35;
    const c = new Color(p.dust);
    const attr = dust.geometry.getAttribute("color");
    for (let i = 0; i < DUST; i++) attr.setXYZ(i, c.r, c.g, c.b);
    attr.needsUpdate = true;
    dust.material.needsUpdate = true;
    wake();
  }

  // Phần tử .stage bao quanh quyết định hình; đổi tin thì hình cũ biến thành hình mới.
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = host.closest<HTMLElement>(".stage");
  let now = 0; // vị trí trong `order`, phần lẻ là đang đổi hình
  let order: Figure[] = [];
  function target() {
    const next = (stage?.dataset.figure ?? "aspirin") as Figure;
    if (next !== order.at(-1)) {
      const old = order[Math.round(now)];
      order = old ? [old, next] : [next];
      now = 0;
    }
    return order.length - 1;
  }

  const at = Array.from({ length: ATOMS }, () => new Vector3());
  const mat = new Matrix4();
  const quat = new Quaternion();
  const dir = new Vector3();
  const mid = new Vector3();
  const scale = new Vector3();
  const tint = new Color();

  function shape(m: number) {
    const from = Math.floor(m);
    const [figA, figB] = [order[from], order[Math.min(from + 1, order.length - 1)]];
    const [a, b] = [shapes[figA], shapes[figB]];
    // Hai mục liền nhau cùng hình thì giữ nguyên.
    const t = figA === figB ? 0 : m - from;
    for (const [name, group] of Object.entries(medicine.groups)) {
      const k = MathUtils.smoothstep(name === figA ? 1 - t : name === figB ? t : 0, 0.45, 0.95);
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

  // w = 0 khi khung bị ẩn bằng CSS: ngừng vẽ cho đỡ tốn pin.
  let [w, h] = [0, 0];
  const goal = { x: 0, y: 0, scale: 1 };
  function resize() {
    const first = !w;
    [w, h] = [host.clientWidth, host.clientHeight];
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (first) place(1);
    wake();
  }
  /** Tiến dần tới vị trí của kiểu trang hiện tại; amount = 1 là tới ngay. */
  function place(amount: number) {
    const view = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const px = view / h;
    if (host.dataset.view === "tile") Object.assign(goal, { x: 0, y: 0, scale: Math.min(1.4, (Math.min(w, h * 1.15) * px) / 11) });
    else if (w >= 1000) Object.assign(goal, { x: view * camera.aspect * 0.25, y: 0, scale: Math.min(1.1, (w * px * 0.46) / 11) });
    else if (host.dataset.view === "corner") Object.assign(goal, { x: (w / 2 - 84) * px, y: (h / 2 - 118 + scrollY) * px, scale: (150 * px) / 11 });
    else Object.assign(goal, { x: 0, y: view * 0.285, scale: Math.min(1, (w * px * 0.66) / 11) });
    body.position.x = MathUtils.lerp(body.position.x, goal.x, amount);
    body.position.y = MathUtils.lerp(body.position.y, goal.y, amount);
    body.scale.setScalar(MathUtils.lerp(body.scale.x, goal.scale, amount));
    halo.material.size = HALO * body.scale.x; // cỡ điểm không tự co theo nhóm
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
  let seen = true; // cuộn qua khỏi ô tin chính thì ngừng vẽ
  now = target();
  function draw(time: number) {
    frame = 0;
    const dt = Math.min((time - last) / 1000, 0.05);
    last = time;
    const still = calm.matches;
    place(still || (host.dataset.view === "corner" && Math.abs(body.scale.x - goal.scale) < 0.01) ? 1 : 1 - Math.exp(-6 * dt));
    const goalNow = target(); // có thể đặt lại now khi vừa chuyển trang
    now = still ? goalNow : MathUtils.damp(now, goalNow, 7, dt);
    if (!still) {
      spin += dt * 0.22;
      body.rotation.x = MathUtils.damp(body.rotation.x, 0.25 + pointer.y * 0.35, 4, dt);
      body.rotation.z = Math.sin(spin * 0.8) * 0.12;
      dust.rotation.y = spin * 0.12;
      dust.position.y = MathUtils.damp(dust.position.y, (scrollY / innerHeight) * 0.5 % 4, 4, dt);
    }
    body.rotation.y = Math.sin(spin) * 0.6 + now * Math.PI * 2 + (still ? 0 : pointer.x * 0.4);
    shape(now);
    renderer.render(scene, camera);
    if (!still) wake();
  }
  const covered = () => !host.closest("dialog") && document.querySelector("dialog[open]") !== null;
  function wake() {
    if (!frame && w && seen && !covered() && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const onVisible = () => { last = performance.now(); wake(); };

  const themeWatch = new MutationObserver(paint);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const figureWatch = new MutationObserver(wake);
  if (stage) figureWatch.observe(stage, { attributes: true, attributeFilter: ["data-figure"] });
  const seenWatch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; onVisible(); });
  seenWatch.observe(host);
  const sizeWatch = new ResizeObserver(resize);
  sizeWatch.observe(host);
  systemDark.addEventListener("change", paint);
  calm.addEventListener("change", wake);
  addEventListener("scroll", wake, { passive: true });
  addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisible);
  document.addEventListener("close", onVisible, true); // đóng Điểm tin nhanh thì vẽ tiếp
  paint();
  resize();
  host.dataset.ready = "";

  return () => {
    cancelAnimationFrame(frame);
    themeWatch.disconnect();
    figureWatch.disconnect();
    seenWatch.disconnect();
    sizeWatch.disconnect();
    systemDark.removeEventListener("change", paint);
    calm.removeEventListener("change", wake);
    removeEventListener("scroll", wake);
    removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisible);
    document.removeEventListener("close", onVisible, true);
    medicine.dispose();
    atoms.dispose();
    bonds.dispose();
    for (const d of [ball, stick, atomMat, bondMat, glow, env, halo.geometry, halo.material, dust.geometry, dust.material]) d.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    delete host.dataset.ready;
  };
}
