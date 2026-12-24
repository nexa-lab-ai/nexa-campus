// The coloured objects, part 1: one per product, plus the caliper of NEXA-Bench. Everything is built from code.
import * as THREE from 'three';
import {
  YELLOW,
  ball,
  box,
  canvasTexture,
  clamp,
  cyl,
  damp,
  extrude,
  lerp,
  mat,
  mesh,
  ownMat,
  polygon,
  rbox,
  seeded,
  smooth
} from './kit';

export type Frame = { t: number; dt: number; on: number; pointer: THREE.Vector2 };
export type Prop = {
  group: THREE.Group;
  /** on: 0..1, how much this object is the current subject */
  update?: (f: Frame) => void;
  /** the visitor touched it */
  poke: () => void;
};
/** Light burst shared by the objects (camera flash, landing engine). */
export type Burst = (at: THREE.Vector3, power: number, color?: string) => void;

/** 0..1 progress of a one-shot action that lasts `len` seconds; -1 when idle. */
function shot(len: number) {
  let at = -1;
  return {
    fire: () => (at = 0),
    step(dt: number) {
      if (at < 0) return -1;
      at += dt;
      if (at >= len) {
        at = -1;
        return -1;
      }
      return at / len;
    }
  };
}

// ---------- Dayframe: the arched window with the sun rising over a week grid ----------
export function dayframe(): Prop {
  const g = new THREE.Group();
  const arch = (r: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-r, 0.12);
    s.quadraticCurveTo(-r, 0, -r + 0.12, 0);
    s.lineTo(r - 0.12, 0);
    s.quadraticCurveTo(r, 0, r, 0.12);
    s.lineTo(r, h);
    s.absarc(0, h, r, 0, Math.PI, false);
    s.closePath();
    return s;
  };
  const frame = arch(0.86, 1.06);
  frame.holes.push(
    new THREE.Path(arch(0.73, 1.0).getPoints(24)).setFromPoints(
      arch(0.73, 1.0)
        .getPoints(24)
        .map(p => p.clone().add(new THREE.Vector2(0, 0.12)))
    )
  );
  g.add(mesh(extrude(frame, 0.34, 0.025, 24), mat('#a273ff', { r: 0.34 }), 0, 0.03, -0.17));
  const sky = canvasTexture(64, 256, c => {
    const l = c.createLinearGradient(0, 0, 0, 256);
    l.addColorStop(0, '#3a1b8c');
    l.addColorStop(0.55, '#9a63f2');
    l.addColorStop(1, '#ffd9ec');
    c.fillStyle = l;
    c.fillRect(0, 0, 64, 256);
  });
  const back = mesh(
    new THREE.PlaneGeometry(1.56, 1.9),
    new THREE.MeshStandardMaterial({ map: sky, roughness: 0.9 }),
    0,
    0.98,
    -0.12,
    false
  );
  // the plane's corners stay behind the frame's shoulders
  back.scale.set(0.93, 0.94, 1);
  const cover = arch(0.84, 1.06);
  g.add(
    mesh(
      extrude(cover, 0.03, 0, 24),
      new THREE.MeshStandardMaterial({ color: '#4a28a6', roughness: 0.8 }),
      0,
      0.03,
      -0.18
    )
  );
  back.geometry.dispose();
  back.geometry = new THREE.ShapeGeometry(arch(0.8, 1.06), 24);
  const uv = back.geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6 + 0.5, uv.getY(i) / 1.95);
  back.position.set(0, 0.03, -0.14);
  back.scale.set(1, 1, 1);
  g.add(back);
  const sun = mesh(
    new THREE.CircleGeometry(0.42, 40),
    new THREE.MeshBasicMaterial({ color: '#fff3d6' }),
    0,
    0.8,
    -0.1,
    false
  );
  g.add(sun);
  // seven day columns
  const days: THREE.Mesh[][] = [];
  const cols = ['#c9b2ff', '#8d5cf6', '#ffb1d8', '#6d3be0', '#e6dbff'];
  const rnd = seeded(5);
  g.add(mesh(box(1.44, 0.68, 0.05), mat('#5a2fc4', { r: 0.6 }), 0, 0.49, -0.045));
  for (let d = 0; d < 7; d++) {
    const list: THREE.Mesh[] = [];
    let y = 0.19;
    for (let k = 0; k < 3; k++) {
      const h = 0.1 + rnd() * 0.12;
      const b = mesh(
        rbox(0.168, h, 0.1, 0.025, 2),
        mat(d === 3 ? '#fff0c9' : cols[Math.floor(rnd() * 5)], { r: 0.45 }),
        -0.6 + d * 0.2,
        y + h / 2,
        0.04
      );
      b.userData.y = b.position.y;
      list.push(b);
      g.add(b);
      y += h + 0.025;
    }
    days.push(list);
  }
  const act = shot(2.6);
  return {
    group: g,
    poke: () => void act.fire(),
    update({ t, dt, on }) {
      const p = act.step(dt);
      const rise = p >= 0 ? Math.sin(smooth(p) * Math.PI) * 0.5 : 0;
      sun.position.y = 0.76 + 0.1 * Math.sin(t * 0.5) * on + rise;
      days.forEach((list, d) =>
        list.forEach((b, k) => {
          const w = p < 0 ? 0 : Math.sin(clamp(p * 3.4 - d * 0.26 - k * 0.1) * Math.PI);
          b.position.y = (b.userData.y as number) + w * 0.12;
          b.position.z = 0.04 + w * 0.34;
          b.rotation.x = w * 0.7;
        })
      );
    }
  };
}

