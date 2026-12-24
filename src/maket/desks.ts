// The coloured objects, part 2: what stands on each person's desk, the people themselves, the empty desk and the post box.
import * as THREE from 'three';
import type { Burst, Frame, Prop } from './works';
import {
  Batch,
  PAPER,
  YELLOW,
  ball,
  box,
  boxAt,
  canvasTexture,
  clamp,
  cyl,
  damp,
  extrude,
  figureOutline,
  lerp,
  mat,
  mesh,
  ownMat,
  polygon,
  rbox,
  seeded,
  smooth,
  type Hair,
  type Pose,
  standee
} from './kit';
import { N_MARK } from './plan';

const TAU = Math.PI * 2;

// ---------- Görkem: the model of this model ----------
export function miniCampus(): Prop {
  const g = new THREE.Group();
  const turn = new THREE.Group();
  g.add(mesh(cyl(0.86, 0.9, 0.1, 64), mat('#1b1c1f', { r: 0.4 }), 0, 0.05, 0));
  turn.add(mesh(box(1.5, 0.05, 0.98), mat(PAPER, { r: 0.9 }), 0, 0.125, 0));
  const rooms: THREE.Group[] = [];
  const paper = mat(PAPER, { r: 0.9 }),
    ink = mat('#12291f', { r: 0.9 });
  const room = (x: number, z: number, w: number, d: number, col: string) => {
    const r = new THREE.Group();
    const b = new Batch();
    const h = 0.13,
      t = 0.022;
    for (const [bx, bz, bw, bd] of [
      [0, -d / 2, w, t],
      [-w / 2, 0, t, d],
      [w / 2, 0, t, d]
    ]) {
      b.add(paper, boxAt(bx, 0, bz, bw, h, bd));
      b.add(ink, boxAt(bx, h, bz, bw + 0.001, 0.008, bd + 0.001));
    }
    b.build(r);
    r.children.forEach(c => (c.matrixAutoUpdate = true));
    r.add(mesh(box(0.1, 0.17, 0.1), mat(col, { r: 0.4 }), 0, 0.085, 0));
    r.position.set(x, 0.15, z);
    rooms.push(r);
    turn.add(r);
  };
  ['#a273ff', '#8fc3e6', '#ff7a1a', '#d5562a', '#d9b26a'].forEach((c, i) =>
    room(-0.6 + i * 0.24, -0.33, 0.22, 0.26, c)
  );
  room(0.62, -0.24, 0.22, 0.44, YELLOW);
  ['#ffd21f', '#b57edc', '#9d8cff', '#4fa8ff', '#ff8a5b', '#4cbcff', '#5be3a0'].forEach((c, i) =>
    room(-0.62 + i * 0.165, 0.02, 0.15, 0.2, c)
  );
  room(0.6, 0.2, 0.24, 0.24, '#e8412a');
  const n = extrude(
    N_MARK.map(p => polygon(p.map(([x, y]) => [(x - 50) * 0.0034, (100 - y) * 0.0034] as [number, number]))),
    0.05
  );
  turn.add(mesh(n, mat(YELLOW, { r: 0.4 }), 0.12, 0.15, 0.32));
  turn.position.y = 0.02;
  g.add(turn);
  let at = 9;
  return {
    group: g,
    poke: () => (at = 0),
    update({ dt, on }) {
      turn.rotation.y += dt * 0.28 * on;
      if (at < 9) at += dt;
      // the rooms lift off the board one by one and settle back
      rooms.forEach((r, i) => {
        const p = clamp((at - i * 0.07) / 1.2);
        r.position.y = 0.15 + Math.sin(p * Math.PI) * 0.42;
        r.rotation.y = smooth(p) * TAU;
      });
    }
  };
}

// ---------- Gözde: a binary search tree; a touch walks it in order ----------
export function tree(color: string): Prop {
  const g = new THREE.Group();
  g.add(mesh(rbox(1.5, 0.1, 0.62, 0.04), mat('#3a2352', { r: 0.5 }), 0, 0.05, 0));
  const at: [number, number][] = [
    [0, 1.62],
    [-0.46, 1.14],
    [0.46, 1.14],
    [-0.7, 0.64],
    [-0.24, 0.64],
    [0.24, 0.64],
    [0.7, 0.64]
  ];
  const rod = mat('#e9dcf6', { r: 0.4 });
  const link = (a: [number, number], b: [number, number]) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const m = mesh(cyl(0.02, 0.02, Math.hypot(dx, dy), 8), rod, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
    m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    g.add(m);
  };
  for (let i = 1; i < 7; i++) link(at[(i - 1) >> 1], at[i]);
  for (const i of [3, 4, 5, 6]) link(at[i], [at[i][0], 0.1]);
  const hot = new THREE.Color(YELLOW),
    cold = new THREE.Color(color);
  const nodes = at.map(([x, y], i) => {
    const m = ownMat(color, { r: 0.28 });
    const n = mesh(ball(i ? (i < 3 ? 0.165 : 0.135) : 0.2, 28), m, x, y, 0);
    g.add(n);
    return { n, m };
  });
  const order = [3, 1, 4, 0, 5, 2, 6];
  let clock = 0;
  return {
    group: g,
    poke: () => (clock = 0.01),
    update({ t, dt, on }) {
      if (clock > 0) clock += dt;
      if (clock > 4.4) clock = 0;
      if (!clock && on > 0.9 && t % 9 < dt) clock = 0.01;
      nodes.forEach(({ n, m }, i) => {
        const k = order.indexOf(i);
        const w = clock ? clamp((clock - k * 0.42) / 0.2) * (1 - clamp((clock - 3.6) / 0.6)) : 0;
        const pop = clock ? Math.sin(clamp((clock - k * 0.42) / 0.4) * Math.PI) : 0;
        m.color.lerpColors(cold, hot, w);
        m.emissive.copy(hot).multiplyScalar(w * 0.35);
        n.scale.setScalar(1 + pop * 0.28);
      });
    }
  };
}

