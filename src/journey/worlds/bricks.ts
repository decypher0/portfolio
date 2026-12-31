import * as THREE from 'three';
import { breathe } from './breathe';

type Cell = { x: number; y: number; z: number; order: number; eye: number; color: number; votes: Record<number, number> };
type Brick = { long: number; studs: number[]; color: number; now?: number; eye: number; x: number; y: number; z: number; shade: number; late: number; from: number[]; spin: number; up: number; first: number };
type Part = { bricks: Brick[]; boxes: THREE.InstancedMesh; studs: THREE.InstancedMesh; low: number; high: number; painted?: boolean };

const S = 0.075; // one brick
const PALETTE = ['#16131b', '#2f2a38', '#40363f', '#5c2430', '#7d452e', '#95593d', '#a96c4c', '#bd7d5b', '#fffaf2', '#b98a62', '#cf9f78', '#dfb48e', '#e6b450', '#4a2614', '#966a45'].map((c) => new THREE.Color(c));
const WHITE = 8, IRIS = 13, PUPIL = 0, SKIN = 6;

const lab = (c: THREE.Color) => { const q = c.clone().convertLinearToSRGB(), l = 0.3 * q.r + 0.59 * q.g + 0.11 * q.b; return [l * 1.4, q.r - l, q.b - l]; };
const LAB = PALETTE.map(lab);
const nearest = (c: THREE.Color, painted = false) => { const a = lab(c); let best = 0, low = 9; LAB.forEach((b, i) => { if (painted && [0, 3, 8, 12, 13].includes(i)) return; const d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < low) { low = d; best = i; } }); return best; };

const memo: Record<number, number> = {};

/** Which little cubes does a group's surface pass through, and what colour is each? */
async function cells(group: THREE.Group, eyes: THREE.Object3D[]) {
  const found = new Map<string, Cell>(), inside = new THREE.Matrix4(), a = new THREE.Vector3(), b = a.clone(), c = a.clone(), p = a.clone(), tone = new THREE.Color();
  group.updateMatrixWorld(true);
  const toGroup = group.matrixWorld.clone().invert();
  let order = 0;
  const meshes: THREE.Mesh[] = [];
  group.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.skip) meshes.push(o as THREE.Mesh); });
  for (const mesh of meshes) {
    order++;
    inside.multiplyMatrices(toGroup, mesh.matrixWorld);
    const { position, uv } = mesh.geometry.attributes, index = mesh.geometry.index, n = index ? index.count : position.count;
    const pixels = (mesh.material as THREE.MeshPhysicalMaterial).map?.userData.pixels as ImageData | undefined, solid = nearest((mesh.material as THREE.MeshPhysicalMaterial).color), eye = eyes.indexOf(mesh.parent!);
    const at = (i: number) => (index ? index.getX(i) : i);
    for (let i = 0; i < n; i += 3) {
      if (i % 3000 === 0) await breathe();
      const [ia, ib, ic] = [at(i), at(i + 1), at(i + 2)];
      a.fromBufferAttribute(position, ia).applyMatrix4(inside); b.fromBufferAttribute(position, ib).applyMatrix4(inside); c.fromBufferAttribute(position, ic).applyMatrix4(inside);
      const steps = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / (S * 0.6)));
      for (let j = 0; j <= steps; j++) for (let k = 0; k <= steps - j; k++) {
        const v = j / steps, w = k / steps, u = 1 - v - w;
        p.set(a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w, a.z * u + b.z * v + c.z * w);
        if (p.z < -0.55) continue;
        const x = Math.floor(p.x / S), y = Math.floor(p.y / S), z = Math.floor(p.z / S), key = `${x},${y},${z}`;
        let cell = found.get(key);
        if (!cell || cell.order < order) { cell = { x, y, z, order, eye, color: 0, votes: {} }; found.set(key, cell); }
        let color = solid;
        if (pixels) {
          const U = Math.min(pixels.width - 1, Math.floor((uv.getX(ia) * u + uv.getX(ib) * v + uv.getX(ic) * w) * pixels.width)), V = Math.min(pixels.height - 1, Math.floor((1 - (uv.getY(ia) * u + uv.getY(ib) * v + uv.getY(ic) * w)) * pixels.height)), q = (V * pixels.width + U) * 4;
          const rgb = (pixels.data[q] >> 3 << 10) | (pixels.data[q + 1] >> 3 << 5) | (pixels.data[q + 2] >> 3);
          color = memo[rgb] ??= nearest(tone.setRGB(pixels.data[q] / 255, pixels.data[q + 1] / 255, pixels.data[q + 2] / 255, THREE.SRGBColorSpace), true);
        }
        cell.votes[color] = (cell.votes[color] || 0) + 1;
      }
    }
  }
  for (const cell of found.values()) cell.color = +Object.entries(cell.votes).sort((m, n) => n[1] - m[1])[0][0];
  return found;
}