// ---------- SpotBox: a box dropped on a city map, with the app's pixel rabbit inside ----------
const BUNNY = [
  '..oo.....oo..',
  '.opko...okpo.',
  '.opko...okpo.',
  '.opko...okpo.',
  '.occo...occo.',
  '..occoooocco.',
  '..occccccco..',
  '.occccccccco.',
  '.ococccccoco.',
  '.ocowccccowo.',
  '.opccckkcccp.',
  '.occccoocccco',
  '..occccccco..',
  '..occccccco..'
];
export function spotbox(): Prop {
  const g = new THREE.Group();
  // map tile: blocks of a city, streets between them, one river
  const tile = canvasTexture(512, 512, c => {
    c.fillStyle = '#dcecf5';
    c.fillRect(0, 0, 512, 512);
    const rnd = seeded(23);
    for (let x = 0; x < 6; x++)
      for (let y = 0; y < 6; y++) {
        c.fillStyle = ['#a9d3ea', '#bfe0cb', '#f6e3b4', '#c4dcec'][Math.floor(rnd() * 4)];
        c.fillRect(x * 86 + 8, y * 86 + 8, 70, 70);
      }
    c.strokeStyle = '#4c9ccb';
    c.lineWidth = 34;
    c.beginPath();
    c.moveTo(-20, 130);
    c.bezierCurveTo(180, 60, 300, 330, 540, 250);
    c.stroke();
  });
  const top = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.8 });
  const edge = mat('#2f6f98', { r: 0.7 });
  const slab = mesh(box(2.1, 0.12, 2.1), [edge, edge, top, edge, edge, edge] as unknown as THREE.Material, 0, 0.06, 0);
  g.add(slab);
  const card = mat('#8fc3e6', { r: 0.75 }),
    inner = mat('#5f9cc6', { r: 0.8 });
  const bx = new THREE.Group();
  bx.position.set(0, 0.12, 0.1);
  const S = 0.92,
    H = 0.62;
  bx.add(
    mesh(box(S, H, 0.05), card, 0, H / 2, S / 2),
    mesh(box(S, H, 0.05), card, 0, H / 2, -S / 2),
    mesh(box(0.05, H, S), card, S / 2, H / 2, 0),
    mesh(box(0.05, H, S), card, -S / 2, H / 2, 0),
    mesh(box(S, 0.04, S), inner, 0, 0.03, 0),
    mesh(box(0.17, H + 0.004, 0.056), mat('#bfe0f3', { r: 0.7 }), 0, H / 2, S / 2)
  );
  const flaps: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Group();
    f.add(mesh(box(S, 0.035, 0.42), i % 2 ? card : mat('#a6d1ee', { r: 0.75 }), 0, 0, 0.21));
    f.position.set([0, S / 2, 0, -S / 2][i], H, [S / 2, 0, -S / 2, 0][i]);
    f.rotation.order = 'YXZ';
    f.rotation.y = (i * Math.PI) / 2;
    flaps.push(f);
    bx.add(f);
  }
  g.add(bx);
  const colors: Record<string, string> = { o: '#23455e', c: '#fbe3b4', p: '#f39c9c', w: '#ffffff', k: '#f7b7a6' };
  const px = 0.066;
  const cells: [number, number, string][] = [];
  BUNNY.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && cells.push([x, BUNNY.length - 1 - y, ch])));
  const bunny = new THREE.Group();
  const voxels = new THREE.InstancedMesh(
    box(px, px, px),
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    cells.length * 3
  );
  voxels.castShadow = true;
  const m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  cells.forEach(([x, y, ch], i) => {
    for (let z = 0; z < 3; z++) {
      m4.makeTranslation((x - 6) * px, (y + 0.5) * px, (1 - z) * px);
      voxels.setMatrixAt(i * 3 + z, m4);
      // the face is printed on the front layer only
      voxels.setColorAt(i * 3 + z, col.set(z && ch !== 'o' ? colors.c : colors[ch]));
    }
  });
  bunny.add(voxels);
  bx.add(bunny);
  const act = shot(1.7);
  let up = 0;
  return {
    group: g,
    poke: () => void act.fire(),
    update({ t, dt, on }) {
      const p = act.step(dt);
      up = damp(up, on > 0.5 ? 1 : 0, 4, dt);
      const hop = p >= 0 ? Math.abs(Math.sin(p * Math.PI * 2)) * 0.55 * (1 - p * 0.4) : 0;
      bunny.position.y = lerp(-0.42, 0.34, up) + hop + Math.sin(t * 2.2) * 0.012 * on;
      bunny.rotation.y = p >= 0 ? smooth(p) * Math.PI * 2 : Math.sin(t * 0.8) * 0.12;
      flaps.forEach((f, i) => (f.rotation.x = lerp(0.12, 0.62, up) + (i % 2 ? 0.08 : 0) + hop * 0.5));
      const squash = p >= 0 && p < 0.12 ? 1 - Math.sin((p / 0.12) * Math.PI) * 0.12 : 1;
      bx.scale.set(1, squash, 1);
    }
  };
}

