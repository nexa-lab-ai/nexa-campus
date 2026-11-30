// Checks the campus engine: every spot is reachable and no walk passes through furniture.
// Run: npm run test:routes   (loads src/campus/engine.ts through Vite, no extra deps)
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const E = await server.ssrLoadModule('/src/campus/engine.ts');
  const keys = Object.keys(E.SPOTS);
  let blocked = [],
    fails = [],
    viol = 0,
    n = 0;
  for (const k of keys) {
    const c = E.cellOf(E.SPOTS[k].app);
    if (E.BLOCK[c[1] * E.GW + c[0]]) blocked.push(k);
  }
  const near = (p, s) =>
    Math.hypot(p[0] - s.app[0], p[1] - s.app[1]) < 0.3 || Math.hypot(p[0] - s.pt[0], p[1] - s.pt[1]) < 1.2;
  const sample = keys.filter((_, i) => i % 3 === 0);
  for (const a of sample)
    for (const b of keys) {
      if (a === b) continue;
      n++;
      const r = E.routeFrom(null, a, b);
      if (!r) {
        fails.push(a + ' -> ' + b);
        continue;
      }
      const A = E.SPOTS[a],
        B = E.SPOTS[b];
      for (let i = 1; i < r.length; i++) {
        const p = r[i - 1],
          q = r[i];
        if (near(p, A) || near(q, B) || near(p, B)) continue;
        const m = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.03);
        let hit = false;
        for (let j = 0; j <= m; j++) {
          const t = j / m;
          if (!E.clearPt([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], 0.06)) {
            hit = true;
            break;
          }
        }
        if (hit) {
          viol++;
          break;
        }
      }
    }
  // simulate ten minutes
  const eng = new E.CampusEngine(0);
  for (let t = 0; t < 700; t++) eng.tick(t * 900);
  console.log(
    `spots ${keys.length} · routes ${n} · unreachable ${fails.length} · through-furniture ${viol} · blocked entries ${blocked.length} · meetings now ${eng.meetings.length}`
  );
  if (fails.length || viol || blocked.length) {
    console.log(fails.slice(0, 5), blocked.slice(0, 5));
    process.exitCode = 1;
  }
} finally {
  await server.close();
}