// ---------- Tuana: the ground station antenna, tracking a small aircraft ----------
export function antenna(color: string): Prop {
  const g = new THREE.Group();
  const main = mat(color, { r: 0.4, side: THREE.DoubleSide }),
    dark = mat('#2b2740', { r: 0.5 }),
    pale = mat('#ece8ff', { r: 0.5 });
  g.add(mesh(cyl(0.44, 0.52, 0.12, 40), dark, 0, 0.06, 0), mesh(cyl(0.1, 0.15, 0.62, 20), pale, 0, 0.42, 0));
  const yaw = new THREE.Group();
  yaw.position.y = 0.78;
  yaw.add(mesh(rbox(0.3, 0.24, 0.26, 0.05), dark));
  const pitch = new THREE.Group();
  const prof = Array.from({ length: 14 }, (_, i) => new THREE.Vector2((i / 13) * 0.72, 0.42 * (i / 13) ** 2));
  const bowl = mesh(new THREE.LatheGeometry(prof, 48).rotateX(Math.PI / 2), main, 0, 0.12, 0.14);
  pitch.add(bowl, mesh(new THREE.TorusGeometry(0.72, 0.022, 8, 56), pale, 0, 0.12, 0.56));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    const from = new THREE.Vector3(Math.cos(a) * 0.66, 0.12 + Math.sin(a) * 0.66, 0.5),
      to = new THREE.Vector3(0, 0.12, 0.84);
    const s = mesh(cyl(0.012, 0.012, from.distanceTo(to), 6).rotateX(Math.PI / 2), pale);
    s.position.copy(from).lerp(to, 0.5);
    s.lookAt(to);
    pitch.add(s);
  }
  pitch.add(mesh(cyl(0.05, 0.08, 0.14, 14).rotateX(Math.PI / 2), mat(YELLOW, { r: 0.4 }), 0, 0.12, 0.86));
  yaw.add(pitch);
  g.add(yaw);
  // aircraft
  const plane = new THREE.Group();
  const w = mat('#ffffff', { r: 0.4 });
  plane.add(
    mesh(cyl(0.028, 0.02, 0.32, 10).rotateX(Math.PI / 2), w),
    mesh(box(0.46, 0.012, 0.075), w, 0, 0.012, 0.02),
    mesh(box(0.16, 0.01, 0.045), w, 0, 0.01, -0.14),
    mesh(box(0.01, 0.08, 0.05), mat(color), 0, 0.045, -0.14)
  );
  g.add(plane);
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 40), m);
    pitch.add(r);
    return { r, m };
  });
  let ping = -1;
  const pos = new THREE.Vector3();
  return {
    group: g,
    poke: () => (ping = 0),
    update({ t, dt, on }) {
      const a = t * 0.62;
      pos.set(Math.sin(a) * 1.15, 1.72 + Math.sin(t * 1.1) * 0.12, 0.62 + Math.cos(a) * 0.5);
      plane.position.copy(pos);
      plane.rotation.set(0, Math.atan2(Math.cos(a) * 1.15, -Math.sin(a) * 0.5), 0);
      const ty = Math.atan2(pos.x, pos.z),
        tp = -Math.atan2(pos.y - 0.9, Math.hypot(pos.x, pos.z));
      yaw.rotation.y = damp(yaw.rotation.y, lerp(0.4, ty, Math.max(0.35, on)), 3, dt);
      pitch.rotation.x = damp(pitch.rotation.x, tp * 0.72, 3, dt);
      if (ping >= 0) ping += dt;
      if (ping > 2.2) ping = -1;
      rings.forEach(({ r, m }, i) => {
        const p = ping < 0 ? -1 : (ping - i * 0.28) / 1.3;
        const live = p > 0 && p < 1;
        m.opacity = live ? 0.85 * (1 - p) : 0;
        r.visible = live;
        r.position.set(0, 0.12, 0.9 + p * 1.1);
        r.scale.setScalar(1 + p * 2.6);
      });
    }
  };
}