// ---------- DigiDaze: a compact camera whose flash really lights the room ----------
export function digidaze(burst: Burst): Prop {
  const g = new THREE.Group();
  const cam = new THREE.Group();
  const silver = mat('#cfd3d8', { r: 0.28, m: 0.75 }),
    black = mat('#15181b', { r: 0.35 }),
    orange = mat('#ff7a1a', { r: 0.4 });
  cam.add(mesh(rbox(1.75, 1.05, 0.46, 0.13, 5), silver));
  cam.add(mesh(rbox(0.3, 0.86, 0.5, 0.09, 3), black, -0.7, -0.02, 0.012));
  cam.add(mesh(box(1.752, 0.03, 0.466), black, 0, 0.27, 0));
  const flash = ownMat('#ffffff', { r: 0.2, e: 0.12 });
  cam.add(
    mesh(rbox(0.42, 0.2, 0.05, 0.03), black, 0.52, 0.395, 0.215),
    mesh(rbox(0.36, 0.14, 0.05, 0.02), flash, 0.52, 0.395, 0.228)
  );
  cam.add(mesh(rbox(0.22, 0.14, 0.05, 0.03), black, -0.12, 0.395, 0.215));
  // the two orange dots of the wordmark
  cam.add(
    mesh(cyl(0.055, 0.055, 0.05, 20).rotateX(Math.PI / 2), orange, -0.42, 0.4, 0.222),
    mesh(cyl(0.055, 0.055, 0.05, 20).rotateX(Math.PI / 2), orange, 0.16, 0.4, 0.222)
  );
  const button = mesh(cyl(0.12, 0.12, 0.09, 24), orange, 0.5, 0.56, 0);
  cam.add(
    button,
    mesh(cyl(0.17, 0.17, 0.05, 28), silver, 0.5, 0.535, 0),
    mesh(cyl(0.12, 0.12, 0.06, 20), black, 0.14, 0.545, 0)
  );
  const lens = new THREE.Group();
  const ring = (r: number, h: number, m: THREE.Material, z: number) =>
    mesh(cyl(r, r, h, 48).rotateX(Math.PI / 2), m, 0, 0, z);
  cam.add(ring(0.45, 0.07, black, 0.25).translateX(0.1).translateY(-0.12));
  lens.add(
    ring(0.38, 0.24, silver, 0),
    ring(0.3, 0.26, black, 0.06),
    ring(0.235, 0.02, mat('#2a3350', { r: 0.05, m: 0.9 }), 0.19)
  );
  const glass = mesh(ball(0.23, 32).scale(1, 1, 0.35), mat('#35408f', { r: 0.04, m: 0.55 }), 0, 0, 0.17);
  lens.add(glass, mesh(ball(0.05, 12), mat('#ffffff', { e: 0.7 }), -0.08, 0.09, 0.25, false));
  lens.position.set(0.1, -0.12, 0.2);
  cam.add(lens);
  cam.position.y = 0.86;
  g.add(cam);
  // small stand
  g.add(mesh(cyl(0.05, 0.05, 0.3, 12), black, 0, 0.2, 0), mesh(cyl(0.42, 0.46, 0.07, 36), black, 0, 0.035, 0));
  // the printed photo that comes out after the flash
  const photo = new THREE.Group();
  const shotTex = canvasTexture(128, 128, c => {
    const l = c.createRadialGradient(58, 50, 6, 64, 64, 92);
    l.addColorStop(0, '#fff4df');
    l.addColorStop(0.4, '#f0a56a');
    l.addColorStop(1, '#27314f');
    c.fillStyle = l;
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#1a2036';
    c.beginPath();
    c.arc(64, 62, 19, 0, 7);
    c.ellipse(64, 126, 40, 42, 0, 0, 7);
    c.fill();
  });
  photo.add(
    mesh(box(0.72, 0.84, 0.015), mat('#ffffff', { r: 0.7 })),
    mesh(
      new THREE.PlaneGeometry(0.6, 0.6),
      new THREE.MeshStandardMaterial({ map: shotTex, roughness: 0.5 }),
      0,
      0.06,
      0.009,
      false
    )
  );
  photo.visible = false;
  g.add(photo);
  const act = shot(3.2);
  const at = new THREE.Vector3();
  let zoom = 0,
    fired = false;
  return {
    group: g,
    poke: () => {
      act.fire();
      fired = false;
    },
    update({ t, dt, on, pointer }) {
      const p = act.step(dt);
      zoom = damp(zoom, on > 0.5 ? 1 : 0, 3.2, dt);
      lens.position.z = 0.2 + zoom * 0.2;
      cam.rotation.y = damp(cam.rotation.y, on * (pointer.x * 0.35 - 0.1), 5, dt);
      cam.rotation.x = damp(cam.rotation.x, on * -pointer.y * 0.16, 5, dt);
      button.position.y = p >= 0 && p < 0.06 ? 0.53 : 0.56;
      const f = p < 0.03 || p > 0.2 ? 0 : 1 - (p - 0.03) / 0.17;
      if (p >= 0.03 && !fired) {
        fired = true;
        burst(cam.localToWorld(at.set(0.52, 0.5, 1.1)), 60);
      }
      flash.emissiveIntensity = 0.12 + f * 7;
      photo.visible = p > 0.12;
      if (photo.visible) {
        const q = smooth(clamp((p - 0.12) / 0.3));
        const out = smooth(clamp((p - 0.88) / 0.12));
        photo.position.set(-0.98 - q * 0.22, 0.62 + q * 0.34, 0.26 + q * 0.3);
        photo.rotation.set(-0.1, 0.32, 0.12 + Math.sin(t * 1.6) * 0.03);
        photo.scale.setScalar(Math.max(0.001, q * (1 - out)));
      }
    }
  };
}

