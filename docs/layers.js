/* The layer pages: one picture made of points at the top, then the points drift away and leave room to read. */
(() => {
  const { color, rand, glow, globe, pen, net, ring, cross, unit, atStops, realSky } = Sky, { N } = Scene, page = document.body.dataset.page;
  const canvas = Scene.stages[0].querySelector("canvas");

  function dipoleSky() {                       // the same simulated sky as on the home page, with a 6.5% dipole
    const raw = atob(DIPOLE.maps[DIPOLE.strengths.indexOf(6.5)]);
    return atStops((look, k) => glow(look, k, 0.12 + 0.88 * raw.charCodeAt(k) / 255, 1, 3.6, rand()));
  }
  function network() {                         // columns of nodes, joined by lines of points
    const s = Object.assign(Scene.blank(), { fit: "min", swing: 0.1, solid: 0, calm: 0 }), columns = [6, 9, 9, 5, 2], nodes = [], lines = [];
    columns.forEach((n, c) => { for (let i = 0; i < n; i++) nodes.push({ c, x: -0.92 + 0.46 * c, y: (i - (n - 1) / 2) * 0.21 }); });
    for (const a of nodes) for (const b of nodes) if (b.c === a.c + 1) lines.push([a, b]);
    const each = 26, joined = N - nodes.length * each;
    for (let i = 0; i < N; i++) {
      if (i < joined) { const [a, b] = lines[i % lines.length], f = rand(); s.pos.set([a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 0], 3 * i); glow(s.look, i, 0.3 + 0.12 * a.c + 0.12 * f, 0.5, 1.1, rand()); }
      else { const n = nodes[(i - joined) % nodes.length], r = 0.028 * Math.sqrt(rand()), t = 2 * Math.PI * rand(); s.pos.set([n.x + r * Math.cos(t), n.y + r * Math.sin(t), 0], 3 * i); glow(s.look, i, 0.55 + 0.1 * n.c, 0.9, 1.6, rand()); }
    }
    return s;
  }
  const pictures = {
    1: realSky, 2: dipoleSky, 3: () => globe({ tip: 0.55, turn: 1.2, north: true }), 4: network,
    5: () => globe({ tip: 0.1, turn: 0.4, even: true }), about: () => globe({ tip: -0.5, turn: 2.2 }),
  };
  Scene.set(0, pictures[page]());
  Scene.set(1, Object.assign(Scene.blank(), { calm: 0.6 }));

  function lines() {
    const m = pen(canvas); net(m);
    if (page === "1") { ring(m, unit(...REAL_SKY.centre), REAL_SKY.radius, color("cyan"), 2.5); cross(m, REAL_SKY.centaurusA); }
    if (page === "2") cross(m, DIPOLE.direction);
  }
  if (canvas) {
    new ResizeObserver(lines).observe(canvas);
    Scene.each((p) => { const o = Math.max(0, 1 - 2.2 * p).toFixed(2); if (canvas.dataset.o !== o) { canvas.dataset.o = o; canvas.style.opacity = o; } });
  }
  Scene.start();
})();
