/* Drawing shared by every page: the map projection, thin map lines, and the skies made of points. */
const Sky = (() => {
  const RAD = Math.PI / 180, NORTH = Math.sin(44.8 * RAD), { N } = Scene;
  const css = getComputedStyle(document.documentElement), color = (n) => css.getPropertyValue("--color-" + n).trim();
  let s0 = 20261126; const rand = () => { s0 = (s0 + 0x6d2b79f5) | 0; let t = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bell = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

  /* --- Mollweide map: right ascension 180 in the middle, growing to the left --- */
  function project(x, y, z) {
    let ra = Math.atan2(y, x); if (ra < 0) ra += 2 * Math.PI;
    let t = Math.asin(Math.max(-1, Math.min(1, z)));
    if (Math.abs(z) > 0.9999) t = Math.sign(z) * Math.PI / 2;
    else for (let k = 0; k < 6; k++) t -= (2 * t + Math.sin(2 * t) - Math.PI * z) / (2 + 2 * Math.cos(2 * t));
    return [(Math.PI - ra) / Math.PI * Math.cos(t), Math.sin(t)];
  }
  function unproject(u, v) {
    if (u * u + v * v >= 1) return null;
    const t = Math.asin(v), z = (2 * t + Math.sin(2 * t)) / Math.PI, ra = Math.PI - Math.PI * u / Math.cos(t), r = Math.sqrt(1 - z * z);
    return [r * Math.cos(ra), r * Math.sin(ra), z];
  }
  const unit = (ra, dec) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
  function glow(look, i, heat, bright, size, delay) { look[4 * i] = heat; look[4 * i + 1] = bright; look[4 * i + 2] = size; if (delay !== undefined) look[4 * i + 3] = delay; }

  /* --- the globe of the first and last sections --- */
  function globe(opts) {
    const s = Object.assign(Scene.blank(), { globe: 1, fit: "min", glow: 1, solid: 0, calm: 0 }, opts);
    for (let i = 0; i < N; i++) {              // crowded in the south, like the detector's own view
      let z = 1 - 2 * rand(); if (!opts.even && rand() < 0.45 * (z + 1)) z = -Math.abs(z);
      const a = 2 * Math.PI * rand(), r = Math.sqrt(1 - z * z); s.pos.set([r * Math.cos(a), r * Math.sin(a), opts.north ? -z : z], 3 * i);
      const h = Math.max(0, Math.min(1, 0.5 - (opts.even ? 0 : 0.5) * z + (opts.even ? 0.24 : 0.13) * bell())); glow(s.look, i, 0.34 + 0.6 * h * h, 0.45 + 0.55 * h, (1.2 + 1.5 * h * rand()) * (opts.dot || 1), rand());
    }
    return s;
  }

  /* --- thin map lines and rings, drawn over each map --- */
  function pen(canvas) {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1), c = canvas.getContext("2d");
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    return { c, X: (u) => w / 2 + u * (w / 2 - 1), Y: (v) => h / 2 - v * (w / 4 - 1), w, h };
  }
  function net(m) {
    const { c, X, Y } = m; c.strokeStyle = color("line"); c.lineWidth = 1; c.beginPath();
    for (const d of [-60, -30, 0, 30, 60]) { const v = project(-Math.cos(d * RAD), 0, Math.sin(d * RAD))[1], half = Math.sqrt(1 - v * v); c.moveTo(X(-half), Y(v)); c.lineTo(X(half), Y(v)); }
    for (let l = -5; l <= 5; l++) { c.moveTo(X(0), Y(-1)); for (let a = -90; a <= 90; a += 4) c.lineTo(X(l / 6 * Math.cos(a * RAD)), Y(Math.sin(a * RAD))); }
    c.stroke(); c.strokeStyle = color("edge"); c.beginPath(); c.ellipse(X(0), Y(0), X(1) - X(0), Y(0) - Y(1), 0, 0, 7); c.stroke();
  }
  function ring(m, centre, radius, stroke, width) {
    const [a, b, z] = centre, side = Math.abs(z) < 0.9 ? [0, 0, 1] : [1, 0, 0], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    let u = cross(centre, side); const len = Math.hypot(...u); u = u.map((k) => k / len); const v = cross(centre, u);
    m.c.strokeStyle = stroke; m.c.lineWidth = width; m.c.beginPath(); let last = null;
    for (let i = 0; i <= 180; i++) {
      const t = i / 90 * Math.PI, p = project(...[0, 1, 2].map((j) => Math.cos(radius * RAD) * [a, b, z][j] + Math.sin(radius * RAD) * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
      if (last && Math.abs(p[0] - last[0]) < 0.5) m.c.lineTo(m.X(p[0]), m.Y(p[1])); else m.c.moveTo(m.X(p[0]), m.Y(p[1]));
      last = p;
    }
    m.c.stroke();
  }
  function cross(m, at) {
    const p = project(...unit(...at)); m.c.beginPath();
    for (const [x, y] of [[1, 0], [0, 1]]) { m.c.moveTo(m.X(p[0]) - 7 * x, m.Y(p[1]) - 7 * y); m.c.lineTo(m.X(p[0]) + 7 * x, m.Y(p[1]) + 7 * y); }
    for (const [ink, width] of [["paper", 6], ["ink", 2.5]]) { m.c.strokeStyle = color(ink); m.c.lineWidth = width; m.c.stroke(); }
  }

  /* --- a map with one point at each of the scan's 3,409 stops --- */
  function atStops(paint) {
    const s = Scene.blank(); let k = 0;
    for (let i = 0; i < 4000; i++) {
      const z = 1 - (2 * i + 1) / 4000; if (z >= NORTH) continue;
      const a = 2 * Math.PI * (((1 + Math.sqrt(5)) / 2 * i) % 1), r = Math.sqrt(1 - z * z), p = project(r * Math.cos(a), r * Math.sin(a), z);
      s.pos.set([p[0], p[1] / 2, 0], 3 * k); paint(s.look, k); k++;
    }
    return s;
  }
  function realSky() { const raw = atob(REAL_SKY.values); return atStops((look, k) => glow(look, k, 0.2 + 0.74 * (raw.charCodeAt(k) / 255) ** 1.8, 1, 3.1, rand())); }

  return { color, rand, bell, project, unproject, unit, glow, globe, pen, net, ring, cross, atStops, realSky };
})();
