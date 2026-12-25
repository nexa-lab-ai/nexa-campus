// Runs the scale model: camera path, light, shadows, touch, and quality control.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildModel } from './building';
import {
  antenna,
  circuit,
  dispatcher,
  emptyDesk,
  flag,
  miniCampus,
  people,
  postbox,
  shelfScan,
  tree,
  weekScreen
} from './desks';
import { bellBoard, cardBox, clapper } from './fellows';
import { GROUND, clamp, clearMaterials, damp, inkable, lerp, smooth, type Pose } from './kit';
import { AMFI_AT, BENCH_AT, DESK_AT, DESK_H, EMPTY_AT, PLINTH_H, POST_AT, WORK_AT, type Stop } from './plan';
import { agent, application, automation, caliper, prototype, type Burst, type Prop } from './works';

export type StageOptions = {
  /** the walk: camera stops in order, the overview first */
  stops: Stop[];
  /** person id -> colour */
  colors: Record<string, string>;
  /** person id -> hair chosen in the profile form */
  hair: Record<string, string>;
  /** phones and small tablets: fewer pixels, smaller shadow map */
  low: boolean;
  onReady?: () => void;
  /** every frame: where the current subject meets its label's leader line, and how settled the view is (0..1) */
  onAnchor?: (id: string, x: number, y: number, settled: number) => void;
  /** opening only: the object that is in colour right now, and where its name tag goes */
  onTag?: (id: string, x: number, y: number, show: number) => void;
  /** an object was touched while it was not the current subject */
  onPick?: (id: string) => void;
};

const LENS = 30;
/** Frames a second while the visitor moves around, and while they only look. Fast monitors do not get more: it would only heat the GPU. */
const BUSY = 60;
const CALM = 30;
/** The model stops drawing after this many ms without input, or much sooner when another window is in use. */
const REST = 45000;
const REST_AWAY = 1200;
/** Seconds each object stays in colour while nobody is pointing at the model. */
const TURN = 2.6;
/** Where a leader line touches each subject, in the subject's own space. People whose label is on their side are met themselves. */
const ANCHOR: Record<string, [number, number, number]> = {
  uygulama: [1.12, 0.8, 0.5],
  otomasyon: [-1.18, 0.47, 0.3],
  ajan: [1.08, 0.05, 0.1],
  prototip: [-1.06, 0.75, 0],
  gorkem: [0.88, 0.05, 0],
  tuana: [0.1, 0.8, 0.1],
  mustafa: [0.96, 0.9, 0],
  duygu: [0.7, 0.3, 0.2],
  kaan: [0.95, 0.24, 0.1],
  bench: [2.4, 0.3, 0.3],
  hafta: [-2.6, 1.2, 0],
  basvur: [1.35, -0.05, 0.3],
  iletisim: [-0.52, 1.35, 0.3]
};
const POSE: Record<string, Pose> = {
  gorkem: 'show',
  gozde: 'hold',
  tuana: 'pocket',
  kutay: 'walk',
  mustafa: 'pocket',
  elif: 'show',
  duygu: 'hold',
  alper: 'walk',
  kaan: 'hold',
  sedat: 'wave'
};

export class Stage {
  readonly canvas = document.createElement('canvas');
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(LENS, 1, 0.8, 700);
  private sun = new THREE.DirectionalLight('#fff6ea', 3.3);
  private flash = new THREE.PointLight('#ffffff', 0, 26, 1.6);
  private props = new Map<string, Prop>();
  private stops: Stop[];
  private crew!: ReturnType<typeof people>;
  private anchors = new Map<string, THREE.Object3D>();
  /** how much of its own colour each object shows (kit.ts, inkable) */
  private inks: { id: string; dial: { value: number }; at: THREE.Object3D; person: boolean }[] = [];
  private pointed = -99;
  private ray = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private look = new THREE.Vector2();
  private tgt = new THREE.Vector3();
  private corner = new THREE.Vector3();
  private at = 0;
  private goal = 0;
  private raf = 0;
  private last = 0;
  private time = 0;
  private frame = 0;
  private dpr: number;
  private slow = 0;
  private seen = 0;
  private times: number[] = [];
  private size = { w: 1, h: 1 };
  private hover = '';
  /** lower edge of the opening headline, px from the top of the canvas: the model starts below it */
  private opening = 0;
  private dead = false;
  private ready = false;
  /** time of the last input, of the last screen refresh and of the next frame to draw */
  private touched = 0;
  private tick = 0;
  private due = 0;
  /** still mode (tools/screens/stills.mjs): no text beside the subject, so nothing is pushed aside */
  private centred = false;