// ---------- Kutay: a shelf scanned by a camera; every product gets a detection frame ----------
export function shelfScan(color: string): Prop {
  const g = new THREE.Group();
  const frame = mat('#1f3148', { r: 0.5 });
  g.add(
    mesh(rbox(1.75, 0.08, 0.5, 0.03), frame, 0, 0.04, -0.1),
    mesh(box(1.7, 0.05, 0.42), frame, 0, 0.74, -0.1),
    mesh(box(1.7, 0.05, 0.42), frame, 0, 1.4, -0.1)
  );
  g.add(
    mesh(box(0.05, 1.4, 0.42), frame, -0.85, 0.7, -0.1),
    mesh(box(0.05, 1.4, 0.42), frame, 0.85, 0.7, -0.1),
    mesh(box(1.7, 1.36, 0.02), mat('#dbe9fa', { r: 0.8 }), 0, 0.72, -0.3)
  );
  const items: { x: number; y: number; w: number; h: number; o: THREE.Object3D }[] = [];
  const cols = ['#ff5a4e', '#ffd21f', '#3fbf7f', '#ff8a3d', '#ffffff', '#e25aa8', '#39b8d8', '#ffe08a'];
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 4; i++) {
      const kind = (i + r) % 3,
        x = -0.6 + i * 0.4,
        y = r ? 0.765 : 0.08,
        h = kind === 2 ? 0.3 : 0.42;
      const m = mat(cols[r * 4 + i], { r: 0.45 });
      const o = new THREE.Group();
      if (kind === 0)
        o.add(
          mesh(rbox(0.25, h, 0.2, 0.02), m, 0, h / 2, 0),
          mesh(box(0.18, 0.12, 0.01), mat('#ffffff'), 0, h * 0.55, 0.102, false)
        );
      else if (kind === 1)
        o.add(
          mesh(cyl(0.1, 0.1, 0.28, 20), m, 0, 0.14, 0),
          mesh(cyl(0.035, 0.09, 0.09, 16), m, 0, 0.32, 0),
          mesh(cyl(0.04, 0.04, 0.05, 14), mat('#ffffff'), 0, 0.39, 0)
        );
      else
        o.add(
          mesh(cyl(0.12, 0.12, h, 24), m, 0, h / 2, 0),
          mesh(cyl(0.122, 0.122, 0.09, 24), mat('#ffffff'), 0, h / 2, 0)
        );
      o.position.set(x, y, -0.05);
      g.add(o);
      items.push({ x, y: y + h / 2, w: 0.32, h: h + 0.08, o });
    }
  const lines = mat(color, { e: 0.9 });
  const boxes = items.map(it => {
    const b = new THREE.Group();
    const s = 0.018,
      l = 0.09;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        b.add(
          mesh(box(l, s, s), lines, (sx * (it.w - l)) / 2, (sy * it.h) / 2, 0, false),
          mesh(box(s, l, s), lines, (sx * it.w) / 2, (sy * (it.h - l)) / 2, 0, false)
        );
    b.position.set(it.x, it.y, 0.13);
    g.add(b);
    return b;
  });
  // the camera rides a rail above the desk
  const rail = mesh(cyl(0.022, 0.022, 1.9, 10).rotateZ(Math.PI / 2), mat('#c6ccd0', { r: 0.3, m: 0.8 }), 0, 1.62, 0.62);
  g.add(rail);
  for (const x of [-0.92, 0.92])
    g.add(mesh(cyl(0.022, 0.022, 1.62, 10), mat('#c6ccd0', { r: 0.3, m: 0.8 }), x, 0.81, 0.62));
  const cam = new THREE.Group();
  cam.add(
    mesh(rbox(0.26, 0.17, 0.34, 0.04), mat(color, { r: 0.35 })),
    mesh(cyl(0.065, 0.075, 0.12, 20).rotateX(Math.PI / 2), mat('#12161c', { r: 0.2 }), 0, -0.01, -0.21),
    mesh(ball(0.016, 8), mat('#ff3b30', { e: 1.6 }), 0.08, 0.05, 0.175, false)
  );
  cam.position.set(0, 1.53, 0.62);
  g.add(cam);
  const beam = mesh(
    new THREE.PlaneGeometry(0.012, 1.34),
    new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.85 }),
    0,
    0.74,
    0.145,
    false
  );
  beam.receiveShadow = false;
  g.add(beam);
  let boost = 0,
    phase = 0;
  return {
    group: g,
    poke: () => (boost = 1),
    update({ dt, on }) {
      boost = Math.max(0, boost - dt * 0.42);
      phase += dt * (0.55 + boost * 3.2) * Math.max(0.25, on);
      const x = Math.sin(phase) * 0.8;
      beam.position.x = x;
      cam.position.x = x;
      cam.rotation.x = 0.55;
      boxes.forEach((b, i) => {
        const d = Math.abs(items[i].x - x);
        const seen = d < 0.17 ? 1 : 0;
        b.userData.k = damp(b.userData.k ?? 0, seen, seen ? 18 : 1.6, dt);
        const k = b.userData.k as number;
        b.visible = k > 0.06;
        b.scale.setScalar(1.25 - 0.25 * Math.min(1, k * 1.4));
        items[i].o.position.z = -0.05 + boost * 0.1 * k;
      });
    }
  };
}

