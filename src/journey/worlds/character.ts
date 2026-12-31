import * as THREE from 'three';
import { breathe } from './breathe';
import { graphite, outline, pencil } from './pencil.js';
import { brickify } from './bricks.js';

const { sin, cos, abs, max, min, sqrt, exp, PI } = Math;
const smooth = (a: number, b: number, x: number) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const C = (hex: string) => new THREE.Color(hex);

/** A ball pushed into shape: shape(x, y, z, colour) gets a point on a unit ball and returns where it goes. */
type Shape = (x: number, y: number, z: number, colour: THREE.Color) => [number, number, number];
type Paint = { roughness?: number; clearcoat?: number; clearcoatRoughness?: number; metalness?: number; map?: THREE.Texture };
export type World = '3d' | '2d' | 'sketch' | 'bricks';

async function sculpt(shape: Shape, detail: [number, number] = [260, 200]): Promise<[THREE.BufferGeometry, THREE.Texture]> {
  const g = new THREE.SphereGeometry(1, ...detail);
  const p = g.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    if (i % 2000 === 0) await breathe();
    p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i), c));
  }
  g.computeVertexNormals();
  // the ball's seam is at the back, where two rows of points share a place: give them one direction
  const n = g.attributes.normal, w = detail[0] + 1;
  for (let k = 0; k <= detail[1]; k++) {
    const a = k * w, b = a + w - 1, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  // paint: the same function gives the colour, drawn into a picture so that edges stay sharp
  const W = 1280, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!, img = ctx.createImageData(W, H);
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    if (u === 0) await breathe();
    const f = ((u + 0.5) / W) * PI * 2, t = ((v + 0.5) / H) * PI;
    shape(-cos(f) * sin(t), cos(t), sin(f) * sin(t), c);
    c.convertLinearToSRGB(); const k = (v * W + u) * 4;
    img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.userData.pixels = img;
  return [g, map];
}

/** A cartoon Gaurav modelled in 3D. His head turns and his eyes follow the visitor.
 *  The style is '3d', '2d' (flat colours, ink lines, 12 drawings a second), 'sketch' (pencil) or 'bricks'. */