// ---------- Solbound: a lander on Mars, a ring orbit and the moon ----------
export function solbound(burst: Burst): Prop {
  const g = new THREE.Group();
  const R = 0.62;
  const skin = canvasTexture(1024, 512, c => {
    c.fillStyle = '#d5562a';
    c.fillRect(0, 0, 1024, 512);
    const rnd = seeded(77);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = ['rgba(150,48,22,.35)', 'rgba(244,142,84,.3)', 'rgba(112,34,18,.28)', 'rgba(255,180,120,.2)'][
        i % 4
      ];
      c.beginPath();
      c.ellipse(rnd() * 1024, rnd() * 512, 12 + rnd() * 90, 3 + rnd() * 13, (rnd() - 0.5) * 0.5, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 60; i++) {
      const x = rnd() * 1024,
        y = 60 + rnd() * 390,
        r = 3 + rnd() * 15;
      c.fillStyle = 'rgba(98,30,16,.55)';
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(255,190,140,.55)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(x + 1, y + 1, r, 0.2, 2);
      c.stroke();
    }
  });
  const mars = mesh(ball(R, 56), new THREE.MeshStandardMaterial({ map: skin, roughness: 0.85 }), 0, 0.86, 0);
  mars.rotation.z = 0.2;
  g.add(mars);
  g.add(
    mesh(cyl(0.05, 0.05, 0.3, 12), mat('#1c2230'), 0, 0.16, 0),
    mesh(cyl(0.4, 0.46, 0.08, 40), mat('#1c2230', { r: 0.5 }), 0, 0.04, 0)
  );
  const orbit = new THREE.Group();
  orbit.position.y = 0.86;
  orbit.rotation.set(0.32, 0, -0.3);
  orbit.add(
    mesh(new THREE.TorusGeometry(1.02, 0.014, 8, 96).rotateX(Math.PI / 2), mat('#ffe2a0', { e: 0.35 }), 0, 0, 0, false)
  );
  const moon = mesh(ball(0.12, 20), mat('#c9ccd2', { r: 0.9 }));
  orbit.add(moon);
  g.add(orbit);
  // lander
  const ship = new THREE.Group();
  const gold = mat('#f1a93b', { r: 0.35, m: 0.5 }),
    hull = mat('#f3efe6', { r: 0.5 }),
    dark = mat('#2a2f3d', { r: 0.5 });
  ship.add(
    mesh(cyl(0.12, 0.17, 0.15, 8), hull, 0, 0.23, 0),
    mesh(cyl(0.18, 0.15, 0.09, 8), gold, 0, 0.12, 0),
    mesh(ball(0.1, 16), hull, 0, 0.31, 0)
  );
  ship.add(
    mesh(cyl(0.035, 0.035, 0.02, 12).rotateX(Math.PI / 2), mat('#58c7ff', { e: 0.5 }), 0, 0.25, 0.155),
    mesh(cyl(0.008, 0.008, 0.16, 6), dark, 0.05, 0.44, 0)
  );
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Group();
    leg.add(
      mesh(cyl(0.012, 0.012, 0.2, 6).rotateZ(0.6), dark, 0.2, 0.075, 0),
      mesh(cyl(0.035, 0.035, 0.015, 10), gold, 0.26, 0.0, 0)
    );
    leg.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    ship.add(leg);
  }
  const flame = mesh(
    new THREE.ConeGeometry(0.075, 0.34, 12).rotateX(Math.PI),
    new THREE.MeshBasicMaterial({ color: '#ffd37a', transparent: true, opacity: 0.9 }),
    0,
    -0.09,
    0,
    false
  );
  flame.visible = false;
  ship.add(flame);
  g.add(ship);
  const act = shot(5.2);
  const at = new THREE.Vector3(),
    up = new THREE.Vector3(),
    Y = new THREE.Vector3(0, 1, 0);
  return {
    group: g,
    poke: () => {
      act.fire();
      burst(g.localToWorld(at.set(0, 1.55, 0.5)), 14, '#ffb45c');
    },
    update({ t, dt, on }) {
      mars.rotation.y += dt * (0.05 + 0.1 * on);
      const a = t * 0.5;
      moon.position.set(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02);
      const p = act.step(dt);
      // one lap around the planet, higher in the middle of the flight
      const lap = p < 0 ? 0 : smooth(p) * Math.PI * 2;
      const lift = p < 0 ? 0 : Math.sin(p * Math.PI) ** 0.6 * 0.42;
      up.set(Math.sin(lap), Math.cos(lap), Math.sin(lap) * 0.35).normalize();
      ship.position.copy(up).multiplyScalar(R + 0.005 + lift);
      ship.position.y += 0.86;
      ship.quaternion.setFromUnitVectors(Y, up);
      flame.visible = p >= 0;
      flame.scale.y = 0.7 + Math.sin(t * 40) * 0.25;
    }
  };
}