// ---------- Mustafa: a circuit board on a stand ----------
export function circuit(color: string): Prop {
  const g = new THREE.Group();
  const tex = canvasTexture(1024, 720, c => {
    c.fillStyle = '#e2622f';
    c.fillRect(0, 0, 1024, 720);
    c.strokeStyle = '#ffc27a';
    c.lineWidth = 7;
    c.lineJoin = 'round';
    const rnd = seeded(31);
    for (let i = 0; i < 40; i++) {
      let x = 330 + Math.floor(rnd() * 10) * 40,
        y = 190 + Math.floor(rnd() * 9) * 40;
      c.beginPath();
      c.moveTo(x, y);
      const sx = rnd() > 0.5 ? 1 : -1,
        sy = rnd() > 0.5 ? 1 : -1;
      x += sx * (60 + rnd() * 160);
      c.lineTo(x, y);
      x += sx * 40;
      y += sy * 40;
      c.lineTo(x, y);
      y += sy * (40 + rnd() * 160);
      c.lineTo(x, y);
      c.stroke();
      c.fillStyle = '#ffe3bd';
      c.beginPath();
      c.arc(x, y, 11, 0, 7);
      c.fill();
      c.fillStyle = '#7a2a10';
      c.beginPath();
      c.arc(x, y, 5, 0, 7);
      c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,.55)';
    c.lineWidth = 3;
    c.strokeRect(22, 22, 980, 676);
  });
  const pcb = new THREE.Group();
  const side = mat('#8f3514', { r: 0.6 });
  pcb.add(
    mesh(box(1.9, 1.32, 0.05), [
      side,
      side,
      side,
      side,
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 }),
      side
    ] as unknown as THREE.Material)
  );
  const chip = mat('#17191c', { r: 0.45 }),
    pin = mat('#d6dadd', { r: 0.3, m: 0.85 });
  const ic = (x: number, y: number, w: number, h: number, pins: number) => {
    pcb.add(
      mesh(rbox(w, h, 0.09, 0.015, 2), chip, x, y, 0.075),
      mesh(
        cyl(0.02, 0.02, 0.005, 12).rotateX(Math.PI / 2),
        mat('#4a4f55'),
        x - w / 2 + 0.06,
        y + h / 2 - 0.06,
        0.122,
        false
      )
    );
    for (let i = 0; i < pins; i++)
      for (const s of [-1, 1])
        pcb.add(
          mesh(box(0.028, 0.06, 0.03), pin, x - w / 2 + ((i + 0.5) * w) / pins, y + s * (h / 2 + 0.025), 0.045, false)
        );
  };
  ic(0.02, 0.05, 0.52, 0.52, 8);
  ic(-0.62, -0.3, 0.34, 0.2, 5);
  ic(0.62, 0.36, 0.3, 0.18, 4);
  for (const [x, y, r, h, col] of [
    [-0.68, 0.36, 0.11, 0.26, '#26364f'],
    [-0.42, 0.42, 0.075, 0.2, '#26364f'],
    [0.66, -0.12, 0.09, 0.22, '#d9dde0']
  ] as const)
    pcb.add(mesh(cyl(r, r, h, 24).rotateX(Math.PI / 2), mat(col, { r: 0.35 }), x, y, 0.025 + h / 2));
  for (let i = 0; i < 3; i++) {
    const y = -0.16 + i * -0.11;
    pcb.add(mesh(cyl(0.032, 0.032, 0.17, 12).rotateZ(Math.PI / 2), mat('#e7cfa4'), 0.42, y, 0.06));
    [
      [-0.05, '#7a3b12'],
      [0, '#e8412a'],
      [0.05, '#ffd21f']
    ].forEach(([dx, col]) =>
      pcb.add(
        mesh(
          cyl(0.0335, 0.0335, 0.018, 12).rotateZ(Math.PI / 2),
          mat(col as string),
          0.42 + (dx as number),
          y,
          0.06,
          false
        )
      )
    );
  }
  pcb.add(mesh(rbox(0.3, 0.24, 0.12, 0.02), pin, -0.86, 0.02, 0.08));
  const leds = Array.from({ length: 8 }, (_, i) => {
    const m = ownMat(i % 2 ? '#7dff9a' : '#fff06a', { r: 0.3, e: 0.1 });
    pcb.add(mesh(cyl(0.034, 0.038, 0.07, 14).rotateX(Math.PI / 2), m, -0.42 + i * 0.12, -0.54, 0.06));
    return m;
  });
  pcb.position.set(0, 0.86, 0);
  pcb.rotation.x = -0.24;
  g.add(pcb);
  const wood = mat('#2b2f36', { r: 0.6 });
  g.add(
    mesh(rbox(1.3, 0.09, 0.62, 0.03), wood, 0, 0.045, 0),
    mesh(box(0.07, 0.5, 0.07), wood, -0.4, 0.28, -0.02),
    mesh(box(0.07, 0.5, 0.07), wood, 0.4, 0.28, -0.02)
  );
  g.userData.color = color;
  let chase = 0;
  return {
    group: g,
    poke: () => (chase = 2.8),
    update({ t, dt, on, pointer }) {
      chase = Math.max(0, chase - dt);
      pcb.rotation.y = damp(pcb.rotation.y, on * pointer.x * 0.4, 5, dt);
      leds.forEach((m, i) => {
        const run = chase
          ? Math.max(
              0,
              1 - Math.abs(((t * 14) % 14) - (i < 8 ? i : 0)) * 0.6,
              1 - Math.abs(14 - ((t * 14) % 14) - i) * 0.6
            )
          : 0;
        const idle = Math.sin(t * 2 + i * 1.7) > 0.55 ? 0.9 : 0.1;
        m.emissiveIntensity = damp(m.emissiveIntensity, chase ? run * 3.2 : idle * on + 0.1, 14, dt);
      });
    }
  };
}