  constructor(
    private host: HTMLElement,
    private opt: StageOptions
  ) {
    this.stops = opt.stops;
    const r = (this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance'
    }));
    // sharpness budget: about 2.8 million pixels a frame, which integrated graphics can fill at 60 fps
    const budget = Math.max(1, Math.sqrt(2.8e6 / Math.max(1, host.clientWidth * host.clientHeight)));
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5, budget);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    host.appendChild(this.canvas);

    const { scene } = this;
    scene.background = new THREE.Color(GROUND);
    scene.fog = new THREE.Fog(GROUND, 62, 120);
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.24;
    pm.dispose();
    scene.add(new THREE.HemisphereLight('#e9f0fa', '#a9a8a6', 0.98));
    const map = opt.low ? 1024 : 2048;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(map, map);
    this.sun.shadow.radius = 3.2;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 140;
    scene.add(this.sun, this.sun.target, this.flash);

    buildModel(scene);
    this.furnish();
    this.jump(0);
    this.resize();
    this.listen();
    this.warmUp();
  }

  /** Place of an object on this walk; far away from every stop when it is only scenery here. */
  private index(id: string) {
    const i = this.stops.findIndex(s => s.id === id);
    return i < 0 ? -99 : i;
  }

  private furnish() {
    const c = (id: string) => this.opt.colors[id] ?? '#ffffff';
    const burst: Burst = (at, power, color = '#ffffff') => {
      this.flash.position.copy(at);
      this.flash.color.set(color);
      this.flash.intensity = power;
    };
    const put = (id: string, prop: Prop, x: number, y: number, z: number, s = 1, turn = 0) => {
      prop.group.position.set(x, y, z);
      prop.group.scale.setScalar(s);
      prop.group.rotation.y = turn;
      prop.group.traverse(o => (o.userData.id = id));
      this.scene.add(prop.group);
      this.props.set(id, prop);
    };
    const work = (id: string, p: Prop, turn = 0) => put(id, p, WORK_AT[id][0], PLINTH_H, WORK_AT[id][1], 1, turn);
    work('uygulama', application(), 0.24);
    work('otomasyon', automation(), -0.24);
    work('ajan', agent(), 0.1);
    work('prototip', prototype(), -0.22);
    const desk = (id: string, p: Prop, s: number, turn = 0) =>
      put(id, p, DESK_AT[id][0], DESK_H, DESK_AT[id][1] + 0.05, s, turn);
    desk('gorkem', miniCampus(Object.keys(DESK_AT).map(c)), 0.8);
    desk('gozde', tree(c('gozde')), 0.86, -0.25);
    desk('tuana', antenna(c('tuana')), 0.86);
    desk('kutay', shelfScan(c('kutay')), 0.88, -0.2);
    desk('mustafa', circuit(c('mustafa')), 0.95, -0.22);
    desk('elif', clapper(c('elif')), 0.9, -0.16);
    desk('duygu', cardBox(c('duygu')), 0.95, -0.24);
    desk('alper', bellBoard(c('alper')), 0.9, -0.2);
    desk('kaan', dispatcher(c('kaan')), 0.82, -0.2);
    desk('sedat', flag(c('sedat')), 0.82, -0.1);
    // blocks follow the contributors of NEXA-Bench: Sedat, Tuana, Kaan, Mustafa, Kutay
    put('bench', caliper(['sedat', 'tuana', 'kaan', 'mustafa', 'kutay'].map(c)), BENCH_AT[0], 0.6, BENCH_AT[1] + 0.1);
    put('hafta', weekScreen(), AMFI_AT[0], 0.22, -12.35);
    put('basvur', emptyDesk(burst), EMPTY_AT[0], DESK_H, EMPTY_AT[1]);
    put('iletisim', postbox(), POST_AT[0], 0, POST_AT[1], 1, -0.35);

    const ids = Object.keys(DESK_AT);
    this.crew = people(
      ids.map((id, i) => {
        const [x, z] = DESK_AT[id];
        const hair = this.opt.hair[id];
        const row = Math.floor((i - 1) / 3);
        return {
          id,
          color: c(id),
          pose: POSE[id],
          hair: hair === 'long' ? 'long' : 'short',
          desk: [x - 1.66, z + 0.2],
          // Görkem stands by the screen; the others take the steps
          seat:
            i === 0
              ? [AMFI_AT[0] + 3.05, 0.22, -11.7]
              : [
                  AMFI_AT[0] - 1.6 + ((i - 1) % 3) * 1.9 + (row % 2) * 0.9,
                  0.28 * (1 + row),
                  AMFI_AT[1] + 0.6 + row * 1.45
                ]
        };
      }),
      this.scene
    );
    this.crew.objects.forEach(f => f.group.traverse(o => (o.userData.person = f.id)));
    this.props.forEach((p, id) => this.inks.push({ id, dial: inkable(p.group), at: p.group, person: false }));
    this.crew.objects.forEach(f => this.inks.push({ id: f.id, dial: inkable(f.group), at: f.group, person: true }));
    for (const s of this.stops) {
      const at = ANCHOR[s.id];
      const parent = at ? this.props.get(s.id)?.group : this.crew.objects.find(o => o.id === s.id)?.group;
      if (!parent) continue;
      const a = new THREE.Object3D();
      a.position.set(...(at ?? ([-0.2, 1.3, 0] as const)));
      parent.add(a);
      this.anchors.set(s.id, a);
    }
  }

  /** Compile every shader and upload every texture before showing the model, so scrolling never stutters. */
  private async warmUp() {
    this.scene.traverse(o => {
      const m = (o as THREE.Mesh).material;
      for (const x of Array.isArray(m) ? m : m ? [m] : []) {
        const t = (x as THREE.MeshStandardMaterial).map;
        if (t) this.renderer.initTexture(t);
      }
    });
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => undefined);
    if (this.dead) return;
    this.step(performance.now());
    this.ready = true;
    this.opt.onReady?.();
    this.wake();
  }

  // ---------- input ----------
  private onMove = (e: PointerEvent) => {
    this.wake();
    this.pointer.set((e.clientX / this.size.w) * 2 - 1, 1 - (e.clientY / this.size.h) * 2);
    if (e.pointerType === 'mouse' && e.target === this.canvas) {
      this.pointed = this.time;
      this.hover = this.hit();
      this.canvas.style.cursor = this.hover ? 'pointer' : '';
    }
  };
  private onClick = (e: MouseEvent) => {
    this.pointer.set((e.clientX / this.size.w) * 2 - 1, 1 - (e.clientY / this.size.h) * 2);
    const id = this.hit();
    if (!id) return;
    const here = this.stops[Math.round(this.goal)].id;
    if (id === here) this.poke(id);
    else this.opt.onPick?.(id);
  };
  private onVisible = () => (document.hidden ? this.pause() : this.wake());
  private onFocus = () => this.wake();
  private onLost = (e: Event) => e.preventDefault();
  private listen() {
    window.addEventListener('pointermove', this.onMove, { passive: true });
    this.canvas.addEventListener('click', this.onClick);
    this.canvas.addEventListener('webglcontextlost', this.onLost);
    document.addEventListener('visibilitychange', this.onVisible);
    window.addEventListener('focus', this.onFocus);
  }
  private hit() {
    this.ray.setFromCamera(this.pointer, this.camera);
    const groups = [...[...this.props.values()].map(p => p.group), ...this.crew.objects.map(o => o.group)];
    const first = this.ray.intersectObjects(groups, true).find(h => h.object.visible)?.object.userData;
    const id = (first?.id ?? first?.person ?? '') as string;
    // scenery of the other walk cannot be picked
    return this.index(id) < 0 ? '' : id;
  }

  // ---------- public ----------
  /** Where the visitor is on the walk: 0 = first stop, 1 = second, fractions in between. */
  setProgress(p: number) {
    const goal = clamp(p, 0, this.stops.length - 1);
    if (goal === this.goal) return;
    this.goal = goal;
    this.wake();
  }
  setOpening(px: number) {
    this.opening = px;
  }
  jump(p: number) {
    this.setProgress(p);
    this.at = this.goal;
  }
  poke(id: string) {
    this.wake();
    this.props.get(id)?.poke();
    this.crew.hop(id);
  }
  resize() {
    const w = this.host.clientWidth || 1,
      h = this.host.clientHeight || 1;
    this.size = { w, h };
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.seen = 0;
    if (!this.ready) return;
    // a new size clears the canvas: fill it at once, also while the model rests
    this.pose();
    this.renderer.render(this.scene, this.camera);
    this.wake();
  }
  /** Something happened: draw again, at full rate for a moment. */
  private wake() {
    if (!this.ready) return;
    this.touched = performance.now();
    this.play();
  }
  private play() {
    if (this.raf || this.dead || document.hidden) return;
    this.last = this.tick = performance.now();
    this.due = 0;
    const loop = (now: number) => {
      const refresh = now - this.tick;
      this.tick = now;
      const idle = now - this.touched;
      const flying = this.at !== this.goal;
      if (!flying && idle > (document.hasFocus() ? REST : REST_AWAY)) return this.pause();
      this.raf = requestAnimationFrame(loop);
      if (now < this.due - 1) return;
      this.due = Math.max(now, this.due + 1000 / (flying || idle < 2500 ? BUSY : CALM));
      this.step(now);
      this.watch(refresh);
    };
    this.raf = requestAnimationFrame(loop);
  }
  pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  /** Average frames per second over the last two seconds, for the performance check. */
  stats() {
    const t = this.times;
    const avg = t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);
    return {
      fps: Math.round(1000 / avg),
      worst: Math.round(Math.max(0, ...t)),
      dpr: this.dpr,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles
    };
  }
  /** One framed picture of a stop, used to make the still images. */
  still(id: string, seconds = 3) {
    this.pause();
    this.centred = true;
    this.jump(this.index(id));
    this.pointer.set(0.1, 0);
    let now = this.last;
    for (let i = 0; i < seconds * 30; i++) this.step((now += 33), i < seconds * 30 - 1);
    return this.canvas.toDataURL('image/png');
  }
  dispose() {
    this.dead = true;
    this.pause();
    window.removeEventListener('pointermove', this.onMove);
    document.removeEventListener('visibilitychange', this.onVisible);
    window.removeEventListener('focus', this.onFocus);
    this.scene.traverse(o => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        (x as THREE.MeshStandardMaterial).map?.dispose();
        x.dispose();
      }
    });
    clearMaterials();
    this.renderer.dispose();
    this.canvas.remove();
  }

  // ---------- one frame ----------
  private step(now: number, dry = false) {
    const raw = now - this.last;
    this.last = now;
    const dt = Math.min(Math.max(raw, 0) / 1000, 0.05);
    this.time += dt;
    this.frame++;
    this.at = Math.abs(this.goal - this.at) < 0.0004 ? this.goal : damp(this.at, this.goal, 7, dt);
    this.look.x = damp(this.look.x, this.pointer.x, 4, dt);
    this.look.y = damp(this.look.y, this.pointer.y, 4, dt);

    this.pose();
    const p = this.at;
    this.props.forEach((prop, id) => {
      const d = Math.abs(this.index(id) - p);
      // near the hero everything idles; elsewhere only the current subject and its neighbours move
      const hero = clamp(1 - p);
      if (d < 1.6 || hero > 0)
        prop.update?.({ t: this.time, dt, on: Math.max(clamp(1.25 - d), hero * 0.45), pointer: this.look });
    });
    this.crew.update(
      { dt },
      this.meeting(p),
      id => p < 0.6 || Math.abs(this.index(id) - p) < 0.55,
      this.camera.position
    );
    this.colour(p, dt);
    this.flash.intensity = this.flash.intensity < 0.05 ? 0 : damp(this.flash.intensity, 0, 6.5, dt);

    if (dry) return;
    // shadows cost as much as the picture: every second frame is enough unless the camera is on its way
    if (this.centred || this.frame % 2 === 0 || (!this.opt.low && this.at !== this.goal))
      this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    this.point();
    this.times.push(raw);
    if (this.times.length > 120) this.times.shift();
  }

  /** How far everyone is on the way to the Sunday demo in the amphitheatre. */
  private meeting = (p: number) => smooth(clamp(1.25 - Math.abs(p - this.index('hafta')) * 1.25));

  /** White model, coloured subject: only what the visitor is looking at shows its own colours. */
  private colour(p: number, dt: number) {
    const first = clamp(1 - p * 2.5);
    const opening = this.centred ? 0 : first;
    const all = this.stops[0].lit ? first : 0;
    const meet = this.meeting(p);
    let lit = '';
    if (opening) {
      // on phones the ends of the model run off the screen: those objects sit this one out
      const tour = this.inks.filter(
        k =>
          !k.person &&
          this.stops[this.index(k.id)]?.tour &&
          Math.abs(k.at.getWorldPosition(this.corner).project(this.camera).x) < 0.92
      );
      if (this.time - this.pointed < 5) {
        // the object nearest to the pointer, if it is close enough
        let best = 110;
        for (const k of tour) {
          const v = k.at.getWorldPosition(this.corner).project(this.camera);
          const d = Math.hypot(((v.x - this.pointer.x) / 2) * this.size.w, ((v.y - this.pointer.y) / 2) * this.size.h);
          if (d < best) [best, lit] = [d, k.id];
        }
      } else if (tour.length) lit = tour[Math.floor(this.time / TURN) % tour.length].id;
    }
    for (const k of this.inks) {
      const i = this.index(k.id);
      const here = clamp(1.35 - Math.abs(i - p) * 1.7) * (1 - opening);
      const goal = Math.max(here, k.person ? meet : 0, k.id === lit ? opening : 0, this.stops[i]?.tour ? all : 0);
      k.dial.value = damp(k.dial.value, goal, goal > k.dial.value ? 5 : 3, dt);
    }
    if (!this.opt.onTag) return;
    const tagged = this.inks.find(k => !k.person && k.id === lit);
    if (!tagged) return this.opt.onTag('', 0, 0, 0);
    const v = tagged.at.getWorldPosition(this.corner);
    v.y += 2.1;
    v.project(this.camera);
    this.opt.onTag(
      lit,
      ((v.x + 1) / 2) * this.size.w,
      ((1 - v.y) / 2) * this.size.h,
      opening * smooth(clamp(tagged.dial.value * 1.4 - 0.4))
    );
  }

  private pose() {
    const i = Math.min(Math.floor(this.at), this.stops.length - 2);
    const a = this.stops[i],
      b = this.stops[i + 1];
    // dwell at each stop, travel in between
    const e = smooth(clamp((this.at - i - 0.16) / 0.68));
    const { w, h } = this.size;
    // narrow windows step back so the subject fits
    const fit = (s: typeof a) => (s.whole ? clamp(1.714 / (w / h), 0.94, 2.15) : clamp(1.32 / (w / h), 1, 2.45));
    const tall = lerp(fit(a), fit(b), e);
    const mix = (k: 0 | 1 | 2, key: 'pos' | 'tgt') => lerp(a[key][k], b[key][k], e);
    this.tgt.set(mix(0, 'tgt'), mix(1, 'tgt'), mix(2, 'tgt'));
    const hop = Math.hypot(a.tgt[0] - b.tgt[0], a.tgt[2] - b.tgt[2]);
    const lift = Math.sin(e * Math.PI) * Math.min(5, hop * 0.17);
    const c = this.camera.position.set(mix(0, 'pos'), mix(1, 'pos') + lift, mix(2, 'pos') + lift * 0.5);
    this.camera.fov = lerp(a.lens ?? LENS, b.lens ?? LENS, e);
    const far = c.distanceTo(this.tgt);
    c.sub(this.tgt).multiplyScalar(tall).add(this.tgt);
    const portrait = w / h < 0.95;
    const straight = portrait ? lerp(+!!a.straight, +!!b.straight, e) : 0;
    // the person stands left of the desk, so the middle of the pair is a little to the left too
    this.tgt.x -= straight * 0.35;
    c.x = lerp(c.x, this.tgt.x, straight);
    const sway = far * 0.028;
    c.x += this.look.x * sway;
    c.y += this.look.y * sway * 0.6;
    this.camera.lookAt(this.tgt);
    const side = lerp(a.side * (a.shift ?? 0.2), b.side * (b.shift ?? 0.2), e);
    // phones: the card covers the lower half, so the subject moves up; the opening has its headline on top instead
    const down = (s: typeof a) => (portrait ? (s.whole ? this.openingDrop() : -0.235) : (s.drop ?? 0));
    if (this.centred) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, portrait ? 0 : -side * w, -lerp(down(a), down(b), e) * h, w, h);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = far * tall + 34;
    fog.far = far * tall + 100;
    this.camera.updateProjectionMatrix();

    const az = (lerp(a.sun ?? 55, b.sun ?? 55, e) * Math.PI) / 180;
    const cover = lerp(a.cover ?? 7, b.cover ?? 7, e) * (tall > 1.2 ? 1.2 : 1) + Math.sin(e * Math.PI) * 3;
    this.sun.target.position.copy(this.tgt);
    this.sun.position.set(-Math.cos(az) * 46, lerp(a.high ?? 52, b.high ?? 52, e), Math.sin(az) * 34).add(this.tgt);
    const s = this.sun.shadow.camera;
    if (Math.abs(s.right - cover) > 0.02) {
      s.left = s.bottom = -cover;
      s.right = s.top = cover;
      s.updateProjectionMatrix();
    }
  }

  private point() {
    if (!this.opt.onAnchor) return;
    const { id } = this.stops[Math.round(this.at)];
    const a = this.anchors.get(id);
    if (!a) return this.opt.onAnchor('', 0, 0, 0);
    const v = a.getWorldPosition(this.corner).project(this.camera);
    const away = Math.abs(this.at - Math.round(this.at));
    this.opt.onAnchor(id, ((v.x + 1) / 2) * this.size.w, ((1 - v.y) / 2) * this.size.h, clamp(2.8 - away * 8));
  }

  /** Phones: how far the whole model has to move down so that its back wall starts below the opening text. */
  private openingDrop() {
    if (this.centred) return 0;
    const { h } = this.size;
    this.camera.clearViewOffset();
    this.camera.updateMatrixWorld();
    let top = h;
    for (const x of [-21, 21]) top = Math.min(top, ((1 - this.corner.set(x, 2.2, -13).project(this.camera).y) / 2) * h);
    return clamp((this.opening + 22 - top) / h, -0.2, 0.6);
  }

  /** Screen refreshes come too slowly for a while: render fewer pixels. It only ever steps down, so the picture never flickers between sizes. */
  private watch(raw: number) {
    if (raw > 250) return;
    if (++this.seen < 50) return;
    this.slow = raw > 19 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 24 && this.dpr > 0.8) {
      this.dpr = Math.max(0.8, this.dpr * 0.84);
      this.slow = 0;
      this.resize();
    }
  }
}
