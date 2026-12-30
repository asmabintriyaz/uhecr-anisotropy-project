/* The searches from src/methods.py, rewritten for the browser. Runs in a Web Worker (and in Node for tests).
   Event i is the i-th most energetic one, so "at least t EeV" means i < counts[t]. */
if (typeof importScripts === "function") importScripts("data.js");

var Engine = (function (D) {
  const RAD = Math.PI / 180, N = D.n, NORTH = Math.sin(44.8 * RAD);

  function unpack(text, Type) {
    const raw = typeof atob === "function" ? atob(text) : Buffer.from(text, "base64").toString("binary");
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return new Type(bytes.buffer);
  }
  const total = unpack(D.runningTotal, Float32Array), share = unpack(D.share, Uint16Array);
  const [first, last, size] = D.sinGrid, step = (last - first) / (size - 1);

  /* --- random numbers: seeded, so a sky can be repeated --- */
  function random(seed) {                      // sfc32, with 53-bit output
    let a = seed | 0, b = 0x9e3779b9 | 0, c = (seed / 4294967296) | 0, d = 1;
    const next = () => {
      const t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
      c = (((c << 21) | (c >>> 11)) + t) | 0;
      return t >>> 0;
    };
    for (let i = 0; i < 20; i++) next();
    return () => ((next() >>> 5) * 67108864 + (next() >>> 6)) / 9007199254740992;
  }
  const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());

  /* --- skies: flat arrays x, y, z, x, y, z ... --- */
  function sinDecAt(u) {                       // coverage: from a random number to sin(declination)
    let lo = 0, hi = size - 1;
    if (u <= total[0]) return first;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (total[mid] < u) lo = mid; else hi = mid; }
    return first + step * (lo + (u - total[lo]) / (total[hi] - total[lo] || 1));
  }
  function put(sky, i, z, ra) {
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    sky[3 * i] = r * Math.cos(ra); sky[3 * i + 1] = r * Math.sin(ra); sky[3 * i + 2] = z;
  }
  function emptySky(r) {
    const sky = new Float64Array(3 * N);
    for (let i = 0; i < N; i++) put(sky, i, sinDecAt(r()), 2 * Math.PI * r());
    return sky;
  }
  function randomCentre(r) { const c = [0, 0, 0]; put(c, 0, sinDecAt(r()), 2 * Math.PI * r()); return c; }

  /* Swap some events of at least 38 EeV for a hotspot. Returns which events were planted. */
  function plant(sky, centre, count, spread, r) {
    const pool = Array.from({ length: D.counts[38] }, (_, i) => i), planted = [], s = spread * RAD;
    for (let tries = 0; planted.length < count && tries < 5 * count; tries++) {
      const v = [centre[0] + s * normal(r), centre[1] + s * normal(r), centre[2] + s * normal(r)];
      const len = Math.hypot(v[0], v[1], v[2]);
      if (v[2] / len >= NORTH) continue;
      const k = planted.length, j = k + Math.floor(r() * (pool.length - k));
      [pool[k], pool[j]] = [pool[j], pool[k]];
      for (let a = 0; a < 3; a++) sky[3 * pool[k] + a] = v[a] / len;
      planted.push(pool[k]);
    }
    return planted;
  }

  function flatten(sky, n) {                   // even out the coverage
    const flat = new Float64Array(3 * n);
    for (let i = 0; i < n; i++) {
      const at = Math.min(size - 1, Math.max(0, (sky[3 * i + 2] - first) / step)), lo = Math.min(size - 2, Math.floor(at));
      const F = total[lo] + (at - lo) * (total[lo + 1] - total[lo]);
      put(flat, i, Math.max(-1, Math.min(1, 2 * F - 1)), Math.atan2(sky[3 * i + 1], sky[3 * i]));
    }
    return flat;
  }

  /* --- DBSCAN --- */
  function closeness(points, n, radii) {       // for each pair: how many of the radii do NOT reach (0 = all do)
    const edges = radii.map((e) => Math.cos(e * RAD)), rows = new Uint8Array(n * n), k = edges.length;
    for (let i = 0; i < n; i++) {
      const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2];
      for (let j = i; j < n; j++) {
        const dot = x * points[3 * j] + y * points[3 * j + 1] + z * points[3 * j + 2];
        let level = 0;
        while (level < k && dot < edges[level] - 1e-12) level++;
        rows[i * n + j] = rows[j * n + i] = level;
      }
    }
    return rows;
  }
  function dbscan(rows, n, level, minPts) {    // members of the largest cluster
    const core = new Uint8Array(n), label = new Int32Array(n).fill(-1), sizes = [], stack = [];
    for (let i = 0; i < n; i++) {
      let c = 0;
      for (let p = i * n, end = p + n; p < end; p++) if (rows[p] <= level) c++;
      core[i] = c >= minPts ? 1 : 0;
    }
    for (let s = 0; s < n; s++) {
      if (!core[s] || label[s] !== -1) continue;
      const id = sizes.length; sizes.push(1); label[s] = id; stack.push(s);
      while (stack.length) {
        const i = stack.pop(), p = i * n;
        for (let j = 0; j < n; j++) if (label[j] === -1 && rows[p + j] <= level) {
          label[j] = id; sizes[id]++;
          if (core[j]) stack.push(j);
        }
      }
    }
    let best = -1;
    sizes.forEach((v, i) => { if (best < 0 || v > sizes[best]) best = i; });
    return { size: best < 0 ? 0 : sizes[best], members: () => { const m = []; for (let i = 0; i < n; i++) if (best >= 0 && label[i] === best) m.push(i); return m; } };
  }
  function team(sky) {
    const radii = [...new Set(D.teamSettings.map((s) => s[0]))], rows = closeness(sky, N, radii);
    return D.teamSettings.map(([eps, c]) => dbscan(rows, N, radii.indexOf(eps), c));
  }
  function corrected(sky) {
    return D.cuts.flatMap((cut) => {
      const n = D.counts[cut], settings = D.correctedSettings.filter((s) => s[0] === cut), radii = settings.map((s) => s[1]);
      const rows = closeness(flatten(sky, n), n, radii);
      return settings.map(([, , c], k) => dbscan(rows, n, k, c));
    });
  }

  /* --- circle scan (Li-Ma significance) --- */
  const grid = [];
  for (let i = 0; i < 4000; i++) {
    const z = 1 - (2 * i + 1) / 4000;
    if (z >= NORTH) continue;
    const p = [0, 0, 0], turns = ((1 + Math.sqrt(5)) / 2 * i) % 1;
    put(p, 0, z, 2 * Math.PI * turns); grid.push(p);
  }
  function scan(sky) {
    const nr = D.radii.length, nt = D.thresholds.length, edges = D.radii.map((e) => Math.cos(e * RAD));
    const above = D.thresholds.map((t) => D.counts[t]), group = new Uint8Array(N), seen = new Int32Array(nr * nt);
    for (let i = 0; i < N; i++) { let t = 0; while (t + 1 < nt && i < above[t + 1]) t++; group[i] = t; }
    let best = { score: 0 };
    grid.forEach(([x, y, z], g) => {
      seen.fill(0);
      for (let i = 0; i < N; i++) {
        const dot = x * sky[3 * i] + y * sky[3 * i + 1] + z * sky[3 * i + 2];
        if (dot < edges[nr - 1]) continue;
        let r = 0; while (dot < edges[r]) r++;
        seen[r * nt + group[i]]++;
      }
      for (let r = 0; r < nr; r++) for (let t = nt - 1; t >= 0; t--) {
        if (t + 1 < nt) seen[r * nt + t] += seen[r * nt + t + 1];
      }
      for (let r = 0; r < nr; r++) {
        const part = share[g * nr + r] / 65535 * D.shareMax;
        for (let t = 0; t < nt; t++) {
          if (r) seen[r * nt + t] += seen[(r - 1) * nt + t];
          const n = seen[r * nt + t], b = above[t] * part, M = above[t];
          if (n <= b) continue;
          const inside = n * Math.log(n / b), outside = M > n ? (M - n) * Math.log((M - n) / (M - b)) : 0;
          const score = Math.sqrt(Math.max(0, 2 * (inside + outside)));
          if (score > best.score) best = { score, centre: [x, y, z], radius: D.radii[r], threshold: D.thresholds[t], seen: n, expected: b };
        }
      }
    });
    return best;
  }

  /* --- one p-value for all settings together (min-p method) --- */
  function prepare(flat, k) {
    const n = flat.length / k, own = new Int32Array(n).fill(1e9);
    const columns = Array.from({ length: k }, (_, j) => Float64Array.from({ length: n }, (_, i) => flat[i * k + j]));
    const ranks = columns.map((c) => {
      const sorted = Float64Array.from(c).sort();
      return Int32Array.from(c, (v) => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < v) lo = m + 1; else hi = m; } return n - lo; });
    });
    return { n, k, columns, ranks };
  }
  function correctedP(scores, null_) {
    const { n, k, columns, ranks } = null_;
    const each = columns.map((c, j) => { let a = 1; for (let i = 0; i < n; i++) if (c[i] >= scores[j]) a++; return a; });
    const smallest = Math.min(...each);
    let as = 1;
    for (let i = 0; i < n; i++) {
      let mine = 1e9;
      for (let j = 0; j < k; j++) mine = Math.min(mine, ranks[j][i] + (scores[j] >= columns[j][i] ? 1 : 0));
      if (mine <= smallest) as++;
    }
    return { p: as / (n + 1), setting: each.indexOf(smallest) };
  }
  const nulls = {
    team: prepare(unpack(D.teamNull, Uint16Array), D.teamSettings.length),
    corrected: prepare(unpack(D.correctedNull, Uint16Array), D.correctedSettings.length),
    scan: prepare(unpack(D.scanNull, Float32Array), 1),
  };

  function middle(sky, members) {
    const c = [0, 0, 0];
    members.forEach((i) => { for (let a = 0; a < 3; a++) c[a] += sky[3 * i + a]; });
    const len = Math.hypot(...c) || 1;
    return c.map((v) => v / len);
  }
  function search(sky) {
    const out = {};
    for (const [name, run] of [["team", team], ["corrected", corrected]]) {
      const clusters = run(sky), { p, setting } = correctedP(clusters.map((c) => c.size), nulls[name]);
      const members = clusters[setting].members();
      out[name] = { p, found: p <= 0.05, members, centre: members.length ? middle(sky, members) : null, scores: clusters.map((c) => c.size) };
    }
    const best = scan(sky), { p } = correctedP([Math.fround(best.score)], nulls.scan);
    out.scan = { p, found: p <= 0.05, ...best };
    return out;
  }

  /* How crowded the sky is around each event: events within 12 degrees, divided by
     the all-sky average (1 = average). For colour only. */
  function crowding(points, n) {
    const edge = Math.cos(12 * RAD), near = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (points[3 * i] * points[3 * j] + points[3 * i + 1] * points[3 * j + 1] + points[3 * i + 2] * points[3 * j + 2] >= edge) { near[i]++; near[j]++; }
    }
    const average = n * (1 - edge) / 2;
    return near.map((v) => (v + 1) / average);
  }

  /* An empty sky before and after evening out, with the biggest crowd in each (15 degrees, new settings). */
  function tilt(seed) {
    const raw = emptySky(random(seed)), even = flatten(raw, N), minPts = D.correctedSettings.find((s) => s[0] === 32 && s[1] === 15)[2];
    const crowd = (points) => dbscan(closeness(points, N, [15]), N, 0, minPts).members();
    return { raw, even, rawCrowd: crowd(raw), evenCrowd: crowd(even), heat: crowding(raw, N) };
  }

  return { N, NORTH, random, emptySky, randomCentre, plant, search, flatten, crowding, tilt };
})(DEMO_DATA);

if (typeof importScripts === "function") {
  onmessage = ({ data }) => {
    if (data.tilt) return postMessage({ stage: "tilt", ...Engine.tilt(47) });
    const { id, seed, count, spread } = data, r = Engine.random(seed), sky = Engine.emptySky(r);
    const centre = data.centre || Engine.randomCentre(r), planted = count ? Engine.plant(sky, centre, count, spread, r) : [];
    postMessage({ id, stage: "sky", sky, planted, centre, heat: Engine.crowding(sky, Engine.N) });
    if (data.only !== "sky") postMessage({ id, stage: "result", result: Engine.search(sky) });
  };
}