// ---------- Kaan: one job goes in, a switch deals it to several tools ----------
export function dispatcher(color: string): Prop {
  const g = new THREE.Group();
  const dark = mat('#16324a', { r: 0.5 }),
    tube = new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.38,
      roughness: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false
    });
  g.add(mesh(rbox(1.9, 0.1, 0.8, 0.04), dark, 0, 0.05, 0), mesh(box(0.08, 1.5, 0.08), dark, 0, 0.85, -0.3));
  g.add(
    mesh(
      new THREE.CylinderGeometry(0.26, 0.09, 0.26, 28, 1, true),
      mat(color, { r: 0.35, side: THREE.DoubleSide }),
      0,
      1.74,
      0
    )
  );
  const hub = mesh(cyl(0.2, 0.2, 0.24, 32).rotateX(Math.PI / 2), mat(color, { r: 0.35 }), 0, 1.24, 0);
  const hand = mesh(box(0.06, 0.24, 0.03), mat('#ffffff', { r: 0.4 }), 0, 0, 0.135);
  hand.geometry.translate(0, -0.07, 0);
  hub.add(hand);
  g.add(hub, mesh(cyl(0.075, 0.075, 0.3, 20), tube, 0, 1.52, 0, false));
  const bins = [-0.66, 0, 0.66];
  const tint = ['#ff9d5c', '#ffffff', '#ffe04a'];
  const paths = bins.map((x, i) => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x * 0.12, 1.06, 0),
      new THREE.Vector3(x * 0.55, 0.9, 0.02),
      new THREE.Vector3(x * 0.98, 0.72, 0.03),
      new THREE.Vector3(x, 0.44, 0.03)
    ]);
    g.add(mesh(new THREE.TubeGeometry(c, 28, 0.075, 14), tube, 0, 0, 0, false));
    const m = mat(tint[i], { r: 0.5 });
    g.add(
      mesh(box(0.42, 0.24, 0.03), m, x, 0.22, 0.22),
      mesh(box(0.42, 0.24, 0.03), m, x, 0.22, -0.18),
      mesh(box(0.03, 0.24, 0.42), m, x - 0.2, 0.22, 0.02),
      mesh(box(0.03, 0.24, 0.42), m, x + 0.2, 0.22, 0.02)
    );
    return c;
  });
  type Ball = { o: THREE.Mesh; p: number; lane: number };
  const balls: Ball[] = Array.from({ length: 9 }, () => {
    const o = mesh(ball(0.058, 16), ownMat('#ffffff', { r: 0.25 }));
    o.visible = false;
    g.add(o);
    return { o, p: -1, lane: 0 };
  });
  let next = 0.4,
    lane = 0,
    rush = 0,
    aim = 0;
  const v = new THREE.Vector3();
  return {
    group: g,
    poke: () => (rush = 9),
    update({ dt, on }) {
      next -= dt * (rush > 0 ? 6 : 1) * Math.max(0.15, on);
      if (next < 0) {
        const b = balls.find(q => q.p < 0);
        if (b) {
          lane = (lane + 1 + (rush % 2)) % 3;
          b.lane = lane;
          b.p = 0;
          (b.o.material as THREE.MeshStandardMaterial).color.set('#ffffff');
          rush = Math.max(0, rush - 1);
        }
        next = 0.95;
      }
      const lead = balls.filter(b => b.p >= 0 && b.p < 0.42).sort((a, b) => b.p - a.p)[0];
      if (lead) aim = [-0.75, 0, 0.75][lead.lane];
      hub.rotation.z = damp(hub.rotation.z, aim, 12, dt);
      for (const b of balls) {
        if (b.p < 0) continue;
        b.p += dt * 0.62;
        if (b.p >= 1) {
          b.p = -1;
          b.o.visible = false;
          continue;
        }
        b.o.visible = true;
        if (b.p < 0.35) v.set(0, lerp(1.95, 1.3, (b.p / 0.35) ** 1.6), 0.0);
        else if (b.p < 0.42) v.set(bins[b.lane] * 0.06, lerp(1.3, 1.06, (b.p - 0.35) / 0.07), 0);
        else {
          paths[b.lane].getPoint(((b.p - 0.42) / 0.58) ** 1.3, v);
          v.y -= Math.max(0, b.p - 0.9) * 1.4;
          (b.o.material as THREE.MeshStandardMaterial).color.set(tint[b.lane]);
        }
        b.o.position.copy(v);
      }
    }
  };
}