/** Rebuild the character's groups out of toy bricks. The eyes are bricks too, and change colour to look around and blink. */
export async function brickify(groups: THREE.Group[], eyes: THREE.Object3D[], sockets: THREE.Object3D[]) {
  const plastic = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  const box = new THREE.BoxGeometry(1, 1, 1), stud = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12); stud.translate(0, 0.6, 0);
  const parts: Part[] = [];
  for (const group of groups) {
    const found = await cells(group, eyes), used = new Set<string>(), bricks: Brick[] = [];
    group.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = false; });
    const has = (x: number, y: number, z: number) => found.has(`${x},${y},${z}`);
    // join neighbours of one colour into longer bricks, laid like a wall
    for (const cell of [...found.values()].sort((m, n) => m.y - n.y || m.z - n.z || m.x - n.x)) {
      const key = `${cell.x},${cell.y},${cell.z}`; if (used.has(key)) continue; used.add(key);
      let long = 1; const most = cell.eye >= 0 ? 1 : 2 + (Math.abs(cell.y * 7 + cell.z * 3 + cell.x) % 3 === 0 ? 1 : 0);
      while (long < most && !(long === 1 && (cell.x + cell.y) % 2 && Math.random() < 0.5)) {
        const next = found.get(`${cell.x + long},${cell.y},${cell.z}`);
        if (!next || next.color !== cell.color || next.eye >= 0 || used.has(`${next.x},${next.y},${next.z}`)) break;
        used.add(`${next.x},${next.y},${next.z}`); long++;
      }
      const studs: number[] = []; for (let i = 0; i < long; i++) if (!has(cell.x + i, cell.y + 1, cell.z)) studs.push(i - (long - 1) / 2);
      bricks.push({ long, studs, color: cell.color, eye: cell.eye, x: (cell.x + long / 2) * S, y: (cell.y + 0.5) * S, z: (cell.z + 0.5) * S,
        shade: 0.94 + Math.random() * 0.12, late: Math.random(), from: [(Math.random() - 0.5) * 7, 2 + Math.random() * 4, 1 + Math.random() * 4], spin: (Math.random() - 0.5) * 9, up: 0, first: 0 });
    }
    let total = 0; bricks.forEach((b) => { b.first = total; total += b.studs.length; });
    const boxes = new THREE.InstancedMesh(box, plastic, bricks.length), studs = new THREE.InstancedMesh(stud, plastic, total);
    for (const m of [boxes, studs]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); }
    parts.push({ bricks, boxes, studs, low: Math.min(...bricks.map((b) => b.y)), high: Math.max(...bricks.map((b) => b.y)) });
    await breathe();
  }

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Z = new THREE.Vector3(), T = new THREE.Vector3(), tone = new THREE.Color();
  const place = (part: Part, i: number, k = 1) => {
    const b = part.bricks[i], away = 1 - k;
    P.set(b.x + b.from[0] * away, b.y + b.up + b.from[1] * away, b.z + b.from[2] * away);
    Q.setFromEuler(E.set(b.spin * away, b.spin * away * 0.7, 0));
    const s = Math.min(1, k * 5) * S;
    part.boxes.setMatrixAt(i, M.compose(P, Q, Z.set(s * (b.long - 0.015), s * 0.985, s * 0.99)));
    b.studs.forEach((x, j) => { T.set(x * S, 0, 0).applyQuaternion(Q).add(P); part.studs.setMatrixAt(b.first + j, M.compose(T, Q, Z.setScalar(s))); });
  };
  const paint = (part: Part, i: number, color: number) => { const b = part.bricks[i]; if (b.now === color) return; b.now = color; tone.copy(PALETTE[color]).multiplyScalar(color === WHITE ? 1 : b.shade); part.boxes.setColorAt(i, tone); b.studs.forEach((_, j) => part.studs.setColorAt(b.first + j, tone)); part.painted = true; };
  const moved = (part: Part) => { part.boxes.instanceMatrix.needsUpdate = part.studs.instanceMatrix.needsUpdate = true; };
  parts.forEach((part) => { part.bricks.forEach((b, i) => { place(part, i); paint(part, i, b.color); }); moved(part); });

  const top = parts[0], hair = top.bricks.map((b, i) => [b, i] as const).filter(([b]) => b.y > 0.85 && b.studs.length === b.long).map(([, i]) => i);
  const seeing = top.bricks.map((b, i) => [b, i] as const).filter(([b]) => b.eye >= 0);
  let hops: [number, number][] = [], nextHop = 1.5, built = 1;
  return {
    /** 0 is in pieces, 1 is built. */
    build(t: number) {
      if (t === built) return; built = t;
      parts.forEach((part, n) => {
        part.bricks.forEach((b, i) => {
          const start = (n ? 0 : 0.34) + ((b.y - part.low) / (part.high - part.low)) * (n ? 0.3 : 0.32) + b.late * 0.1, k = Math.max(0, Math.min(1, (t - start) / 0.24));
          place(part, i, 1 - (1 - k) ** 3);
        });
        moved(part);
      });
    },
    /** The eyes look, blink, and now and then some hair bricks jump. */
    live(x: number, y: number, shut: number, t: number) {
      for (const [b, i] of seeing) {
        const s = sockets[b.eye].position, dx = b.x - s.x - x * 0.11, dy = b.y - s.y + y * 0.09, up = b.y - s.y;
        const lid = 0.17 - shut * 0.4 - Math.max(0, y) * 0.05, d = Math.hypot(dx, dy);
        paint(top, i, up > lid ? SKIN : up < -0.19 ? SKIN : d < 0.066 ? PUPIL : d < 0.115 ? IRIS : WHITE);
      }
      if (built === 1 && t > nextHop) { nextHop = t + 1.6 + Math.random() * 2; const start = hair[Math.floor(Math.random() * hair.length)], c = top.bricks[start]; hops = hair.filter((i) => Math.hypot(top.bricks[i].x - c.x, top.bricks[i].z - c.z) < 0.34).map((i) => [i, t + Math.hypot(top.bricks[i].x - c.x, top.bricks[i].z - c.z) * 0.8]); }
      if (hops.length) {
        let busy = false;
        for (const [i, at] of hops) { const k = (t - at) / 0.42; top.bricks[i].up = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.2 : 0; if (k < 1) busy = true; place(top, i); }
        moved(top); if (!busy) hops = [];
      }
      if (top.painted) { top.painted = false; if (top.boxes.instanceColor) top.boxes.instanceColor.needsUpdate = true; if (top.studs.instanceColor) top.studs.instanceColor.needsUpdate = true; }
    },
  };
}
