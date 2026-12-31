/* 365 passed: a year drawn as a test run, and the same points as a 3D portrait.
   146,000 points = 365 days x 400. They are built in the browser from two small images:
   a photo, and a map with the depth that an AI model estimated from it.
   No libraries, no cookies, and nothing leaves this page. */
(function () {
  var box = document.getElementById('yr');
  if (!box) return;

  var PER = 400, DAYS = 365, N = DAYS * PER;
  var MONTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var NAMES = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var Z0 = -1.4397, Z1 = 0.3073;                    // depth range of the map
  var LIME = [212, 250, 76];
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var midnight = Date.UTC(2027, 0, 1, 3);           // new year in Santiago, Chile

  // Days with a public story. Third value: it needed a second try.
  var STORY = {
    '2-9': [.7, 'A robot suggests a security update for this website.'],
    '3-26': [.75, 'Security updates approved. Nobody noticed, which was the idea.'],
    '4-8': [.7, 'Another security update. Still quiet.'],
    '5-8': [.7, 'The robot is back, with one more update.'],
    '6-29': [1, 'Paraguay knocks Germany out of the World Cup on penalties, 4–3. At home, a Chilean wears our shirt.'],
    '7-2': [.75, 'Two more updates approved.'],
    '9-25': [.7, 'One more update, waiting for me.'],
    '12-10': [1, 'The closing day of almost six months as a mentor for women in tech.'],
    '12-14': [.7, 'I approve the update from September.'],
    '12-22': [1, 'The new design of this website goes up. The first time, in the wrong folder.', 1],
    '12-24': [.8, 'A holiday greeting on the home page.'],
    '12-28': [1, 'New logo, new colors. The whole website gets painted again.', 1],
    '12-29': [1, '25 changes merged in one day. Lista Súper goes public, with a stray “null” on the screen.', 1],
    '12-30': [1, 'Hello again, world: the third new article.'],
    '12-31': [1, '']
  };

  var day = [], stories = [], d = 0;
  MONTHS.forEach(function (n, m) {
    for (var i = 1; i <= n; i++, d++) {
      var s = STORY[(m + 1) + '-' + i];
      day.push({ m: m, n: i, level: s ? s[0] : .5, text: s && s[1], rerun: s && s[2], pct: Math.floor((d + 1) * 100 / DAYS) });
      if (s) stories.push(d);
    }
  });

  // ---------- page elements
  var fallback = box.querySelector('img');
  var stage = make('div', 'yr-stage'), glc = make('canvas'), ink = make('canvas');
  var line = make('p', 'yr-line'), code = make('code'), say = make('span'), row = make('div', 'yr-btns');
  var next = make('button', 'btn'), flip = make('button', 'btn ghost');
  function make(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  var gl = glc.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return;                                  // the still image stays in place

  var VS = '#version 300 es\n' + [
    'precision highp float;',
    'in vec3 aP; in vec4 aC; in vec4 aR; in vec4 aH;',
    'uniform vec2 uSize, uRot; uniform vec4 uGrid;',   // grid: left, top, cell, row height
    'uniform float uDpr, uMix, uTime, uK, uCy, uDot, uGain, uHot, uAmt, uRun;',
    'out vec4 v;',
    'float ss(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (6. * x - 15.) + 10.); }',
    'void main() {',
    '  float dayN = aH.z, loose = aH.w, hot = dayN == uHot ? uAmt : 0.;',
    // portrait: turned by the pointer, with a little perspective; loose points drift away and return
    '  float q = fract(uTime * .09 + aR.y); vec3 p = aP;',
    '  float k = loose > .02 && aR.z < loose ? q : 0.;',
    '  p += vec3(sign(p.x) * abs(p.x) * .35, -.42 * loose + .1, .3) * k * (.4 + aR.w);',
    '  float cy = cos(uRot.x), sy = sin(uRot.x), cp = cos(uRot.y), sp = sin(uRot.y);',
    '  p = vec3(p.x * cy + p.z * sy, p.y, p.z * cy - p.x * sy);',
    '  p = vec3(p.x, p.y * cp - p.z * sp, p.z * cp + p.y * sp);',
    '  float per = 1. / (1. - p.z * .24);',
    '  vec2 a = vec2(uSize.x * .5 + p.x * uK * per, uCy - p.y * uK * per);',
    // home: a small turning sphere, one for each day
    '  float an = aR.x * 6.2832 + uTime * .5, h = aR.y * 2. - 1., r = sqrt(1. - h * h);',
    '  float rad = uDot * mix(1., .35 + .65 * aR.z, step(.6, aR.w)) * (1. + 1.9 * hot);',
    '  vec2 b = uGrid.xy + aH.xy * uGrid.zw + vec2(cos(an) * r, h) * rad;',
    // each day prints in order
    '  float e = ss((uMix - dayN / 365. * .6 - aR.w * .1) / .3), f = 4. * e * (1. - e);',
    '  vec2 w = vec2(sin(a.y * .013 + aR.x * 1.4) + .6 * cos(b.x * .011), cos(a.x * .012 + aR.y * 1.4) - .5) * uSize.y * .13;',
    '  vec2 pos = mix(a, b, e) + w * f;',
    '  float blink = dayN == 364. && uRun > .5 ? .4 + .6 * step(0., sin(uTime * 4.76)) : 1.;',
    '  vec3 lime = vec3(.831, .98, .298);',
    '  vec3 year = mix(lime * aC.a * blink, mix(lime, aC.rgb * 1.5 + .2, step(.55, aR.z)), hot);',
    '  float occ = (1. - .86 * loose) * (k > 0. ? sin(3.1416 * q) : 1.);',
    '  float al = mix(occ, min(uGain * (1. + hot * 3.2), .9), e);',
    '  v = vec4(mix(aC.rgb, year, e) + lime * f * .10, 1.) * al;',
    '  gl_Position = vec4(pos / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);',
    '  gl_PointSize = uDpr * mix(max(uK * .0215 * per, 2.4) * (loose > .3 ? 1.25 : 1.), 3.1 + 2.2 * hot, e);',
    '}'].join('\n');
  var FS = '#version 300 es\nprecision mediump float; in vec4 v; out vec4 o;\n' +
    'void main() { vec2 d = gl_PointCoord * 2. - 1.; float r = dot(d, d); if (r > 1.) discard; o = v * clamp(exp(-2.3 * r) * 1.12 - .11, 0., 1.); }';

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS), prog = gl.createProgram();
  if (!vs || !fs) return;
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  var U = {};
  ['uSize', 'uRot', 'uGrid', 'uDpr', 'uMix', 'uTime', 'uK', 'uCy', 'uDot', 'uGain', 'uHot', 'uAmt', 'uRun'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  // ---------- two images become 146,000 points
  var seed = 2026;
  function rnd() {
    seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function pixels(img) {
    var c = make('canvas'), x;
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0);
    return x.getImageData(0, 0, c.width, c.height).data;
  }
  function build(photo, depth) {
    var W = photo.naturalWidth, H = photo.naturalHeight, s = W / 2, c = pixels(photo), z = pixels(depth), n = W * H;
    var w = new Float32Array(n), sum = 0, i, j, x, y;
    for (i = 0; i < n; i++) {
      if (z[i * 4 + 1] < 60) continue;
      x = (i % W / W - .52) / .23; y = (1.1 - (i / W | 0) / s) / .54;
      var face = Math.exp(-Math.pow(x * x + y * y, 1.6));
      var lum = (c[i * 4] * .3 + c[i * 4 + 1] * .59 + c[i * 4 + 2] * .11) / 255;
      w[i] = z[i * 4 + 1] / 255 * (.55 + 1.5 * face) * (.5 + .7 * Math.sqrt(lum));
      sum += w[i];
    }
    var P = new Float32Array(N * 3), C = new Uint8Array(N * 4), L = new Float32Array(N), step = sum / N, acc = 0, goal = step * rnd();
    for (i = 0, j = 0; i < n && j < N; i++) {
      acc += w[i];
      while (goal < acc && j < N) {
        var px = (i % W + rnd()) / s - 1, py = 1.3 - ((i / W | 0) + rnd()) / s, r = rnd();
        var bot = Math.max(0, Math.min(1, (-py - .46) / .54)), side = Math.max(0, Math.min(1, (Math.abs(px) - .72) / .28));
        var loose = Math.max(Math.pow(bot, 1.3), Math.pow(side, 1.6)), green = rnd() < loose;
        P[j * 3] = px; P[j * 3 + 1] = py; P[j * 3 + 2] = Z0 + z[i * 4] / 255 * (Z1 - Z0) - (r * r * r * .05);
        for (var q = 0; q < 3; q++) C[j * 4 + q] = green ? LIME[q] : c[i * 4 + q];
        L[j] = loose; j++; goal += step;
      }
    }
    var used = j;

    // the portrait is read like a page: top to bottom, then left to right, one group for each day
    var idx = new Uint32Array(N), key = new Float32Array(N);
    for (i = 0; i < N; i++) { idx[i] = i % used; }
    for (i = 0; i < used; i++) key[i] = -P[i * 3 + 1] + (rnd() + rnd() - 1) * .16;
    idx = idx.sort(function (a, b) { return key[a] - key[b]; });
    var aP = new Float32Array(N * 3), aC = new Uint8Array(N * 4), aR = new Float32Array(N * 4), aH = new Float32Array(N * 4), to = 0, dn = 0;
    for (i = 0; i < used; i++) key[i] = P[i * 3] + (rnd() + rnd() - 1) * .16;
    MONTHS.forEach(function (len, m) {
      idx.subarray(to, to + len * PER).sort(function (a, b) { return key[a] - key[b]; });
      to += len * PER;
    });
    var order = new Uint32Array(N);
    for (i = 0; i < N; i++) order[i] = i;
    order.sort(function (a, b) { return P[idx[a] * 3 + 2] - P[idx[b] * 3 + 2]; });   // far points first
    for (i = 0; i < N; i++) {
      var g = order[i], o = idx[g], dd = day[dn = g / PER | 0];
      aP[i * 3] = P[o * 3]; aP[i * 3 + 1] = P[o * 3 + 1]; aP[i * 3 + 2] = P[o * 3 + 2];
      aC[i * 4] = C[o * 4]; aC[i * 4 + 1] = C[o * 4 + 1]; aC[i * 4 + 2] = C[o * 4 + 2]; aC[i * 4 + 3] = dd.level * 255;
      aR[i * 4] = rnd(); aR[i * 4 + 1] = rnd(); aR[i * 4 + 2] = rnd(); aR[i * 4 + 3] = rnd();
      aH[i * 4] = dd.n - 1; aH[i * 4 + 1] = dd.m; aH[i * 4 + 2] = dn; aH[i * 4 + 3] = L[o];
    }
    gl.useProgram(prog);
    [['aP', aP, 3, gl.FLOAT, false], ['aC', aC, 4, gl.UNSIGNED_BYTE, true], ['aR', aR, 4, gl.FLOAT, false], ['aH', aH, 4, gl.FLOAT, false]].forEach(function (a) {
      var loc = gl.getAttribLocation(prog, a[0]);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, a[1], gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, a[2], a[3], a[4], 0, 0);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // ---------- layout
  var cw = 0, ch = 0, dpr = 1, G = {}, tx = ink.getContext('2d');
  function size() {
    var r = stage.getBoundingClientRect();
    cw = Math.max(1, Math.round(r.width)); ch = Math.max(1, Math.round(r.height)); dpr = Math.min(window.devicePixelRatio || 1, 2);
    glc.width = ink.width = Math.round(cw * dpr); glc.height = ink.height = Math.round(ch * dpr);
    var small = cw < 620, left = small ? 38 : 126, right = small ? 40 : 76, pad = small ? 10 : 34;
    G.small = small; G.font = small ? 10.5 : 14;
    G.cell = Math.min((cw - left - right - pad * 2) / 30.6, 24);
    G.top = small ? 74 : 96; G.row = Math.min((ch - G.top - (small ? 34 : 46)) / 11, 42);
    G.left = (cw - G.cell * 30 - left - right) / 2 + left;
    G.dot = Math.min(G.cell * .33, 7.2);
    G.k = Math.min(cw / 1.95, ch / 2.22); G.cy = ch * .565;
  }

  // ---------- state
  var mix = 0, from = 0, goal = 0, started = 0, LEN = 2600, hot = -1, amt = 0, rot = [0, 0], aim = [0, 0], pointer = false;
  var ready = false, seen = false, raf = 0, t0 = performance.now(), idle = 0;
  function running() { return Date.now() < midnight; }
  function show(n) {
    if (n < 0) {
      code.textContent = running() ? '364 passed, 3 rerun, 1 running' : '365 passed, 3 rerun in 31536000.00s';
      say.textContent = goal ? (G.small ? 'Tap a dot to open that day.' : 'Point at a dot to open that day.') : (G.small ? 'These are the same points.' : 'These are the same points. Move across the portrait to turn it.');
      return;
    }
    var x = day[n], last = n === DAYS - 1;
    code.textContent = NAMES[x.m] + '.py::test_' + x.n + (last && running() ? ' RUNNING' : (x.rerun ? ' RERUN PASSED' : ' PASSED')) + ' [' + ('  ' + x.pct).slice(-3) + '%]';
    say.textContent = last ? (running() ? 'Still running until midnight in Santiago. New today: two ways to help Paraguay through record floods.' : 'The last one. That day, this website shared two ways to help Paraguay through record floods.') : x.text || 'A quiet day. Nothing broke.';
  }
  function pick(n) { if (n !== hot) { hot = n; if (still) amt = n < 0 ? 0 : 1; else amt = 0; show(n); wake(); } }
  function go(to) {
    goal = to; from = mix; started = performance.now(); if (still) mix = to;
    if (!to) pick(-1);
    flip.textContent = to ? 'See the person' : 'See the days';
    show(to ? hot : -1); wake();
  }

  // ---------- drawing
  function label(now) {
    var f = G.font;
    tx.setTransform(dpr, 0, 0, dpr, 0, 0); tx.clearRect(0, 0, cw, ch);
    var a = Math.max(0, Math.min(1, (mix - .05) / .1));
    if (a <= 0) return;
    tx.textBaseline = 'middle'; tx.font = '600 ' + (f + 2) + 'px "JetBrains Mono",ui-monospace,monospace';
    var x0 = G.left - (G.small ? 38 : 126);
    tx.globalAlpha = a; tx.fillStyle = '#fff'; tx.textAlign = 'left'; tx.fillText('$ pytest 2026/', x0, G.top - f * 3.6);
    tx.font = '400 ' + f + 'px "JetBrains Mono",ui-monospace,monospace'; tx.fillStyle = '#bcc4ad'; tx.fillText('collected 365 items', x0, G.top - f * 1.9 - (G.small ? 1 : 3));
    var n = 0;
    MONTHS.forEach(function (len, m) {
      var y = G.top + m * G.row, on = Math.max(0, Math.min(1, (mix - n / DAYS * .6 - .28) / .08));
      n += len;
      var off = Math.max(0, Math.min(1, (mix - n / DAYS * .6 - .36) / .04));
      tx.globalAlpha = on; tx.fillStyle = '#bcc4ad'; tx.textAlign = 'left'; tx.fillText(G.small ? NAMES[m].slice(0, 3) : NAMES[m] + '.py', x0, y);
      tx.globalAlpha = off; tx.fillStyle = '#d4fa4c'; tx.textAlign = 'right';
      tx.fillText('[' + ('  ' + Math.floor(n * 100 / DAYS)).slice(-3) + '%]', G.left + 30 * G.cell + (G.small ? 42 : 78), y);
    });
    tx.globalAlpha = 1;
    stories.forEach(function (i) {
      var x = day[i], on = Math.max(0, Math.min(1, (mix - i / DAYS * .6 - .3) / .1)), R = G.dot * 3.4;
      if (on <= 0 || i === hot) return;
      if (i === DAYS - 1 && running() && !still) on *= .45 + .55 * (Math.sin((now - t0) / 1000 * 4.76) >= 0);
      var gx = G.left + (x.n - 1) * G.cell, gy = G.top + x.m * G.row, g = tx.createRadialGradient(gx, gy, 0, gx, gy, R);
      g.addColorStop(0, 'rgba(212,250,76,' + .42 * on * x.level + ')'); g.addColorStop(1, 'rgba(212,250,76,0)');
      tx.fillStyle = g; tx.fillRect(gx - R, gy - R, R * 2, R * 2);
    });
    if (hot >= 0) {                                 // the two letters L of the logo frame the day
      var h = day[hot], cx = G.left + (h.n - 1) * G.cell, cy = G.top + h.m * G.row, r = G.dot * 2.9 + 6 + (1 - amt) * 14, w = G.small ? 2.5 : 3.5, l = r * .95;
      tx.globalAlpha = amt; tx.fillStyle = '#d4fa4c';
      tx.fillRect(cx - r, cy + r - l, w, l); tx.fillRect(cx - r, cy + r - w, l, w);
      tx.fillRect(cx + r - w, cy - r, w, l); tx.fillRect(cx + r - l, cy - r, l, w);
      tx.globalAlpha = 1;
    }
  }
  function frame(now) {
    raf = 0;
    var t = still ? 4 : (now - t0) / 1000, moving = false;
    if (mix !== goal) {
      var q = Math.min(1, (now - started) / (LEN * Math.abs(goal - from) || 1));
      mix = from + (goal - from) * q; if (q >= 1) mix = goal; moving = true;
    }
    if (hot >= 0 && amt < 1) amt = Math.min(1, amt + .09);
    var auto = pointer ? 0 : 1;
    var tx_ = auto ? Math.sin(t * .55) * .20 : aim[0], ty_ = auto ? Math.sin(t * .4) * .03 : aim[1];
    if (still) { rot = [0, 0]; } else { rot[0] += (tx_ - rot[0]) * .07; rot[1] += (ty_ - rot[1]) * .07; }
    gl.viewport(0, 0, glc.width, glc.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uSize, cw, ch); gl.uniform2f(U.uRot, rot[0], rot[1]); gl.uniform4f(U.uGrid, G.left, G.top, G.cell, G.row);
    gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uMix, mix); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uK, G.k); gl.uniform1f(U.uCy, G.cy); gl.uniform1f(U.uDot, G.dot);
    gl.uniform1f(U.uGain, Math.min(.6, G.dot * G.dot / 520 * 3.2)); gl.uniform1f(U.uHot, hot); gl.uniform1f(U.uAmt, amt); gl.uniform1f(U.uRun, running() ? 1 : 0);
    gl.drawArrays(gl.POINTS, 0, N);
    label(now);
    box.dataset.state = mix === 1 ? 'year' : mix === 0 ? 'person' : 'moving';
    if (!still || moving || (hot >= 0 && amt < 1)) wake();
  }
  function wake() { if (ready && seen && !raf && !document.hidden) raf = requestAnimationFrame(frame); }

  // ---------- controls
  function at(e) {
    var r = stage.getBoundingClientRect(), x = (e.clientX - r.left - G.left) / G.cell, y = (e.clientY - r.top - G.top) / G.row;
    var c = Math.round(x), m = Math.round(y);
    if (m < 0 || m > 11 || c < 0 || c >= MONTHS[m] || Math.abs(y - m) > .5) return -1;
    for (var i = 0, n = 0; i < m; i++) n += MONTHS[i];
    return n + c;
  }
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = stage.getBoundingClientRect(); pointer = true;
    aim = [((e.clientX - r.left) / r.width - .5) * .95, ((e.clientY - r.top) / r.height - .5) * .34];
    if (goal) pick(at(e));
  });
  stage.addEventListener('pointerleave', function () { pointer = false; if (goal && hot >= 0) pick(-1); });
  stage.addEventListener('click', function (e) { if (goal) pick(at(e)); });
  next.addEventListener('click', function () {
    if (!goal) go(1);
    var i = 0;
    while (i < stories.length && stories[i] <= hot) i++;
    pick(stories[i % stories.length]);
  });
  flip.addEventListener('click', function () { go(goal ? 0 : 1); });

  // ---------- start only when the reader gets here
  function load(src, cb) { var i = new Image(); i.onload = function () { cb(i); }; i.src = src; }
  function begin() {
    load(box.dataset.photo, function (photo) {
      load(box.dataset.depth, function (depth) {
        stage.appendChild(glc); stage.appendChild(ink); stage.setAttribute('aria-hidden', 'true');
        line.setAttribute('role', 'status'); line.appendChild(code); line.appendChild(say);
        next.type = flip.type = 'button'; next.textContent = 'Next day with a story'; row.appendChild(next); row.appendChild(flip);
        try { build(photo, depth); } catch (err) { return; }
        box.insertBefore(stage, fallback); box.insertBefore(line, fallback); box.insertBefore(row, fallback); fallback.hidden = true;
        size(); ready = true; seen = true;
        if (still) { mix = goal = 1; }
        flip.textContent = goal ? 'See the person' : 'See the days'; show(-1); wake();
        if (!still) setTimeout(function () { if (!goal && !idle) go(1); }, 1500);
        flip.addEventListener('click', function () { idle = 1; });
        new IntersectionObserver(function (es) { seen = es[0].isIntersecting; wake(); }).observe(stage);
        new ResizeObserver(function () { size(); wake(); }).observe(stage);
        document.addEventListener('visibilitychange', wake);
        glc.addEventListener('webglcontextlost', function () { ready = false; stage.remove(); line.remove(); row.remove(); fallback.hidden = false; });
        if (running()) setTimeout(function () { show(hot); wake(); }, Math.min(midnight - Date.now() + 500, 2147483647));
      });
    });
  }
  var io = new IntersectionObserver(function (es) {
    if (es[0].isIntersecting) { io.disconnect(); begin(); }
  }, { rootMargin: '200px' });
  io.observe(box);
})();