// ---------- Sedat: the captured flag on a small server ----------
export function flag(color: string): Prop {
  const g = new THREE.Group();
  const dark = mat('#13221b', { r: 0.5 });
  for (let i = 0; i < 3; i++) {
    g.add(mesh(rbox(1.15, 0.17, 0.72, 0.03), dark, 0, 0.1 + i * 0.19, 0));
    for (let k = 0; k < 5; k++)
      g.add(mesh(box(0.09, 0.03, 0.01), mat('#33493f'), -0.05 + k * 0.12, 0.1 + i * 0.19, 0.362, false));
  }
  const leds = [0, 1, 2].map(i => {
    const m = ownMat(color, { e: 0.6 });
    g.add(mesh(ball(0.026, 10), m, -0.44, 0.1 + i * 0.19, 0.362, false));
    return m;
  });
  g.add(
    mesh(cyl(0.026, 0.03, 1.72, 14), mat('#dfe5e1', { r: 0.3, m: 0.6 }), -0.36, 1.44, 0),
    mesh(ball(0.055, 16), mat(YELLOW, { r: 0.3 }), -0.36, 2.32, 0)
  );
  const tex = canvasTexture(512, 320, c => {
    c.fillStyle = color;
    c.fillRect(0, 0, 512, 320);
    // braces with a flag between them, the way a CTF flag is written
    c.strokeStyle = '#0d2318';
    c.lineWidth = 26;
    c.lineCap = c.lineJoin = 'round';
    for (const s of [1, -1]) {
      c.save();
      c.translate(256, 160);
      c.scale(s, 1);
      c.beginPath();
      c.moveTo(-138, -92);
      c.quadraticCurveTo(-176, -92, -176, -54);
      c.quadraticCurveTo(-176, 0, -206, 0);
      c.quadraticCurveTo(-176, 0, -176, 54);
      c.quadraticCurveTo(-176, 92, -138, 92);
      c.stroke();
      c.restore();
    }
    c.fillStyle = '#0d2318';
    c.fillRect(196, 78, 18, 164);
    c.beginPath();
    c.moveTo(214, 82);
    c.lineTo(322, 118);
    c.lineTo(214, 156);
    c.fill();
  });
  const W = 1.18,
    H = 0.74;
  const geo = new THREE.PlaneGeometry(W, H, 16, 6).translate(W / 2, 0, 0);
  const rest = Float32Array.from(geo.attributes.position.array);
  const cloth = mesh(
    geo,
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide }),
    -0.34,
    1.86,
    0
  );
  g.add(cloth);
  let at = 9;
  return {
    group: g,
    poke: () => (at = 0),
    update({ t, dt, on }) {
      if (at < 9) at += dt;
      // captured: down, a beat of silence, then up again
      const y =
        at < 0.7
          ? 1.86 - smooth(at / 0.7) * 0.72
          : at < 1
            ? 1.14
            : at < 2.4
              ? lerp(1.14, 1.86, smooth((at - 1) / 1.4))
              : 1.86;
      cloth.position.y = y;
      const wind = 0.5 + 0.5 * on;
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = rest[i * 3],
          k = x / W;
        p.setZ(i, Math.sin(x * 5.2 - t * 5.4 + rest[i * 3 + 1] * 1.4) * 0.1 * k * wind);
        p.setY(i, rest[i * 3 + 1] - k * k * 0.06 + Math.cos(x * 4 - t * 4.6) * 0.018 * k);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
      leds.forEach((m, i) => (m.emissiveIntensity = Math.sin(t * (5 + i * 2.3) + i) > 0 || at < 2.4 ? 1.6 : 0.15));
    }
  };
}

// ---------- the empty desk: a lamp left on, and the outline of whoever comes next ----------
export function emptyDesk(burst: Burst): Prop {
  const g = new THREE.Group();
  const y = mat(YELLOW, { r: 0.4 });
  const lamp = new THREE.Group();
  lamp.add(mesh(cyl(0.2, 0.22, 0.06, 28), y, 0, 0.03, 0));
  const a1 = mesh(cyl(0.022, 0.022, 0.72, 10), y, -0.13, 0.38, 0);
  a1.rotation.z = 0.36;
  const a2 = mesh(cyl(0.022, 0.022, 0.62, 10), y, 0, 0.88, 0);
  a2.rotation.z = -1.02;
  const head = new THREE.Group();
  head.add(
    mesh(
      new THREE.CylinderGeometry(0.07, 0.2, 0.24, 28, 1, true),
      mat(YELLOW, { r: 0.4, side: THREE.DoubleSide }),
      0,
      0,
      0
    )
  );
  const bulbM = ownMat('#fff6cf', { e: 1.6 });
  head.add(mesh(ball(0.085, 16), bulbM, 0, -0.07, 0, false));
  head.position.set(0.3, 1.0, 0);
  head.rotation.z = 0.5;
  lamp.add(a1, a2, head);
  lamp.position.set(-0.85, 0, -0.3);
  g.add(lamp);
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: '#ffe27a',
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      alphaMap: canvasTexture(128, 128, c => {
        const r = c.createRadialGradient(64, 64, 4, 64, 64, 64);
        r.addColorStop(0, '#fff');
        r.addColorStop(1, '#000');
        c.fillStyle = r;
        c.fillRect(0, 0, 128, 128);
      })
    })
  );
  pool.position.set(-0.4, 0.012, -0.3);
  g.add(pool);
  // dashed outline: cut here
  const pts = figureOutline()
    .getSpacedPoints(132)
    .map(p => new THREE.Vector3(p.x, p.y, 0));
  const dashes = new THREE.Group();
  const dm = mat('#e8412a', { r: 0.5, e: 0.25 });
  for (let i = 0; i < pts.length - 1; i += 2) {
    const a = pts[i],
      b = pts[i + 1];
    const d = mesh(cyl(0.017, 0.017, a.distanceTo(b) * 1.15, 6).rotateX(Math.PI / 2), dm);
    d.position.copy(a).lerp(b, 0.5);
    d.lookAt(b);
    dashes.add(d);
  }
  dashes.position.set(-2.05, -0.78, 0.45);
  dashes.scale.setScalar(1.08);
  dashes.rotation.y = 0.3;
  g.add(dashes);
  let lit = 1;
  const at = new THREE.Vector3();
  return {
    group: g,
    poke: () => {
      lit = lit ? 0 : 1;
      if (lit) burst(head.localToWorld(at.set(0, -0.2, 0)), 5, '#ffe27a');
    },
    update({ t, dt, on }) {
      bulbM.emissiveIntensity = damp(bulbM.emissiveIntensity, lit * 1.8, 12, dt);
      (pool.material as THREE.MeshBasicMaterial).opacity = damp(
        (pool.material as THREE.MeshBasicMaterial).opacity,
        lit * 0.55,
        12,
        dt
      );
      dashes.children.forEach((d, i) =>
        d.scale.setScalar(1 + 0.5 * on * Math.max(0, Math.sin(t * 2.4 - i * 0.16)) ** 6)
      );
    }
  };
}