// ---------- FindTheBest: price tags at different heights, a lens that finds the lowest ----------
export function findthebest(): Prop {
  const g = new THREE.Group();
  const gold = mat('#d9b26a', { r: 0.3, m: 0.6 }),
    black = mat('#1b1c1f', { r: 0.5 });
  g.add(mesh(rbox(2.1, 0.12, 0.7, 0.05), black, 0, 0.06, 0));
  const tagShape = new THREE.Shape();
  tagShape.moveTo(-0.16, 0);
  tagShape.lineTo(0.16, 0);
  tagShape.lineTo(0.16, 0.36);
  tagShape.lineTo(0.07, 0.48);
  tagShape.lineTo(-0.07, 0.48);
  tagShape.lineTo(-0.16, 0.36);
  tagShape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0.39, 0.032, 0, Math.PI * 2, true);
  tagShape.holes.push(hole);
  const geo = extrude(tagShape, 0.05, 0.008).translate(0, -0.24, -0.025);
  let price = [0.72, 0.42, 0.95, 0.24, 0.58];
  const tags = price.map((_, i) => {
    const x = -0.8 + i * 0.4;
    const m = ownMat('#2a2b2f', { r: 0.5 });
    const rod = mesh(cyl(0.018, 0.018, 1, 8), gold, x, 0.6, 0);
    const tag = mesh(geo, m, x, 0, 0);
    const bars = new THREE.Group();
    for (let k = 0; k < 3; k++)
      bars.add(mesh(box(0.2 - k * 0.05, 0.026, 0.01), gold, -k * 0.025, -0.03 - k * 0.055, 0.034, false));
    tag.add(bars);
    g.add(rod, tag);
    return { rod, tag, m, h: 0.1, x };
  });
  const lens = new THREE.Group();
  lens.add(mesh(new THREE.TorusGeometry(0.27, 0.032, 12, 48), gold));
  lens.add(
    mesh(
      new THREE.CircleGeometry(0.265, 40),
      new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.22, roughness: 0.05 }),
      0,
      0,
      0,
      false
    )
  );
  const grip = mesh(cyl(0.035, 0.045, 0.42, 14), black, 0.33, -0.33, 0);
  grip.rotation.z = Math.PI / 4;
  lens.add(grip);
  lens.position.set(0, 1, 0.24);
  g.add(lens);
  const lit = new THREE.Color('#f0c15c'),
    off = new THREE.Color('#2a2b2f');
  const act = shot(3);
  return {
    group: g,
    poke: () => {
      act.fire();
      // new prices: a shuffle keeps exactly one lowest tag
      const old = price;
      do price = [...old].sort(() => Math.random() - 0.5);
      while (price.indexOf(0.24) === old.indexOf(0.24));
    },
    update({ t, dt, on }) {
      const p = act.step(dt);
      const best = price.indexOf(Math.min(...price));
      tags.forEach((g2, i) => {
        g2.h = damp(g2.h, price[i], 5, dt);
        g2.tag.position.y = 0.42 + g2.h;
        g2.rod.scale.y = 0.3 + g2.h;
        g2.rod.position.y = 0.12 + (0.3 + g2.h) / 2;
        g2.tag.rotation.y = Math.sin(t * 1.3 + i) * 0.16;
        const hit = i === best && on > 0.3 && (p < 0 || p > 0.7);
        g2.m.color.lerp(hit ? lit : off, 1 - Math.exp(-8 * dt));
      });
      const scan = p >= 0 && p < 0.7 ? -0.8 + (((p / 0.7) * 2 * 1.6) % 1.6) : tags[best].x;
      const i = clamp(Math.round((scan + 0.8) / 0.4), 0, 4);
      lens.position.x = damp(lens.position.x, scan, 7, dt);
      lens.position.y = damp(lens.position.y, tags[i].tag.position.y - 0.02, 7, dt);
    }
  };
}

