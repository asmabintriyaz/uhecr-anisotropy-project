/* The page: fills each section's state, runs the demo, and asks engine.js (in a worker) to search the skies. */
(() => {
  const $ = (id) => document.getElementById(id), RAD = Math.PI / 180, NORTH = Math.sin(44.8 * RAD), EVENTS = 2635, { N } = Scene;
  const css = getComputedStyle(document.documentElement), color = (n) => css.getPropertyValue("--color-" + n).trim();
  const number = (n) => n.toLocaleString("en"), scene = (name) => Scene.sections.findIndex((s) => s.dataset.scene === name);
  const [HERO, SHOWER, SKY, CROWD, EVEN, SCANS, TRY, COUNT, FIXES, REAL, DIPOLE_SKY, END] = ["hero", "shower", "sky", "crowd", "even", "scans", "try", "count", "fixes", "real", "dipole", "end"].map(scene);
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
  const degrees = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;
  function onMap(pos, sky) { for (let i = 0; i < sky.length / 3; i++) { const p = project(sky[3 * i], sky[3 * i + 1], sky[3 * i + 2]); pos[3 * i] = p[0]; pos[3 * i + 1] = p[1] / 2; pos[3 * i + 2] = 0; } return pos; }
  function glow(look, i, heat, bright, size, delay) { look[4 * i] = heat; look[4 * i + 1] = bright; look[4 * i + 2] = size; if (delay !== undefined) look[4 * i + 3] = delay; }

  /* Colour of a spot this many times as crowded as the average: 1.0 is violet, 3.0 is yellow, like the scale on the page */
  const crowded = (over) => 0.24 + 0.66 * Math.max(0, Math.min(1, (over - 1) / 2));

  /* --- the globe of the first and last sections --- */
  function globe(opts) {
    const s = Object.assign(Scene.blank(), { globe: 1, fit: "min", glow: 1, solid: 0, calm: 0 }, opts);
    for (let i = 0; i < N; i++) {              // crowded in the south, like the detector's own view
      let z = 1 - 2 * rand(); if (rand() < 0.45 * (z + 1)) z = -Math.abs(z);
      const a = 2 * Math.PI * rand(), r = Math.sqrt(1 - z * z); s.pos.set([r * Math.cos(a), r * Math.sin(a), z], 3 * i);
      const h = Math.max(0, Math.min(1, 0.5 - 0.5 * z + 0.13 * bell())); glow(s.look, i, 0.34 + 0.6 * h * h, 0.45 + 0.55 * h, (1.2 + 1.5 * h * rand()) * (opts.dot || 1), rand());
    }
    return s;
  }
  Scene.set(HERO, globe({ tip: 2.5, turn: 0.4, dot: 0.62 }));
  Scene.set(END, globe({ tip: -0.5, turn: 2.2 }));

  /* --- one particle hits the air and splits, again and again --- */
  {
    const s = Object.assign(Scene.blank(), { fit: "height", swing: 0.05, solid: 0, calm: 0 }), ground = 1500, air = N - ground; let i = 0;
    const put = (x, y, heat, bright, size) => { if (i < air) { s.pos.set([x, y, 0], 3 * i); glow(s.look, i++, heat, bright, size, Math.max(0, Math.min(1, (1.25 - y) / 2.3)) * 0.9); } };
    const start = [0.2, 0.62]; for (let k = 0; k < 130; k++) { const f = k / 130; put(start[0] + 0.3 * (1 - f), start[1] + 0.95 * (1 - f), 0.99, 0.35 + 0.65 * f, 1.3 + 1.1 * f); }
    let front = [{ x: start[0], y: start[1], a: -0.3, e: 1 }];
    for (let level = 0; level < 8; level++) {
      const next = [];
      for (const b of front) for (let c = 0; c < (level < 2 ? 4 : 2); c++) {
        const a = b.a + bell() * (0.1 + 0.035 * level), len = (0.27 - 0.018 * level) * (0.6 + 0.7 * rand()), steps = Math.max(5, Math.round(26 - 3 * level)), e = b.e * 0.8;
        const x = b.x + len * Math.sin(a), y = b.y - len * Math.cos(a);
        for (let k = 0; k < steps; k++) { const f = k / steps; if (b.y + (y - b.y) * f > -0.9) put(b.x + (x - b.x) * f, b.y + (y - b.y) * f, 0.4 + 0.55 * e, 0.5 + 0.5 * e, 1.3 + 0.9 * e); }
        if (y > -0.88) next.push({ x, y, a: a * 0.93, e });
      }
      front = next.sort(() => rand() - 0.5).slice(0, 190);
    }
    while (i < air) { const y = 0.45 - 1.3 * Math.sqrt(rand()), w = 0.05 + 0.34 * (0.62 - y) / 1.5; put(-0.1 + (y - 0.6) * 0.12 + bell() * w * 0.75, y, 0.36 + 0.2 * rand(), 0.5, 1.2); }
    for (let k = 0; k < ground; k++, i++) { const r = Math.min(1.3, -0.24 * Math.log(1 - rand())), a = 2 * Math.PI * rand(); s.pos.set([-0.22 + r * Math.cos(a), -0.92 + 0.12 * r * Math.sin(a), 0], 3 * i); glow(s.look, i, 0.95 - 0.55 * Math.min(1, r * 1.3), 0.75 - 0.25 * Math.min(1, r), 1.5, 0.95); }
    Scene.set(SHOWER, s);
  }

  /* --- the maps wait for the worker; until then their points are dark --- */
  for (const k of [SKY, CROWD, EVEN, TRY]) Scene.set(k, Scene.blank());
  Scene.states[TRY].calm = 1;
  /* Dots heat up under the pointer only where colour means crowding, and less in the demo, so they never pass for hidden events */
  Scene.states[SKY].climb = 1; Scene.states[TRY].climb = 0.6;
  for (const slider of document.querySelectorAll("input[type=range]")) {
    const fill = () => slider.style.setProperty("--fill", (slider.value - slider.min) / (slider.max - slider.min));
    slider.addEventListener("input", fill); fill();
  }
  function tilt(d) {
    const raw = onMap(Scene.blank().pos, d.raw), even = onMap(Scene.blank().pos, d.even), inRaw = new Set(d.rawCrowd), inEven = new Set(d.evenCrowd);
    const looks = [SKY, CROWD, EVEN].map((k) => { const l = Scene.blank().look; for (let i = 0; i < EVENTS; i++) {
      const wait = rand();
      if (k === SKY) glow(l, i, crowded(d.heat[i]), 1, 2.7, wait);
      else { const lit = (k === CROWD ? inRaw : inEven).has(i); glow(l, i, lit ? 0.77 : 0.3, 1, lit ? 2.6 : 2.2, wait); }
    } return l; });
    Scene.set(SKY, Object.assign(Scene.blank(), { pos: raw.slice(), look: looks[0] }));
    Scene.set(CROWD, Object.assign(Scene.blank(), { pos: raw, look: looks[1], swing: 0 }));
    Scene.set(EVEN, Object.assign(Scene.blank(), { pos: even, look: looks[2], swing: 0.02 }));
    $("crowd-raw").textContent = number(inRaw.size); $("crowd-even").textContent = number(inEven.size);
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
  const plain = [SKY, CROWD, EVEN, REAL, DIPOLE_SKY].map((k) => Scene.stages[k].querySelector("canvas"));
  function cross(m, at) {
    const p = project(...unit(...at)); m.c.beginPath();
    for (const [x, y] of [[1, 0], [0, 1]]) { m.c.moveTo(m.X(p[0]) - 7 * x, m.Y(p[1]) - 7 * y); m.c.lineTo(m.X(p[0]) + 7 * x, m.Y(p[1]) + 7 * y); }
    for (const [ink, width] of [["paper", 6], ["ink", 2.5]]) { m.c.strokeStyle = color(ink); m.c.lineWidth = width; m.c.stroke(); }
  }
  function drawNets() {
    plain.forEach((canvas, j) => {
      const m = pen(canvas); net(m);
      if (j === 3) { ring(m, unit(...REAL_SKY.centre), REAL_SKY.radius, color("cyan"), 2.5); cross(m, REAL_SKY.centaurusA); }
      if (j === 4 && $("strength").value > 0) cross(m, DIPOLE.direction);
    });
    draw();
  }

  /* --- 1,000 hotspots: one point each, lit from the middle outwards --- */
  const DISC = 1000;
  function disc(found) {
    const s = Object.assign(Scene.blank(), { fit: "min", swing: 0.1, calm: 1 });
    for (let i = 0; i < DISC; i++) { const r = Math.sqrt((i + 0.5) / DISC) * 0.97, a = i * 2.399963; s.pos.set([r * Math.cos(a), r * Math.sin(a), 0], 3 * i); }
    s.look = light(found, s.look); return s;
  }
  function light(found, from) { const l = from.slice(); for (let i = 0; i < DISC; i++) i < found ? glow(l, i, 0.97 - 0.5 * i / DISC, 0.95, 5.2, i / DISC) : glow(l, i, 0.27, 1, 3, i / DISC); return l; }
  function count(el, to) {
    const from = +el.dataset.now || 0, t0 = performance.now(), run = {}; el.dataset.now = to; el.run = run;
    if (Scene.still.matches) { el.textContent = to; return; }
    const tick = (t) => { if (el.run !== run) return; const x = Math.min(1, Math.max(0, t - t0) / 600); el.textContent = Math.round(from + (to - from) * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
  const methods = [...document.querySelectorAll("[data-found]")]; let chosen = 0;
  Scene.set(COUNT, disc(+methods[0].dataset.found));
  function choose(k) {
    if (k === chosen) return; chosen = k; const found = +methods[k].dataset.found;
    methods.forEach((b, i) => b.setAttribute("aria-pressed", String(i === k)));
    Scene.change(COUNT, { look: light(found, Scene.states[COUNT].look) }, 900); count($("found"), found);
  }
  /* A long section steps through its buttons as you scroll; a click scrolls to that step */
  function steps(section, buttons, pick) {
    const n = buttons.length, room = () => section.offsetHeight - innerHeight, long = () => getComputedStyle(section.querySelector(".pin")).position === "sticky" && room() > 100;
    buttons.forEach((b, k) => b.addEventListener("click", () => { if (long()) scrollTo({ top: section.offsetTop + room() * (k + 0.5) / n, behavior: Scene.still.matches ? "auto" : "smooth" }); else pick(k); }));
    Scene.each(() => { const b = section.getBoundingClientRect(); if (b.top > 0 || b.bottom < innerHeight || !long()) return; pick(Math.max(0, Math.min(n - 1, Math.floor(-b.top / room() * n)))); });
  }
  steps(Scene.sections[COUNT], methods, choose);

  /* The ablation from notebook 05: hotspots found of 1,000 with each mix of fixes [even sky][new settings][energy cuts] */
  const MIX = { "000": 304, "010": 88, "001": 359, "011": 85, "100": 190, "110": 917, "101": 730, "111": 970 };
  Scene.set(FIXES, disc(304));
  const fixes = ["fix-even", "fix-settings", "fix-cuts"].map($);
  function mix() {
    const found = MIX[fixes.map((f) => (f.checked ? 1 : 0)).join("")], on = fixes.filter((f) => f.checked).length;
    Scene.change(FIXES, { look: light(found, Scene.states[FIXES].look) }, 900); count($("mixed"), found);
    $("mix-note").textContent = on === 0 ? "This is my team’s search." : on === 3 ? "All three together. This is the corrected search." : found < 304 ? "Worse than where we started." : "Better than where we started.";
  }
  fixes.forEach((f) => { f.checked = false; f.addEventListener("change", mix); });

  /* --- three searches, worked out on a small made-up sky --- */
  {
    const deck = $("deck"), rails = [...deck.querySelectorAll(".rail")], sheet = $("toy"), raw = Toy.sky(50), flat = Toy.even(raw), best = Toy.scan(raw);
    const views = [
      { points: raw, ...Toy.dbscan(raw, Toy.BAR[0]), bar: Toy.BAR[0] },
      { points: flat, ...Toy.dbscan(flat, Toy.BAR[1]), bar: Toy.BAR[1] },
      { points: raw, crowd: Toy.inside(raw, best.x, best.y, best.radius) }];
    for (const v of views) v.caught = v.crowd.filter((i) => i >= Toy.T - Toy.HIDDEN).length;
    const rows = Array.from({ length: 9 }, (_, i) => -0.8 + 0.2 * i), rowsAt = (k) => (k === 1 ? Toy.even(rows.map((y) => [0, y])).map((p) => p[1]) : rows);
    let open = 0, since = 0, from = rowsAt(0), hand = null, drawn = "";
    function points(k) {
      const s = Object.assign(Scene.blank(), { fit: "min", swing: 0.02, calm: 1 }), v = views[k], lit = new Set(v.crowd);
      for (let i = 0; i < EVENTS; i++) { const j = i % Toy.T, p = v.points[j]; s.pos.set([p[0], p[1], 0], 3 * i); glow(s.look, i, lit.has(j) ? 0.77 : 0.36, i < Toy.T ? 1 : 0, 4.2, rand()); }
      return s;
    }
    Scene.set(SCANS, points(0));
    const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (6 * x - 15) + 10); };
    const lines = (now) => { const e = smooth((now - since) / 900), to = rowsAt(open); return from.map((y, i) => y + (to[i] - y) * e); };
    function turn(k) {
      if (k === open) return;
      from = lines(performance.now()); open = k; since = Scene.still.matches ? -9999 : performance.now(); hand = null;
      deck.dataset.open = k; rails.forEach((b, i) => b.setAttribute("aria-expanded", String(i === k)));
      const s = points(k); Scene.change(SCANS, { pos: s.pos, look: s.look }, 1000);
    }
    function sketch(now) {
      const w = sheet.clientWidth, d = Math.min(2, devicePixelRatio || 1), key = [w, open, hand, now - since < 2200 ? now : 0].join(); if (!w || key === drawn) return; drawn = key;
      if (sheet.width !== Math.round(w * d)) sheet.width = sheet.height = Math.round(w * d);
      const c = sheet.getContext("2d"), h = w / 2, X = (x) => h + x * h, Y = (y) => h - y * h, v = views[open], grow = smooth((now - since - 500) / 1100), circle = (x, y, r) => { c.beginPath(); c.arc(X(x), Y(y), Math.max(0, r * h), 0, 7); c.stroke(); };
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, w); c.save(); c.beginPath(); c.rect(0, 0, w, w); c.clip(); c.lineWidth = 1;
      c.strokeStyle = color("line"); c.beginPath(); for (const y of lines(now)) { c.moveTo(0, Y(y)); c.lineTo(w, Y(y)); } c.stroke();
      c.strokeStyle = color("ink"); c.globalAlpha = 0.42 * grow;
      if (v.core) v.points.forEach((p, i) => { if (v.core[i]) circle(p[0], p[1], Toy.REACH * grow); });
      else {
        c.globalAlpha = 0.5 * grow; c.beginPath(); for (const [x, y] of Toy.stops) { c.moveTo(X(x) - 3, Y(y)); c.lineTo(X(x) + 3, Y(y)); c.moveTo(X(x), Y(y) - 3); c.lineTo(X(x), Y(y) + 3); } c.stroke();
        for (const r of Toy.SIZES) circle(best.x, best.y, r * grow);
        c.globalAlpha = hand ? 0.5 : grow; c.strokeStyle = color("cyan"); c.lineWidth = 2.5; circle(best.x, best.y, best.radius * grow);
      }
      c.globalAlpha = 1;
      if (hand) { c.strokeStyle = color("cyan"); c.lineWidth = 2.5; circle(hand[0], hand[1], Toy.REACH); }
      c.restore();
      const n = hand && Toy.inside(v.points, hand[0], hand[1], Toy.REACH).length;
      if (open < 2) $("read").textContent = hand ? `${n} in this circle. It needs ${v.bar}, so it ${n >= v.bar ? "counts as crowded" : "does not count"}.` : `The biggest crowd has ${v.crowd.length} points, with ${v.caught === Toy.HIDDEN ? "all" : v.caught || "none"} of the hidden group in it. Point at the sky to try a circle.`;
      else { const q = hand ? { n, b: Toy.expected(...hand, Toy.REACH) } : best; $("read").textContent = `n = ${q.n}, b = ${q.b.toFixed(1)}, S = ${Toy.score(q.n, q.b).toFixed(1)}. ${hand ? "" : "This is the best hoop. Point at the sky to try others."}`; }
    }
    const aim = (e) => { const b = sheet.getBoundingClientRect(); hand = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; };
    sheet.addEventListener("pointermove", aim); sheet.addEventListener("pointerdown", aim); sheet.addEventListener("pointerleave", () => { hand = null; });
    steps(Scene.sections[SCANS], rails, turn);
    Scene.each((p) => { if (Math.abs(p - SCANS) < 1) sketch(performance.now()); });
  }

  /* --- the real sky: the scan's score at each of its 3,409 stops --- */
  {
    const s = Scene.blank(), raw = atob(REAL_SKY.values); let k = 0;
    for (let i = 0; i < 4000; i++) {
      const z = 1 - (2 * i + 1) / 4000; if (z >= NORTH) continue;
      const a = 2 * Math.PI * (((1 + Math.sqrt(5)) / 2 * i) % 1), r = Math.sqrt(1 - z * z), p = project(r * Math.cos(a), r * Math.sin(a), z), v = raw.charCodeAt(k) / 255;
      s.pos.set([p[0], p[1] / 2, 0], 3 * k); glow(s.look, k, 0.2 + 0.74 * v ** 1.8, 1, 3.1, rand()); k++;
    }
    Scene.set(REAL, s);
  }

  /* --- the dipole: one map and one set of results for each strength in notebook 08 --- */
  {
    const slider = $("strength"), cells = [...$("power").rows].map((row) => [...row.cells].slice(1)), searches = ["Circle scan", "Corrected DBSCAN", "Corrected kNN"];
    const notes = ["There is no dipole here, so every find is a false alarm. About 5 in 100 is expected.", "Mostly too faint, even for the Rayleigh test, which is made for dipoles. It notices 41.5%.", "Searching much wider areas makes the biggest difference here.",
      "This is the strength Auger published in 2017. On the real sky, every search noticed it except the circle scan with hotspot sizes.", "Every search noticed at least 99% of dipoles this strong.", "No search missed one this strong."];
    const wait = Array.from({ length: N }, rand), looks = DIPOLE.maps.map((text) => { const l = Scene.blank().look, raw = atob(text); for (let k = 0; k < raw.length; k++) glow(l, k, 0.12 + 0.88 * raw.charCodeAt(k) / 255, 1, 3.6, wait[k]); return l; });
    let shown = +slider.value;
    Scene.set(DIPOLE_SKY, Object.assign(Scene.blank(), { pos: Scene.states[REAL].pos.slice(), look: looks[shown].slice(), calm: 1, swing: 0.02 }));
    const tell = () => {
      const k = +slider.value, label = k ? DIPOLE.strengths[k] + "%" : "none, an even sky";
      $("strength-out").textContent = label; slider.setAttribute("aria-valuetext", label); $("strength-note").textContent = notes[k]; $("power-of").textContent = number(DIPOLE.skies[k]);
      cells.forEach((pair, i) => ["as built", "widened"].forEach((version, j) => { pair[j].textContent = DIPOLE.found[`${searches[i]}, ${version}`][k].toFixed(1) + "%"; }));
      if (k !== shown) { shown = k; Scene.change(DIPOLE_SKY, { look: looks[k] }, 450); drawNets(); }
    };
    slider.addEventListener("input", tell); tell();
  }

  /* --- the demo --- */
  const canvas = $("sky"), buttons = [...document.querySelectorAll(".verdict")];
  const state = { sky: null, heat: null, planted: new Set(), centre: null, result: null, picked: null, cursor: null, count: 90, spread: 15 };
  let tally = null, owner = null, job = 0, seed = (Math.random() * 2 ** 31) | 0, batch = null, worker;

  function paint(ms, move) {                   // colours of the demo's points
    if (!state.sky) return;
    const l = Scene.blank().look, r = state.picked && state.result && state.result[state.picked], members = r && r.members ? new Set(r.members) : null, shown = $("show").checked;
    for (let i = 0; i < EVENTS; i++) {
      if (shown && state.planted.has(i)) glow(l, i, 0.88, 1, 2.9, rand());
      else if (members && members.has(i)) glow(l, i, 2, 0.8, 2.1, rand());
      else glow(l, i, 0.24 + 0.17 * Math.min(1, state.heat[i] / 3), 1, 2, rand());
    }
    Scene.change(TRY, { look: l, pos: move ? onMap(Scene.blank().pos, state.sky) : undefined }, ms);
  }
  function draw() {
    const m = pen(canvas), r = state.picked && state.result && state.result[state.picked]; net(m);
    if (r && r.radius) ring(m, r.centre, r.radius, color("cyan"), 2.5);
    if (state.cursor) ring(m, state.cursor, Math.max(3, state.spread), color("ink"), 1.5);
  }
  function odds(p) { const per = Math.round(p * 1001) - 1; return per <= 1 ? "Luck does this in fewer than 1 in 500 empty skies" : `Luck does this in ${per} of 1,000 empty skies`; }
  function show() {
    for (const b of buttons) {
      const r = state.result && state.result[b.dataset.method], what = b.querySelector(".what"), more = b.querySelector(".more");
      b.disabled = !r; b.setAttribute("aria-pressed", String(state.picked === b.dataset.method));
      if (!r) { what.textContent = "Searching"; delete what.dataset.good; more.textContent = ""; continue; }
      const hidden = state.planted.size > 0;
      what.textContent = hidden ? (r.found ? "Found it" : "Missed it") : (r.found ? "False alarm" : "Quiet, as it should be");
      what.dataset.good = r.found === hidden ? "yes" : "no";
      let text = odds(r.p) + ".";
      if (hidden && r.found && r.centre) { const d = Math.round(degrees(r.centre, state.centre)); text += d > 30 ? ` But it points ${d}° away.` : ` It points ${d}° away.`; }
      more.textContent = text;
    }
  }
  function score(t, result, hidden) { t.n++; for (const k of ["team", "corrected", "scan"]) t[k] += result[k].found ? 1 : 0; t.hidden = hidden; }
  function report(running) {
    const t = tally, names = `My team’s DBSCAN ${t.hidden ? "found" : "raised a false alarm on"} ${t.team}, corrected DBSCAN ${t.corrected} and the circle scan ${t.scan}`;
    $("status").textContent = running ? `Sky ${t.n} of ${running}. ${names}.` : `${t.n} ${t.n === 1 ? "sky" : "skies"} so far with these settings. ${names}.`;
  }
  const fresh = () => { tally = { n: 0, team: 0, corrected: 0, scan: 0, hidden: true }; };
  fresh();
  function ask(centre) { worker.postMessage({ id: job, seed: seed++, centre, count: state.count, spread: state.spread }); }
  function stop() { if (batch) { batch = null; $("many").textContent = "Try 20 skies"; } }
  function hide(centre) {
    stop(); job++; owner = tally; state.result = null; state.picked = null; state.cursor = null; $("hint").hidden = true; show(); draw(); ask(centre);
  }
  function many() {
    if (batch) { stop(); return; }             // the sky being searched still finishes and counts
    fresh(); owner = tally; job++; batch = { left: 20 }; $("many").textContent = "Stop"; $("hint").hidden = true; ask(null);
  }
  function receive({ data }) {
    if (data.stage === "tilt") { tilt(data); worker.postMessage({ id: job, seed: seed++, centre: null, count: 0, spread: 15, only: "sky" }); return; }
    if (data.id !== job) return;
    if (data.stage === "sky") {
      state.sky = data.sky; state.heat = data.heat; state.planted = new Set(data.planted); state.centre = data.centre;
      if (batch) { state.result = null; state.picked = null; draw(); }
      paint(batch ? 260 : 750, true); return;
    }
    state.result = data.result; score(owner, data.result, state.planted.size > 0); show(); draw();
    if (owner !== tally) return;               // the sliders moved during this search
    if (batch && --batch.left > 0) { report(20); ask(null); } else { stop(); report(); }
  }
  function fail() { $("status").textContent = "The demo could not start in this browser. The rest of the page still works."; $("hint").hidden = true; for (const id of ["random", "many"]) $(id).disabled = true; }

  function place(p) {
    if (!p || !worker) return;
    if (p[2] >= NORTH) { $("status").textContent = "Auger is in Argentina and can’t see that far north. Try lower down."; return; }
    hide(p);
  }
  canvas.addEventListener("click", (e) => { const b = canvas.getBoundingClientRect(); place(unproject((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2)); });
  canvas.addEventListener("keydown", (e) => {
    const move = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key];
    if (!move && e.key !== "Enter") return;
    e.preventDefault();
    if (e.key === "Enter") return place(state.cursor || unproject(0, -0.3));
    const [u, v] = state.cursor ? project(...state.cursor) : [0, -0.3], to = unproject(u + move[0], v + move[1]);
    if (to) { state.cursor = to; draw(); }
  });
  $("random").addEventListener("click", () => hide(null));
  $("many").addEventListener("click", many);
  $("show").addEventListener("change", () => paint(250));
  for (const b of buttons) b.addEventListener("click", () => { state.picked = state.picked === b.dataset.method ? null : b.dataset.method; show(); draw(); paint(300); });
  function slide() {
    state.count = +$("count").value; state.spread = +$("spread").value;
    $("count-out").textContent = state.count || "none, an empty sky"; $("spread-out").textContent = state.spread + "°";
    $("random").textContent = state.count ? "Hide one for me" : "Search an empty sky";
    stop(); if (tally.n) $("status").textContent = "New settings, so the count starts again.";
    fresh();
  }
  $("count").addEventListener("input", slide); $("spread").addEventListener("input", slide); slide();

  /* Map lines fade in once the points have landed */
  const nets = [SKY, CROWD, EVEN, SCANS, REAL, DIPOLE_SKY, TRY].map((k) => [k, Scene.stages[k].querySelector("canvas")]);
  Scene.each((p) => { for (const [k, el] of nets) { const o = Math.max(0, 1 - 2.2 * Math.abs(p - k)).toFixed(2); if (el.dataset.o !== o) { el.dataset.o = o; el.style.opacity = o; } } });

  if (document.documentElement.classList.contains("no-space")) $("status").textContent = "This browser can’t draw the points (WebGL is off), but the searches and the text still work.";
  try { worker = new Worker("engine.js"); worker.onmessage = receive; worker.onerror = fail; worker.postMessage({ tilt: true }); } catch (e) { fail(); }
  new ResizeObserver(drawNets).observe(document.body);
  Scene.start();
})();