// ---------- the post box: messages to the team ----------
export function postbox(): Prop {
  const g = new THREE.Group();
  const y = mat(YELLOW, { r: 0.38 }),
    dark = mat('#1b2b23', { r: 0.6 });
  const s = new THREE.Shape();
  s.moveTo(-0.52, 0);
  s.lineTo(0.52, 0);
  s.lineTo(0.52, 0.55);
  s.absarc(0, 0.55, 0.52, 0, Math.PI, false);
  s.closePath();
  g.add(mesh(extrude(s, 1.5, 0.03, 20).translate(0, 0, -0.75), y, 0, 1.0, 0));
  g.add(mesh(box(0.16, 1.02, 0.16), dark, 0, 0.5, 0), mesh(cyl(0.42, 0.46, 0.07, 32), dark, 0, 0.035, 0));
  g.add(mesh(rbox(0.72, 0.09, 0.04, 0.02), dark, 0, 1.72, 0.79));
  const n = extrude(
    N_MARK.map(p => polygon(p.map(([a, b]) => [(a - 50) * 0.0042, (50 - b) * 0.0042] as [number, number]))),
    0.03
  );
  g.add(mesh(n, dark, 0, 1.36, 0.775));
  const arm = new THREE.Group();
  arm.position.set(0.58, 1.42, 0.2);
  const red = mat('#e8412a', { r: 0.4 });
  arm.add(
    mesh(box(0.05, 0.62, 0.07), red, 0, 0.27, 0),
    mesh(box(0.05, 0.24, 0.34), red, 0, 0.5, 0.15),
    mesh(cyl(0.06, 0.06, 0.08, 16).rotateZ(Math.PI / 2), red)
  );
  g.add(arm);
  const letter = new THREE.Group();
  const env = canvasTexture(256, 160, c => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, 256, 160);
    c.strokeStyle = '#17614f';
    c.lineWidth = 6;
    c.strokeRect(6, 6, 244, 148);
    c.beginPath();
    c.moveTo(6, 8);
    c.lineTo(128, 96);
    c.lineTo(250, 8);
    c.stroke();
  });
  letter.add(mesh(box(0.62, 0.39, 0.02), new THREE.MeshStandardMaterial({ map: env, roughness: 0.7 })));
  g.add(letter);
  let at = 9;
  return {
    group: g,
    poke: () => (at = 0),
    update({ t, dt, on }) {
      if (at < 9) at += dt;
      const p = at < 1.5 ? smooth(clamp(at / 1.5)) : 0;
      if (at < 1.5) {
        letter.position.set(
          lerp(-1.15, 0, p),
          lerp(2.05, 1.72, p) + Math.sin(p * Math.PI) * 0.35,
          lerp(1.5, 0.62, p ** 2)
        );
        letter.rotation.set(lerp(-0.2, -Math.PI / 2, p), 0, lerp(0.25, 0, p));
        letter.scale.setScalar(p > 0.96 ? 0.001 : 1);
      } else {
        const back = smooth(clamp((at - 2) / 0.6));
        letter.position.set(-1.15, 2.05 + Math.sin(t * 1.5) * 0.06, 1.5 - 0.6);
        letter.rotation.set(-0.12, 0.3, 0.2 + Math.sin(t * 1.1) * 0.05);
        letter.scale.setScalar(Math.max(0.001, back));
      }
      arm.rotation.x = damp(arm.rotation.x, at > 1.3 && at < 9 ? 0 : 1.35 - 0.1 * on, 7, dt);
    }
  };
}