// ---------- NEXA-Bench: a vernier caliper measuring five blocks, one per contributor ----------
export function caliper(colors: string[]): Prop {
  const g = new THREE.Group();
  const steel = mat('#ccd2d6', { r: 0.3, m: 0.85 }),
    dark = mat('#28332e', { r: 0.5 });
  const sizes = [0.62, 0.4, 0.74, 0.3, 0.52];
  const xs = [-2.15, -1.08, 0, 1.06, 2.08];
  const blocks = sizes.map((w, i) => {
    const m = mat(colors[i], { r: 0.5 });
    const b = new THREE.Group();
    b.add(mesh(rbox(w, 0.5, 0.6, 0.04), m, 0, 0.25, 0));
    // each block hints at its field: text lines, picture frame, film strip, resistor bands, exam sheet
    const white = mat('#ffffff', { r: 0.7 });
    if (i === 0)
      for (let k = 0; k < 3; k++)
        b.add(mesh(box(w * (0.72 - k * 0.14), 0.045, 0.02), white, -w * 0.07 * k, 0.37 - k * 0.11, 0.3, false));
    if (i === 1)
      b.add(
        mesh(box(w * 0.7, 0.3, 0.02), white, 0, 0.26, 0.3, false),
        mesh(ball(0.06, 14).scale(1, 1, 0.3), m, 0, 0.26, 0.312, false)
      );
    if (i === 2)
      for (let k = 0; k < 4; k++)
        b.add(
          mesh(box(0.08, 0.07, 0.02), white, -0.26 + k * 0.172, 0.42, 0.3, false),
          mesh(box(0.08, 0.07, 0.02), white, -0.26 + k * 0.172, 0.08, 0.3, false)
        );
    if (i === 3)
      for (let k = 0; k < 3; k++)
        b.add(
          mesh(box(0.035, 0.5, 0.605), [mat('#7a3b12'), white, mat('#e8412a')][k], -0.08 + k * 0.08, 0.252, 0, false)
        );
    if (i === 4)
      for (let k = 0; k < 3; k++)
        b.add(
          mesh(box(0.06, 0.06, 0.02), white, -0.14, 0.38 - k * 0.12, 0.3, false),
          mesh(box(0.2, 0.03, 0.02), white, 0.05, 0.38 - k * 0.12, 0.3, false)
        );
    b.position.set(xs[i], 0, 0);
    g.add(b);
    return b;
  });
  const cal = new THREE.Group();
  const scale = canvasTexture(1024, 64, c => {
    c.fillStyle = '#dde2e4';
    c.fillRect(0, 0, 1024, 64);
    c.fillStyle = '#1d2b25';
    for (let i = 0; i <= 120; i++) c.fillRect(6 + i * 8.4, 64 - (i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 17), 2, 64);
  });
  const face = new THREE.MeshStandardMaterial({ map: scale, roughness: 0.32, metalness: 0.6 });
  const beam = mesh(
    box(3.3, 0.2, 0.07),
    [steel, steel, steel, steel, face, steel] as unknown as THREE.Material,
    1.35,
    0.93,
    0
  );
  const jaw = (dir: 1 | -1) =>
    mesh(
      extrude(
        polygon([
          [0, 0],
          [0, 0.86],
          [-dir * 0.34, 0.86],
          [-dir * 0.34, 0.66],
          [-dir * 0.1, 0]
        ]),
        0.07,
        0.008
      ).translate(0, 0, -0.035),
      steel,
      0,
      0.17,
      0
    );
  const left = jaw(1);
  const right = new THREE.Group();
  right.add(
    jaw(-1),
    mesh(rbox(0.62, 0.32, 0.13, 0.03), steel, 0.33, 0.93, 0.01),
    mesh(rbox(0.36, 0.15, 0.03, 0.02), dark, 0.36, 0.95, 0.075)
  );
  const read = mesh(box(0.28, 0.07, 0.01), mat(YELLOW, { e: 0.6 }), 0.36, 0.95, 0.092, false);
  right.add(read, mesh(cyl(0.05, 0.05, 0.08, 16), dark, 0.2, 1.12, 0));
  cal.add(beam, left, right);
  cal.position.z = 0.02;
  g.add(cal);
  let i = 0,
    wait = 0,
    y = 0.9,
    x = xs[0],
    gap = 0.9;
  return {
    group: g,
    poke: () => (wait = 99),
    update({ dt, on }) {
      wait += dt * (on > 0.4 ? 1 : 0);
      if (wait > 3.4) {
        i = (i + 1) % 5;
        wait = 0;
      }
      // lift, slide over, lower, close on the block
      const travel = wait < 1.1;
      y = damp(y, travel ? 0.72 : 0, 6, dt);
      x = damp(x, xs[i], wait > 0.35 ? 6 : 0.5, dt);
      const w = sizes[i];
      gap = damp(gap, wait > 1.7 ? w : w + 0.34, 6, dt);
      cal.position.y = y;
      left.position.x = x - gap / 2;
      right.position.x = x + gap / 2;
      beam.position.x = x - gap / 2 + 1.3;
      read.scale.x = 0.3 + gap;
      blocks.forEach((b, k) => (b.position.y = damp(b.position.y, k === i && wait > 1.9 ? 0.03 : 0, 8, dt)));
    }
  };
}