export async function character(canvas: HTMLCanvasElement, style: World) {
  const drawn = style === 'sketch', cel = style === '2d' || drawn, toy = style === 'bricks';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
  const sky = new THREE.HemisphereLight(0xfff4ea, 0xa99bd6, 2.3); scene.add(sky);
  if (cel) sky.intensity = 1.7;
  const key = new THREE.DirectionalLight(0xfff4ea, 2.9); key.position.set(-3.5, 4, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.normalBias = 0.03; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -4, near: 1, far: 18 });
  const rim = new THREE.DirectionalLight(0x8d6bff, 3.2); rim.position.set(5, 2.5, -2.5);
  const rim2 = new THREE.DirectionalLight(0xffb07a, 2); rim2.position.set(-5, 1, -3);
  scene.add(key); if (toy) { rim.intensity = 1.1; scene.add(rim); } else if (!cel) scene.add(rim, rim2);

  const steps = new THREE.DataTexture(new Uint8Array([150, 215, 255, 255]), 4, 1, THREE.RedFormat); steps.needsUpdate = true;
  const ink = (w: number, back = 400) => { const m = new THREE.MeshBasicMaterial({ color: '#17101f', side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: back });
    m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ink' + w; return m; };
  const mat = (color: THREE.ColorRepresentation, o: Paint = {}): THREE.Material => (drawn ? graphite(color, o.map) : cel ? new THREE.MeshToonMaterial({ color, gradientMap: steps, ...(o.map && { map: o.map }) }) : new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...o }));
  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, line = 0.022, back?: number) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = !cel; to.add(mesh);
    if (cel && line) {
      if (drawn) mesh.add(new THREE.Mesh(geo, outline(line, back ?? 400, 0)), new THREE.Mesh(geo, outline(line * 0.8, back ?? 400, 1)));
      else mesh.add(new THREE.Mesh(geo, ink(line, back)));
    }
    return mesh;
  };
  const paint = ([geo, map]: [THREE.BufferGeometry, THREE.Texture], o: Paint): [THREE.BufferGeometry, THREE.Material] => [geo, mat('#ffffff', { ...o, map })];
  const skin = C('#a96c4c'), blush = C('#b96a54'), hair = C(toy ? '#2f2a38' : '#1c1826'), beard = C(toy ? '#40363f' : '#282129');
  const tan = C('#cf9f78'), tanDark = C('#bf8c66'), navy = C('#1d1c28');

  const seamTone = C(cel ? '#5a3a2c' : toy ? '#966a45' : '#8a5f33'), shine = C('#4b4170'), neckTone = C('#95593d');
  const body = new THREE.Group(), head = new THREE.Group();
  scene.add(body); scene.add(head);

  // Head, hair and beard are one sculpted surface
  const headGeo = await sculpt((x, y, z, c) => {
    const ax = abs(x);
    const front = smooth(0.1, 0.55, z);
    const line = z < 0 ? mix(-0.12, -0.45, smooth(0, -0.7, z)) : mix(-0.12, 0.56 - 0.16 * x * x + 0.09 * x, front);
    const h = smooth(line - 0.025, line + 0.025, y);
    // beard: from the sideburns, under the cheeks, up into a moustache
    const cheek = mix(-0.42, 0.04, smooth(0.52, 0.99, ax));
    const b = smooth(cheek + 0.02, cheek - 0.02, y) * smooth(-0.32, -0.2, z) * (1 - h);
    let r = 1;
    r += h * (0.07 + 0.1 * smooth(0.35, 0.95, y) + 0.3 * smooth(0.5, 0.78, y) * smooth(-0.4, 0.5, z) * (1 + 0.55 * x));
    r += h * 0.014 * (sin((x * 0.75 + z * 1.0 - y * 0.35) * 30) + 0.5 * sin((x * 0.6 + z * 1.1) * 53)) * smooth(0.2, 0.7, y);
    r += b * (0.025 + 0.045 * smooth(-0.45, -0.95, y));
    // cheeks and brow
    if (!h) r += 0.035 * exp(-(((ax - 0.48) / 0.2) ** 2 + ((y + 0.1) / 0.17) ** 2)) * front + 0.03 * exp(-(((y - 0.33) / 0.1) ** 2)) * front;
    c.copy(skin).lerp(blush, 0.8 * exp(-(((ax - 0.52) / 0.17) ** 2 + ((y + 0.1) / 0.13) ** 2)) * front);
    const edge = cel ? 0.006 : 0.016, hc = smooth(line - edge, line + edge, y), low = cheek + (cel ? 0 : 0.012 * sin(x * 70) * sin(x * 31 + y * 9));
    c.lerp(beard, smooth(low + edge, low - edge, y) * smooth(-0.32, -0.2, z) * (1 - hc)); c.lerp(hair, hc);
    if (cel) { const f = x * 0.75 + z - y * 0.35, s = smooth(0.8, 0.86, sin(f * 15)) * smooth(0.6, 0.64, y) * smooth(0.95, 0.9, y); c.lerp(shine, s * hc * (drawn ? 2.2 : 1)); }
    const jaw = 1 - 0.12 * smooth(-0.2, -1, y);
    return [x * r * 0.97 * jaw, y * r * (y < 0 ? 1.08 : 1.15) + h * 0.05 * smooth(0.5, 1, y), z * r * 0.95 + h * 0.08 * smooth(0.45, 0.8, y) * front];
  });
  add(head, ...paint(headGeo, { roughness: 0.62 }));

  const skinMat = mat(skin, { roughness: 0.55 });
  for (const s of [-1, 1]) {
    const ear = add(head, new THREE.SphereGeometry(0.19, 32, 24), skinMat, s * 0.94, 0.02, -0.02); ear.scale.set(0.55, 1.15, 0.8);
    const inner = add(head, new THREE.SphereGeometry(0.1, 24, 16), mat('#8a4d30'), s * 1.0, 0.03, 0.06); inner.scale.set(0.5, 1.2, 0.8);
  }
  const nose = add(head, new THREE.SphereGeometry(0.155, 40, 30), skinMat, 0, -0.1, 0.98, 0.018, 0); nose.scale.set(1.08, 0.9, 0.95);
  const bridge = add(head, new THREE.CapsuleGeometry(0.075, 0.24, 8, 20), skinMat, 0, 0.06, 0.92); bridge.rotation.x = -0.22;

  // Moustache
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([[0.0, -0.265, 1.02], [0.14, -0.27, 1.01], [0.29, -0.33, 0.93], [0.4, -0.43, 0.84]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    add(head, new THREE.TubeGeometry(curve, 30, 0.062, 14), mat(beard, { roughness: 0.75 }));
    add(head, new THREE.SphereGeometry(0.062, 16, 12), mat(beard, { roughness: 0.75 }), 0.4 * s, -0.43, 0.84);
  }
  // Smile: teeth in a dark mouth
  const patch = (w: number, top: number, low: number, lift: number) => {
    const nx = 48, ny = 12, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1, k = 1 - u * u, x = u * w, y = mix(top, low, j / ny) * k;
      pos.push(x, y, lift - x * x * 0.62 + y * 0.2 + 0.02 * k * sin((j / ny) * PI));
      if (i < nx && j < ny) { const a = j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const shape = (sh: THREE.Shape, depth: number) => new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 40 });
  add(head, patch(0.31, -0.03, -0.24, 1.035), mat('#5c2430', { roughness: 0.5 }), 0, -0.375, 0);
  add(head, patch(0.28, -0.03, -0.15, 1.05), mat('#fffaf2', { roughness: 0.25, clearcoat: 0.6 }), 0, -0.38, 0);

  // Eyes
  const eyes: THREE.Group[] = [], lids: THREE.Mesh[] = [], sockets: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const socket = new THREE.Group(); socket.position.set(s * 0.335, 0.115, 0.735); head.add(socket); sockets.push(socket);
    const eye = new THREE.Group(); socket.add(eye); eyes.push(eye);
    add(eye, new THREE.SphereGeometry(0.215, 48, 36), mat('#ffffff', { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
    const disc = (r: number, z: number, color: string, rough: number) => { const g = new THREE.SphereGeometry(0.215 + z, 40, 16, 0, PI * 2, 0, r); g.rotateX(PI / 2); add(eye, g, mat(color, { roughness: rough, clearcoat: 1 }), 0, 0, 0, 0).castShadow = false; };
    disc(0.56, 0.003, '#4a2614', 0.3); disc(0.31, 0.006, '#0b0810', 0.15);
    const glint = add(eye, new THREE.SphereGeometry(0.028, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' }), -0.055, 0.075, 0.205, 0); glint.castShadow = false;
    if (toy) eye.children.slice(1).forEach((m) => { m.userData.skip = true; });
    const lid = add(socket, new THREE.SphereGeometry(0.232, 40, 24, 0, PI * 2, 0, PI / 2), skinMat); lids.push(lid);
    const low = add(socket, new THREE.SphereGeometry(0.228, 40, 24, 0, PI * 2, 0, PI / 2), skinMat); low.rotation.x = PI + 0.72; lid.userData.skip = low.userData.skip = true;
    const brow = new THREE.CatmullRomCurve3([[0.13, 0.415, 0.98], [0.28, 0.455, 0.95], [0.44, 0.43, 0.88], [0.59, 0.33, 0.75]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z)));
    add(head, new THREE.TubeGeometry(brow, 30, 0.042, 12), mat(hair, { roughness: 0.8 }));
    for (const [x, y, z] of [[0.13, 0.415, 0.98], [0.59, 0.33, 0.75]]) add(head, new THREE.SphereGeometry(0.042, 14, 10), mat(hair, { roughness: 0.8 }), x * s, y, z);
  }

  // Neck, shirt and blazer
  add(body, new THREE.CylinderGeometry(0.4, 0.47, 0.9, 40), mat('#95593d'), 0, -1.25, -0.05);
  add(body, ...paint(await sculpt((x, y, z, c) => {
    const wideLow = y < 0 ? 1 / max(0.3, sqrt(1 - y * y)) : 1; const X = x * 1.72 * wideLow, Y = y * 1.25, ax = abs(X), front = smooth(0, 0.25, z);
    const v = 0.06 + 0.62 * smooth(-0.75, 0.95, Y);                 // shirt opening
    const shirt = smooth(v + 0.012, v - 0.012, ax) * front;
    const wide = v + 0.34 * smooth(-0.95, 0.1, Y) - 0.1 * smooth(0.55, 1, Y);
    const notch = Y > 0.36 && Y < 0.44 && ax > wide - 0.17 ? 0 : 1;
    const lap = smooth(wide + 0.012, wide - 0.012, ax) * (1 - shirt) * front * notch;
    c.copy(tan).lerp(tanDark, lap * 0.35).lerp(navy, shirt);
    const open = 0.3 * smooth(0.35, 1.0, Y); c.lerp(neckTone, smooth(open + 0.01, open - 0.01, ax) * front * (Y > 0.35 ? 1 : 0));
    const seam = exp(-(((ax - wide) / (toy ? 0.05 : 0.02)) ** 2)) * front * (1 - shirt); c.lerp(seamTone, seam * (cel || toy ? 0.95 : 0.55));
    const r = 1 + 0.045 * smooth(wide + 0.03, wide - 0.03, ax) * front * smooth(v - 0.05, v + 0.05, ax) - 0.05 * smooth(v + 0.04, v - 0.04, ax) * front;
    const shoulder = 1 + 0.16 * smooth(0.1, 0.75, y) * smooth(0.3, 0.75, abs(x));
    return [X * r * shoulder, Y * r * 0.98 + 0.1 * smooth(0.4, 0.8, abs(x)) * smooth(0, 0.6, y), z * wideLow * r * 0.86];
  }, [360, 280]), { roughness: 0.85 }), 0, -2.72, -0.12);
  for (const s of [-1, 1]) { // collar
    const g = new THREE.Shape(); g.moveTo(0, 0); g.lineTo(0.5, 0.36); g.lineTo(0.56, 0.02); g.lineTo(0.2, -0.36); g.closePath();
    const leaf = add(body, shape(g, 0.03), mat('#2a2938', { roughness: 0.7 }), s * 0.13, -1.6, 0.47); leaf.scale.x = s; leaf.rotation.set(-0.42, s * 0.42, 0); leaf.material.side = THREE.DoubleSide;
  }
  for (const y of [-2.36, -2.72]) add(body, new THREE.SphereGeometry(0.035, 16, 12), mat('#0f1230', { roughness: 0.3 }), 0, y, 0.62 + (y + 2.2) * -0.2);
  const pin = new THREE.Group(); pin.position.set(0.62, -2.16, 0.66); body.add(pin);
  for (let i = 0; i < 5; i++) add(pin, new THREE.SphereGeometry(0.036, 14, 10), mat('#e6b450', { metalness: 0.9, roughness: 0.25 }), cos(i * 1.257) * 0.05, sin(i * 1.257) * 0.05, 0);

  body.scale.setScalar(0.94); body.position.y = 0.1;

  const toys = toy ? await brickify([head, body], eyes, sockets) : null;

  let sharp = 2;
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(min(sharp, devicePixelRatio)); renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.set(0, -0.44, 12.9 * max(1, 0.92 / camera.aspect)); camera.lookAt(0, -0.6, 0); camera.updateProjectionMatrix();
  };
  size();
  // get the graphics card ready before he is shown, so that the page doesn't stutter
  await renderer.compileAsync(scene, camera);
  let shut = 0, X = 0, Y = 0, done = 1;
  return {
    size,
    /** Draw or build him again: 0 is a blank page or loose bricks, 1 is finished. */
    make(k: number) { done = k; },
    /** For slower devices: fewer pixels. */
    lighten() { sharp = 1; size(); },
    dispose() {
      scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const material = m.material as THREE.MeshPhysicalMaterial; material.map?.dispose(); material.dispose(); });
      renderer.dispose(); renderer.forceContextLoss();
    },
    blink(v: number) { shut = v; },
    look(x: number, y: number) { X = x; Y = y; },
    draw(t = 0) {
      if (cel) t = Math.floor(t * (drawn ? 8 : 12)) / (drawn ? 8 : 12);
      if (drawn) { pencil.seed.value = Math.round(t * 8) % 4; pencil.drawn.value = done; }
      if (toys) { toys.build(done); toys.live(X, Y, shut, t); }
      head.rotation.set(Y * 0.3 - 0.02, X * 0.62, -X * 0.07 + sin(t * 1.1) * 0.012);
      head.position.y = sin(t * 1.6) * 0.012;
      body.rotation.y = X * 0.16;
      eyes.forEach((e) => e.rotation.set(Y * 0.38, X * 0.5, 0));
      lids.forEach((l) => { l.rotation.x = mix(-0.62 + Y * 0.18, 0.42, shut); });
      renderer.render(scene, camera);
    },
  };
}