// ---------- the seven people: coloured figures that walk to the amphitheatre for the Sunday demo ----------
export type Person = {
  id: string;
  color: string;
  desk: [number, number];
  seat: [number, number, number];
  pose: Pose;
  /** from the person's own avatar choice in team.json */
  hair: Hair;
  acc: string;
};
export function people(list: Person[], parent: THREE.Object3D) {
  // the strut that keeps a cut-out card standing
  const strut = extrude(
    polygon([
      [0.02, 0],
      [0.34, 0],
      [0.02, 0.62]
    ]),
    0.05
  )
    .translate(0, 0, -0.025)
    .rotateY(Math.PI / 2);
  const board = mat('#cfa468', { r: 0.95 });
  const dark = mat('#12291f', { r: 0.45 });
  const figs = list.map((p, i) => {
    const o = new THREE.Group();
    o.add(standee(p.pose, p.hair, p.color), mesh(strut, board));
    if (p.acc === 'phones') {
      o.add(mesh(new THREE.TorusGeometry(0.142, 0.017, 8, 28, Math.PI), dark, 0, 1.63, 0));
      for (const s of [-1, 1]) o.add(mesh(rbox(0.05, 0.12, 0.11, 0.02, 2), dark, s * 0.14, 1.6, 0));
    }
    if (p.acc === 'glasses') {
      for (const s of [-1, 1]) o.add(mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 20), dark, s * 0.042, 1.605, 0.045));
      o.add(mesh(box(0.02, 0.008, 0.008), dark, 0, 1.608, 0.045));
    }
    parent.add(o);
    return { o, p, i, k: 0, jump: 0, out: 1 };
  });
  return {
    objects: figs.map(f => ({ id: f.p.id, group: f.o })),
    hop: (id: string) => figs.forEach(f => f.p.id === id && (f.jump = 1)),
    /** meet: 0 = everyone at their desk, 1 = everyone in the amphitheatre. greet: who steps out from behind the desk */
    update({ dt }: Pick<Frame, 'dt'>, meet: number, greet: (id: string) => boolean, cam: THREE.Vector3) {
      for (const f of figs) {
        const goal = clamp(meet * 1.6 - (f.i / figs.length) * 0.6);
        f.k = damp(f.k, goal, 3.4, dt);
        f.jump = Math.max(0, f.jump - dt * 1.8);
        f.out = damp(f.out, greet(f.p.id) ? 1 : 0, 4.5, dt);
        // behind the desk while someone else is being visited, beside it when the visitor arrives
        const step = smooth(clamp(f.out));
        const [dx, dz] = [f.p.desk[0] + (1 - step) * 1.5, f.p.desk[1] - (1 - step) * 1.75],
          [sx, sy, sz] = f.p.seat;
        const e = smooth(clamp(f.k));
        const walk = Math.abs(Math.sin(e * Math.PI * 7)) * 0.32 * Math.sin(e * Math.PI) + Math.sin(e * Math.PI) * 1.1;
        f.o.position.set(
          lerp(dx, sx, e),
          lerp(0, sy, e) +
            walk +
            Math.sin(f.jump * Math.PI) * 0.45 +
            Math.abs(Math.sin(step * Math.PI * 3)) * 0.12 * (1 - e),
          lerp(dz, sz, e)
        );
        // cut-out figures turn a little toward the viewer at their desk and face the screen in the amphitheatre
        const face = Math.atan2(cam.x - f.o.position.x, cam.z - f.o.position.z);
        f.o.rotation.y = lerp(clamp(face, -0.7, 0.7), f.i === 0 ? 0.1 : Math.PI + 0.1, e);
      }
    }
  };
}

// ---------- the screen of the amphitheatre: the week as seven cells, Friday brief to Sunday demo ----------
export function weekScreen(): Prop {
  const g = new THREE.Group();
  g.add(mesh(rbox(5.2, 2.5, 0.12, 0.04), mat('#12291f', { r: 0.6 }), 0, 1.25, 0));
  const cells = Array.from({ length: 7 }, (_, i) => {
    const big = i === 0 || i === 2;
    const m = ownMat(big ? YELLOW : '#8fd0b4', { r: 0.6, e: 0.15 });
    const h = big ? 1.9 : 0.9;
    const o = mesh(box(0.56, h, 0.05), m, -2.04 + i * 0.68, 0.28 + h / 2, 0.075, false);
    g.add(o);
    return m;
  });
  const now = mesh(box(0.05, 2.2, 0.06), mat('#e8412a', { e: 0.6 }), -2.3, 1.25, 0.12, false);
  g.add(now);
  let extra = 0;
  return {
    group: g,
    poke: () => (extra = 1),
    update({ t, dt, on }) {
      extra = Math.max(0, extra - dt * 0.4);
      const p = ((t * (0.07 + extra * 0.25)) % 1) * 7;
      now.position.x = -2.38 + p * 0.68;
      cells.forEach(
        (m, i) => (m.emissiveIntensity = damp(m.emissiveIntensity, Math.floor(p) === i ? 0.95 : 0.16 + 0.1 * on, 8, dt))
      );
    }
  };
}
