/* One cloud of points behind the whole page. Each section owns a "state" (where every point sits and how it glows);
   scrolling from one section to the next carries the points across. Plain WebGL, no library. */
const Scene = (() => {
  const N = 6000, still = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.getElementById("space"), gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  /* No graphics chip in use: the browser draws everything on the processor, so draw less, and only when something moves */
  const maker = gl && gl.getExtension("WEBGL_debug_renderer_info"), slow = !!maker && /swiftshader|software|basic render|llvmpipe/i.test(gl.getParameter(maker.UNMASKED_RENDERER_WEBGL));
  document.documentElement.classList.toggle("slow", slow);
  const states = [], stages = [], sections = [...document.querySelectorAll("[data-scene]")];
  const listeners = [];
  let sharp = slow ? 0.01 : 1, beat = 0, shown = "", wipes = [], pace = 1 / 60, eased = 0, place = 0, chase = 0, W = 1, H = 1, dpr = 1, spin = 0, before = 0;
  const mouse = { x: -999, y: -999, tx: -999, ty: -999, on: 0, z: 0 };
  const smooth = (x) => x * x * x * (x * (6 * x - 15) + 10);
  sections.forEach((s, k) => { stages[k] = s.querySelector(".stage"); });

  /* A state: pos = x y z per point, look = heat, brightness, size, delay per point.
     Heat 0 to 1 runs through the inferno colours; 2 is cyan. */
  function blank() {
    const s = { pos: new Float32Array(3 * N), look: new Float32Array(4 * N), globe: 0, turn: 0, tip: 0, fit: "width", glow: 0, swing: 0.16, solid: 1, calm: 0.35, climb: 0 };
    for (let i = 0; i < N; i++) { const a = i * 2.39996, r = 1.2 + (i % 97) / 97; s.pos[3 * i] = r * Math.cos(a); s.pos[3 * i + 1] = r * 0.6 * Math.sin(a); s.look[4 * i] = 0.3; }
    return s;
  }
  if (!gl) { canvas.hidden = true; document.documentElement.classList.add("no-space"); }

  const INFERNO = `vec3 inferno(float t){ t = clamp(t, 0.0, 1.0);
    const vec3 a=vec3(0.0002189,0.0016510,-0.0194809),b=vec3(0.1065134,0.5639564,3.9327124),c=vec3(11.6024931,-3.9728540,-15.9423941),
      d=vec3(-41.7039961,17.4363989,44.3541452),e=vec3(77.1629357,-33.4023589,-81.8073093),f=vec3(-71.3194282,32.6260643,73.2095199),g=vec3(25.1311262,-12.2426690,-23.0703250);
    return a+t*(b+t*(c+t*(d+t*(e+t*(f+t*g))))); }`;
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, "precision highp float;\n" + fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const at = {}, u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; at[n] = gl.getAttribLocation(p, n); }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, at, u };
  }
  const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); return b; };

  /* the drawn pictures of the planned layers take their layer's colour; maps never do, since colour means something there */
  const tint = { 3: [0.729, 0.047, 0.412, 1], 4: [0.914, 0.322, 0, 1], 5: [0.980, 0.569, 0.027, 1] }[document.body.dataset.page] || [0, 0, 0, 0];
  let most = 0, dots, rim, stars, dust, haze, small, seeds, starData, quad;
  const STARS = 1700;
  function setup() {
    most = gl.MAX || (gl.getExtension("EXT_blend_minmax") || {}).MAX_EXT || 0;
    dots = program(`
      attribute vec3 pA, pB; attribute vec4 lA, lB; attribute vec2 seed;
      uniform mat3 rA, rB; uniform vec4 cA, cB; uniform vec2 res; uniform vec3 mouse; uniform float t, dpr, swing, calm, top, climb;
      varying float heat, glow;
      vec4 put(vec3 p, mat3 r, vec4 c) { vec3 q = r * p; float s = 1.0 / (1.0 - q.z * 0.22 * c.w); return vec4(c.xy + vec2(q.x, -q.y) * s * c.z, s, mix(1.0, 0.18 + 0.82 * smoothstep(-0.7, 0.8, q.z), c.w)); }
      void main() {
        float k = clamp(t * 1.4 - lB.w * 0.4, 0.0, 1.0); k = k * k * k * (k * (6.0 * k - 15.0) + 10.0);
        vec4 a = put(pA, rA, cA), b = put(pB, rB, cB);
        vec2 at = mix(a.xy, b.xy, k) + sin(k * 3.14159) * swing * mix(cA.z, cB.z, k) * (seed - 0.5) * 2.0;
        vec3 look = mix(lA.xyz, lB.xyz, k);
        vec2 away = at - mouse.xy; float near = exp(-dot(away, away) / 9000.0) * mouse.z;
        at += away * near * mix(0.22, 0.03, calm);
        heat = look.x > 1.0 ? look.x : max(look.x, min(0.93, look.x + near * 0.62 * climb));      // dots climb the scale under the pointer
        glow = look.y * mix(a.w, b.w, k) * (1.0 + near * 0.7);
        float size = look.z * mix(a.z, b.z, k) * clamp(mix(cA.z, cB.z, k) / 430.0, 0.62, 1.5) * (1.0 + near * 0.6);
        if (top > 0.5 && look.x < 0.84) glow = 0.0;
        gl_Position = vec4(at / res * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
        gl_PointSize = glow < 0.004 ? 0.0 : size * 5.0 * dpr;
      }`, `
      varying float heat, glow; uniform float solid; uniform vec4 tint; ${INFERNO}
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard;
        float light = smoothstep(0.42, 0.24, r) + 0.42 * (1.0 - solid * 0.75) * pow(1.0 - r, 2.2);
        vec3 c = mix(inferno(heat), vec3(0.36, 0.93, 1.0), smoothstep(1.2, 1.8, heat));
        c = mix(c, tint.rgb * (0.35 + 0.9 * heat), tint.a);
        gl_FragColor = vec4(mix(c * light * min(glow, mix(9.0, 1.0, solid)), tint.rgb * min(1.0, light * glow * (0.6 + 1.4 * heat)), tint.a), min(1.0, light * glow) * solid);
      }`);
    rim = program(`attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`, `
      uniform vec2 res; uniform vec4 globe, tint; uniform float dpr; ${INFERNO}
      float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 at = vec2(gl_FragCoord.x, res.y * dpr - gl_FragCoord.y) / dpr, v = (at - globe.xy) / globe.z;
        float d = length(v), up = pow(max(0.0, 0.5 - 0.5 * v.y / max(d, 0.001) + 0.12 * v.x), 2.2);
        float outside = d > 1.0 ? exp(-(d - 1.0) * 9.0) * 0.55 + exp(-(d - 1.0) * 70.0) * 0.75 : 0.0;
        float inside = d <= 1.0 ? exp(-(1.0 - d) * 26.0) * 0.8 + exp(-(1.0 - d) * 5.0) * 0.16 : 0.0;
        float light = (outside + inside) * up * globe.w;
        vec3 c = mix(inferno(0.18 + 0.66 * clamp(light, 0.0, 1.0)), tint.rgb, tint.a) * mix(light * 1.15, min(light, 0.85), tint.a);
        c += (grain(gl_FragCoord.xy) - 0.5) / 255.0 * 1.5;
        float body = smoothstep(1.004, 0.996, d) * globe.w * 0.94;
        gl_FragColor = vec4(max(c, 0.0), body);
      }`);
    stars = program(`
      attribute vec4 p; uniform vec2 res, drift; uniform float dpr, time, much; varying float light;
      void main() { vec2 at = fract(p.xy + drift * p.z); light = (0.25 + 0.75 * p.w) * (0.72 + 0.28 * sin(time * (0.4 + p.w) + p.x * 60.0)) * much;
        gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = (1.1 + 2.3 * p.z * p.w) * dpr; }`, `
      varying float light; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.86, 0.80, 0.96) * light * smoothstep(1.0, 0.2, r) * 0.95, 0.0); }`);
    dust = program(`attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`, `
      uniform vec2 res, drift; uniform float dpr; ${INFERNO}
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float cloud(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
      void main() {
        vec2 p = gl_FragCoord.xy / dpr / res.y * 1.7 + drift;
        float folds = cloud(p + 1.4 * vec2(cloud(p + 3.1), cloud(p + 8.7))), v = smoothstep(0.46, 0.92, folds);
        gl_FragColor = vec4(max(inferno(0.2 + 0.22 * v) * v * 0.62, 0.0), 1.0);
      }`);
    /* The haze is blurry, so it is worked out on a small picture and stretched over the page */
    haze = program(`attribute vec2 p; varying vec2 at; void main(){ at = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`, `
      varying vec2 at; uniform sampler2D picture; uniform float much;
      float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { gl_FragColor = vec4(max(texture2D(picture, at).rgb * much + (grain(gl_FragCoord.xy) - 0.5) / 128.0, 0.0), 1.0); }`);
    small = { picture: gl.createTexture(), frame: gl.createFramebuffer(), w: 0, h: 0 };
    const s = new Float32Array(2 * N); for (let i = 0; i < s.length; i++) s[i] = Math.random(); seeds = buffer(s);
    const d = new Float32Array(4 * STARS); for (let i = 0; i < STARS; i++) { d[4 * i] = Math.random(); d[4 * i + 1] = Math.random(); d[4 * i + 2] = 0.15 + 0.85 * Math.random() ** 2; d[4 * i + 3] = Math.random() ** 3; } starData = buffer(d);
    quad = buffer(new Float32Array([-1, -1, 3, -1, -1, 3]));
    gl.enable(gl.BLEND);
    for (const s of states) if (s) { s.pb = buffer(s.pos); s.lb = buffer(s.look); }
  }

  function set(k, state) { states[k] = state; state.fresh = true; if (gl && dots) { state.pb = buffer(state.pos); state.lb = buffer(state.look); } }
  /* Move one state to new positions or a new look over some milliseconds */
  function change(k, { pos, look }, ms = 600) {
    const s = states[k]; if (!s) return;
    if (still.matches || !ms) ms = 1;
    s.move = { t0: performance.now(), ms, p0: s.pos.slice(), l0: s.look.slice(), p1: pos || s.pos.slice(), l1: look || s.look.slice() };
  }
  function advance(s, now) {
    const m = s.move; if (!m) return;
    const x = Math.min(1, (now - m.t0) / m.ms), e = smooth(x);
    for (let i = 0; i < s.pos.length; i++) s.pos[i] = m.p0[i] + (m.p1[i] - m.p0[i]) * e;
    for (let i = 0; i < s.look.length; i++) s.look[i] = m.l0[i] + (m.l1[i] - m.l0[i]) * e;
    gl.bindBuffer(gl.ARRAY_BUFFER, s.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, s.lb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.look);
    s.fresh = true; if (x === 1) s.move = null;
  }

  function turning(s) {                        // screen x, y and depth from sky x, y, z
    if (!s.globe) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const a = s.turn + spin * s.globe + (mouse.x / W - 0.5) * 0.25 * mouse.z, b = s.tip, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return [ca, -sa * sb, -sa * cb, -sa, -ca * sb, -ca * cb, 0, cb, -sb];
  }
  function spot(k) {
    const b = stages[k].getBoundingClientRect(), s = states[k];
    return [b.left + b.width / 2, b.top + b.height / 2, (s.fit === "height" ? b.height : s.fit === "min" ? Math.min(b.width, b.height) : b.width) / 2, s.globe ? 1 : 0];
  }
  function where() {                           // which section holds the screen, e.g. 2.4 = 40% of the way from 2 to 3
    let k = 0, t = 0;
    for (let i = 0; i < sections.length; i++) {
      const b = sections[i].getBoundingClientRect();
      if (b.bottom > 0) { k = i; t = Math.max(0, Math.min(1, 1 - b.bottom / H)); break; }
      k = i; t = 0;
    }
    return Math.min(sections.length - 1, k + t);
  }
  function size() {
    W = document.documentElement.clientWidth; H = innerHeight; dpr = Math.max(slow ? 0.6 : Math.min(0.75, devicePixelRatio || 1), Math.min(2, devicePixelRatio || 1) * sharp);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + "px"; canvas.style.height = H + "px";
  }
  function attach(loc, buf, n) { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); }

  function lighten(gap, now) {                 // on a slow computer, draw fewer pixels rather than fewer frames
    pace += (gap - pace) * 0.04;
    if (pace < 0.023 || now - eased < 1500 || dpr <= 0.75) return;
    eased = now; sharp *= 0.75; size();
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const gap = Math.min(0.05, (now - before) / 1000 || 0), goal = where(); before = now; lighten(gap, now);
    if (still.matches) place = Math.round(goal);
    else {                                      // two gentle followers in a row: no sudden starts or stops
      if (Math.abs(goal - place) > 1.6) place = chase = goal - Math.sign(goal - place);      // a jump arrives from the scene next door
      const ease = 1 - Math.exp(-gap * 11); chase += (goal - chase) * ease; place += (chase - place) * ease;
      if (Math.abs(goal - place) < 0.0004 && Math.abs(goal - chase) < 0.0004) place = chase = goal;
      if (!slow) spin += gap * 0.045;
    }
    const follow = 1 - Math.exp(-gap * 9); mouse.x += (mouse.tx - mouse.x) * follow; mouse.y += (mouse.ty - mouse.y) * follow; mouse.z += (mouse.on - mouse.z) * (1 - Math.exp(-gap * 5));
    for (const f of listeners) f(place);
    if (!gl || !dots) return;
    if (slow) {
      const view = [place.toFixed(3), scrollY, W, H, Math.round(mouse.x), Math.round(mouse.y), mouse.z.toFixed(1), stages.map((s, k) => (Math.abs(k - place) < 1.01 ? Math.round(s.getBoundingClientRect().left) : 0))].join();
      if (view !== shown) wipes = [120, 350, 800, 1500].map((ms) => now + ms);      // once it settles, repaint the whole screen a few times to clear leftovers
      const wipe = wipes.length && now > wipes[0]; if (wipe) wipes.shift();
      if (view === shown && !wipe && !states.some((s) => s && (s.move || s.fresh))) return;
      shown = view; for (const s of states) if (s) s.fresh = false;
    }
    const a = Math.min(sections.length - 1, Math.floor(place)), b = Math.min(sections.length - 1, a + 1), t = place - a, A = states[a], B = states[b], of = (key) => (A ? A[key] : 0) * (1 - t) + (B ? B[key] : 0) * t, much = 1 - 0.75 * of("calm");
    const sw = Math.ceil(W / 4), sh = Math.ceil(H / 4); gl.bindTexture(gl.TEXTURE_2D, small.picture);
    if (small.w !== sw || small.h !== sh) {
      small.w = sw; small.h = sh; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small.picture, 0);
    }
    if (!slow || beat++ % 10 === 0) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame); gl.viewport(0, 0, sw, sh); gl.blendFunc(gl.ONE, gl.ZERO);
    gl.useProgram(dust.p); attach(dust.at.p, quad, 2); gl.uniform2f(dust.u.res, W, H); gl.uniform1f(dust.u.dpr, 0.25); gl.uniform2f(dust.u.drift, still.matches ? 0 : spin * 0.25, -scrollY / H * 0.13); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);

    gl.useProgram(haze.p); attach(haze.at.p, quad, 2); gl.uniform1f(haze.u.much, much); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(stars.p); gl.uniform1f(stars.u.much, 0.35 + 0.65 * much); attach(stars.at.p, starData, 4);
    gl.uniform2f(stars.u.res, W, H); gl.uniform1f(stars.u.dpr, dpr); gl.uniform1f(stars.u.time, still.matches ? 0 : now / 1000);
    gl.uniform2f(stars.u.drift, still.matches ? 0 : spin * 0.12 - mouse.x / W * 0.012 * mouse.z, scrollY / H * 0.11);
    gl.drawArrays(gl.POINTS, 0, STARS);
    if (!A || !B) return;

    for (const [k, s, w] of [[a, A, 1 - t], [b, B, a === b ? 0 : t]]) if (s.glow * w > 0.01) {
      const c = spot(k); gl.useProgram(rim.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); attach(rim.at.p, quad, 2);
      gl.uniform2f(rim.u.res, W, H); gl.uniform1f(rim.u.dpr, dpr); gl.uniform4fv(rim.u.tint, tint); gl.uniform4f(rim.u.globe, c[0], c[1], c[2] * 1.025, s.glow * w * w); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    advance(A, now); if (B !== A) advance(B, now);
    gl.useProgram(dots.p); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    attach(dots.at.pA, A.pb, 3); attach(dots.at.pB, B.pb, 3); attach(dots.at.lA, A.lb, 4); attach(dots.at.lB, B.lb, 4); attach(dots.at.seed, seeds, 2);
    gl.uniformMatrix3fv(dots.u.rA, false, turning(A)); gl.uniformMatrix3fv(dots.u.rB, false, turning(B));
    gl.uniform4fv(dots.u.cA, spot(a)); gl.uniform4fv(dots.u.cB, spot(b));
    gl.uniform2f(dots.u.res, W, H); gl.uniform1f(dots.u.t, t); gl.uniform1f(dots.u.dpr, dpr); gl.uniform4fv(dots.u.tint, tint); gl.uniform1f(dots.u.swing, B.swing);
    gl.uniform3f(dots.u.mouse, mouse.x, mouse.y, mouse.z);
    gl.uniform1f(dots.u.calm, of("calm")); gl.uniform1f(dots.u.climb, of("climb")); gl.uniform1f(dots.u.solid, of("solid"));
    if (tint[3] && most) gl.blendEquation(most);      // overlapping points keep the layer's colour instead of adding up to a brighter one
    gl.uniform1f(dots.u.top, 0); gl.drawArrays(gl.POINTS, 0, N); gl.blendEquation(gl.FUNC_ADD);
    if (of("solid") > 0.9) { gl.uniform1f(dots.u.top, 1); gl.drawArrays(gl.POINTS, 0, N); }      // hotspots stay on top
  }

  addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || still.matches) return; if (mouse.z < 0.02) { mouse.x = e.clientX; mouse.y = e.clientY; } mouse.on = 1; mouse.tx = e.clientX; mouse.ty = e.clientY; }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse.on = 0; });
  addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => { pace = 1 / 60; eased = performance.now(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dots = null; });
  canvas.addEventListener("webglcontextrestored", setup);
  function start() { size(); if (gl) setup(); place = chase = where(); requestAnimationFrame(frame); }
  return { N, slow, blank, set, change, start, states, stages, sections, still, each: (f) => listeners.push(f), get place() { return place; } };
})();
