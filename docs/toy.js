/* A small made-up sky for the three drawings: a square where the bottom is seen better, like Auger's south, plus one hidden group. */
var Toy = (() => {
  const T = 130, HIDDEN = 18, REACH = 0.2, BAR = [6, 9], SIZES = [0.12, 0.2, 0.28, 0.36, 0.44];
  const share = (y) => (y + 1) / 2 - 0.2 * (y * y - 1), dense = (y) => (1 - 0.8 * y) / 4;      // share of points expected below y, and their density
  function sky(seed) {
    let s = seed; const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const bell = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()), points = [];
    while (points.length < T - HIDDEN) { const x = 2 * r() - 1, y = 2 * r() - 1; if (r() * 1.8 < 1 - 0.8 * y) points.push([x, y]); }
    while (points.length < T) points.push([0.38 + 0.12 * bell(), 0.16 + 0.12 * bell()]);
    return points;
  }
  const even = (points) => points.map(([x, y]) => [x, 2 * share(y) - 1]);
  const inside = (points, x, y, radius) => points.flatMap((p, i) => (Math.hypot(p[0] - x, p[1] - y) <= radius ? [i] : []));
  function dbscan(points, bar) {               // core points, and the members of the biggest crowd
    const near = points.map((p) => inside(points, p[0], p[1], REACH)), core = near.map((n) => n.length >= bar), seen = new Set(); let best = [];
    core.forEach((c, i) => {
      if (!c || seen.has(i)) return;
      const crowd = new Set([i]), queue = [i]; seen.add(i);
      while (queue.length) for (const j of near[queue.pop()]) { crowd.add(j); if (core[j] && !seen.has(j)) { seen.add(j); queue.push(j); } }
      if (crowd.size > best.length) best = [...crowd];
    });
    return { core, crowd: best };
  }
  function expected(x, y, radius) {            // points the coverage alone would put in a circle
    let sum = 0; const n = 24, d = 2 * radius / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = -radius + (i + 0.5) * d, b = -radius + (j + 0.5) * d; if (a * a + b * b <= radius * radius && Math.abs(x + a) <= 1 && Math.abs(y + b) <= 1) sum += dense(y + b) * d * d; }
    return T * sum;
  }
  const score = (n, b) => (n <= b ? 0 : Math.sqrt(2 * (n * Math.log(n / b) + (T - n) * Math.log((T - n) / (T - b)))));      // Li-Ma, as in the paper
  const stops = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) stops.push([i / 6.5, j / 6.5]);
  function scan(points) {
    let best = { s: -1 };
    for (const [x, y] of stops) for (const radius of SIZES) { const n = inside(points, x, y, radius).length, b = expected(x, y, radius), s = score(n, b); if (s > best.s) best = { x, y, radius, n, b, s }; }
    return best;
  }
  return { T, HIDDEN, REACH, BAR, SIZES, sky, even, inside, dbscan, expected, score, stops, scan };
})();
if (typeof module !== "undefined") module.exports = Toy;
