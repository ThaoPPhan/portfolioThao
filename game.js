{
const $ = id => document.getElementById(id);
const canvas = $('room'), ctx = canvas.getContext('2d'), view = $('view'), hint = $('hint'), panel = $('panel');
const W = 640, H = 360, FW = 64, FH = 108, FOOT = 100;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const order = Object.keys(SPRITES);
const at = (a, b, z = 0) => [300 + a - b, 150 + (a + b) / 2 - z];   // room coordinates to pixels
const byId = Object.fromEntries(PROJECTS.map(p => [p.id, p]));
const titleOf = id => (byId[id] || PAGES[id]).name;
const labelOf = n => THINGS[n].label || titleOf(THINGS[n].open);
const keyOf = n => THINGS[n].open || THINGS[n].act;

// Things that stand on the floor: footprint [a0, a1, b0, b1] and the pictures that belong to it.
const FLOOR = [
  { box: [54, 94, 114, 150], parts: ['chair', 'chair-back'] },
  { box: [134, 184, 116, 150], parts: ['robros'] },
  { box: [230, 262, 88, 114], parts: ['cart', 'toolbox', 'ant', 'cart-top', 'drone'] },
  { box: [76, 120, 220, 268], parts: ['table', 'books', 'tetris', 'mug', 'envelope'] },
  { box: [298, 314, 58, 74], parts: ['plant'] }
];
const onFloor = new Set(FLOOR.flatMap(f => f.parts));
const WALLS = [[0, 46, 0, 46], [0, 46, 50, 204], [50, 228, 0, 46], [244, 330, 0, 42], [0, 54, 208, 300]];
const PAD = 8;
const free = (a, b) => a > 8 && b > 8 && a < 332 && b < 292 && a + b < 404 &&
  ![...WALLS, ...FLOOR.map(f => f.box)].some(([p, q, r, s]) => a > p - PAD && a < q + PAD && b > r - PAD && b < s + PAD);

let light = false, art = [{}, {}], hero = [], mask = {}, box = {};
let me = { a: 120, b: 206, dir: 'front', flip: false, step: 0, pose: '', path: [], then: null };
let hover = null, near = null, keys = {}, sweep = null, bang = 0, purr = 0, open = null, last = 0, back = null, ready = false;
try { light = localStorage.getItem('lab-light') === '1'; } catch {}

// ---------- loading: each object is one 640x360 PNG per mode, cropped here
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
function crop(img, name) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  let [x, y, w, h] = SPRITES[name], m = null;
  try {
    const d = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (d[i * 4 + 3]) { const px = i % W, py = i / W | 0; m[i] = 1; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    if (x1 >= x0) [x, y, w, h] = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  } catch { m = null; }   // opened from disk: fall back to the boxes in sprites.js
  const o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(img, -x, -y);
  return { pic: o, x, y, w, h, m };
}
async function start() {
  let n = 0; const total = order.length * 2 + 2, tick = v => { n++; hint.textContent = `Loading the lab… ${Math.round(n / total * 100)}%`; return v; };
  await Promise.all(['dark', 'light'].flatMap((d, i) => [
    load(`assets/${d}/hero.png`).then(v => { hero[i] = tick(v); }),
    ...order.map(s => load(`assets/${d}/${s}.png`).then(v => { art[i][s] = tick(crop(v, s)); }))]));
  for (const s of order) { box[s] = art[0][s]; mask[s] = art[0][s].m; }
  ready = true; paintUI(); fit(); follow(true); say(); requestAnimationFrame(frame);
  if (location.hash) route();
}

// ---------- small movements in light mode: [dx, dy] per picture
const wave = (t, ms, n = 1) => Math.round(Math.sin(t / ms * Math.PI * 2) * n);
const MOVES = {
  drone: t => [wave(t, 5200, 3), -7 + wave(t, 1700, 2)], bunny: t => [0, -Math.max(0, wave(t, 900, 3))], robros: t => [wave(t, 6000, 7), wave(t, 6000, 7) >> 1],
  watch: t => [0, t % 3200 < 260 ? -3 : t % 3200 < 420 ? 1 : 0], spacecraft: t => [wave(t, 3000, 3), 0], mic: t => [wave(t, 1800, 1), 0], monkey: t => [0, -Math.max(0, wave(t, 640, 1))],
  ant: t => [4 + wave(t, 2600, 4), -(t / 160 & 1)], satellite: t => [0, wave(t, 2600, 1)], cat: t => [0, -Math.max(0, wave(t, 1500, 1))], tetris: t => [0, -Math.max(0, wave(t, 700, 2))],
  envelope: t => [0, -Math.max(0, wave(t, 2000, 2))], books: () => [0, 0], traffic: () => [0, 0], bees: () => [0, 0], water: () => [0, 0]
};
const dot = (g, x, y, c, w = 2, h = w) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const EFFECTS = {   // drawn just after the picture they belong to; L is 1 in light mode
  server(g, t) { for (let k = 0; k < 7; k++) if ((t / 350 + k * 3 | 0) % 4 === 0) { const [x, y] = at(33, 44, 16 + k * 15); dot(g, x, y, '#6fdc7a'); }
    if (light) { const k = t % 4000 / 4000, [x, y] = at(24, 44, 70), d = k < .5 ? 34 * (1 - k * 2) : 34 * (k * 2 - 1); dot(g, x + 9 + d, y - 4 + d / 3, '#e8546a', 4, 3); dot(g, x + 8 + d, y - 5 + d / 3, '#2b2145', 1, 5); } },
  'mon-sentinel'(g, t) { const k = Math.min(1, t % 3000 / 900); if (light) for (const z of [75, 65]) for (let u = 0; u < 20 * k; u += 2) { const [x, y] = at(18, 60 + 37 - u, z); dot(g, x, y - 1, '#0b0716', 2, 4); } },
  'mon-ultra'(g, t) { for (let k = 0; k < 9; k++) { const h = 4 + Math.abs(Math.sin(t / 260 + k)) * 10, [x, y] = at(18, 154 + 37 - k * 4, 60); dot(g, x, y - h, '#fff', 2, 1); } },
  scope(g, t) { const [x, y] = at(69 + t / 60 % 18, 22, 60); dot(g, x, y, '#fff', 2); },
  vitals(g, t) { if (t % 900 < 160) { const [x, y] = at(89, 38, 55); dot(g, x, y, '#ff8094', 2); } },
  fpga(g, t) { if (!light) return; for (let k = 0; k < 3; k++) { const u = (t / 1800 + k / 3) % 1, [x, y] = at(160 - u * 62, 20, 50 + Math.sin(u * 3.1) * 10); dot(g, x, y, k % 2 ? '#2b2145' : '#4fbf68', k % 2 ? 1 : 3, 4); } },
  traffic(g, t) { if (!light) return; const on = [0, 2, 1][(t / 1100 | 0) % 3], [x, y] = at(196, 24, 46); for (let k = 0; k < 3; k++) if (k !== on) { g.globalAlpha = .65; dot(g, x - 3, y - 27 + k * 7, '#2b2145', 7); g.globalAlpha = 1; } },
  water(g, t) { if (!light) return; const [x, y] = at(181, 9, 75), u = t % 1100 / 1100; dot(g, x + 12, y - 5 + u * 8, '#4fc4e0', 2, 3); dot(g, x - 5 + (t / 500 | 0) % 3 * 5, y - 4 - (t % 900) / 90, '#fff', 2); },
  bees(g, t) { if (!light) return; const [x, y] = at(208, 9, 88); for (let k = 0; k < 3; k++) { const u = t / 900 + k * 2.1, bx = x + Math.cos(u) * (16 + k * 5), by = y + Math.sin(u * 1.7) * 10; dot(g, bx, by, '#ffc23a', 4, 3); dot(g, bx + 1, by, '#2b2145', 1, 3); dot(g, bx + 1, by - 2, '#fff', 2); } },
  reef(g, t) { const u = t / 2600 % 1, [x, y] = at(0, 262 - u * 44, 118); if (!light) { dot(g, x, y, '#ffc94a', 3, 2); return; } const v = t / 5200 % 1, fx = 56 + Math.sin(v * 6.28) * 40, fy = 166 + Math.sin(v * 12.5) * 8, l = Math.cos(v * 6.28) < 0; dot(g, fx, fy, '#f08a3c', 7, 4); dot(g, l ? fx + 7 : fx - 2, fy - 1, '#f08a3c', 2, 6); dot(g, l ? fx + 1 : fx + 5, fy + 1, '#2b2145', 1); },
  satellite(g, t) { if (!light) return; const [x, y] = at(8, 240, 176), n = t / 400 % 4 | 0; g.strokeStyle = '#6a4fc0'; for (let k = 1; k <= n; k++) { g.beginPath(); g.arc(x + .5, y + .5, k * 5, -2.4, -.75); g.stroke(); } },
  monkey(g, t) { if (!light) return; const [x, y] = at(34, 188, 72); dot(g, x + 8, y - 12, '#2b2145', 17, 13); dot(g, x + 9, y - 11, '#fff', 15, 11); for (let k = 0; k < 3; k++) dot(g, x + 11 + k * 4, y - 6 - ((t / 250 | 0) % 3 === k ? 2 : 0), '#6a4fc0', 3); },
  tetris(g, t) { if (!light) return; const [x, y] = at(108, 250, 20); [['#f5a3c0', 0], ['#4fc4e0', 700], ['#ffc23a', 1400]].forEach(([c, o], k) => { const u = (t + o) % 2100 / 2100; if (u < .8) dot(g, x + 7 + k * 5, y - 24 + u * 26, c, 4); }); },
  'ui-paws'(g, t) { if (light) sparkle(g, 247, 131, t); }, 'ui-unicorn'(g, t) { if (light) sparkle(g, 277, 109, t + 600); },
  'ui-cards'(g, t) { if (!light) return; const n = (t / 500 | 0) % 6, i = n % 3, j = n / 3 | 0, [x, y] = at(312, 0, 142); dot(g, x - 14 + i * 11, y - 12 + j * 11 + i * 5, '#fff', 7); dot(g, x - 12 + i * 11, y - 10 + j * 11 + i * 5, '#f08a3c', 3); },
  'ui-trends'(g, t) { if (!light) return; const [x, y] = at(312, 0, 102); [6, 10, 8, 15, 19].forEach((h, i) => { const u = Math.min(1, Math.max(0, t % 4000 / 350 - i)); dot(g, x - 14 + i * 6, y + 12 - h + (i * 3 - 7), '#fff', 4, h * (1 - u)); }); },
  cat(g, t) { if (!light || purr > t) { const [x, y] = at(30, 238, 44); if (purr > t) { heart(g, x + 8, y - (t / 90 % 9)); } else zz(g, x + 14, y + 4, t); } }
};
function sparkle(g, a, z, t) { const k = t / 300 % 4 | 0, [x, y] = at(a, 0, z); if (k < 2) { dot(g, x - 1, y - k - 1, '#ffc23a', 2, 4 + k * 2); dot(g, x - k - 2, y, '#ffc23a', 4 + k * 2, 2); } }
function heart(g, x, y) { dot(g, x, y, '#e8546a', 3); dot(g, x + 4, y, '#e8546a', 3); dot(g, x, y + 2, '#e8546a', 7, 2); dot(g, x + 1, y + 4, '#e8546a', 5, 1); dot(g, x + 3, y + 5, '#e8546a', 1); }
function zz(g, x, y, t) { const c = light ? '#2b2145' : '#f4ecff', k = t / 700 % 3 | 0; for (let i = 0; i <= k; i++) { const s = 3 + i, px = x + i * 6, py = y - i * 7; dot(g, px, py, c, s, 1); dot(g, px, py + s, c, s, 1); for (let j = 0; j < s; j++) dot(g, px + s - 1 - j, py + j, c, 1); } }

// ---------- drawing
const edge = {};
function outline(n) {   // a flat colour copy of the picture, drawn around it when it is in reach
  const k = n + light; if (edge[k]) return edge[k];
  const s = art[+light][n], c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d');
  g.drawImage(s.pic, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = light ? '#6a4fc0' : '#ffe08a'; g.fillRect(0, 0, s.w, s.h); return edge[k] = c;
}
function drawOne(g, n, t) {
  const s = art[+light][n], [dx, dy] = light && !still && MOVES[n] ? MOVES[n](t) : [0, 0], focus = hover || near;
  if (focus && THINGS[n] && keyOf(n) === keyOf(focus)) { const o = outline(n); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(o, s.x + dx + i, s.y + dy + j); }
  g.drawImage(s.pic, s.x + dx, s.y + dy);
  if (EFFECTS[n]) { g.save(); EFFECTS[n](g, still ? 450 : t); g.restore(); }
}
function drawHero(g, t) {
  let [x, y] = at(me.a, me.b), f = 0;
  if (me.pose === 'work') { [x, y] = at(74, 132); y -= 10 - (still ? 0 : (t / 300 & 1)); f = 8; }
  else if (me.pose === 'nap') { [x, y] = at(34, 268); y += 2; f = 9; }
  else if (me.pose === 'read') f = 10;
  else f = (me.dir === 'back' ? 4 : 0) + (me.moving ? me.step / 7 % 4 | 0 : 0);
  x = Math.round(x); y = Math.round(y);
  const flip = me.pose === 'work' || (!me.pose && me.flip);
  g.save(); g.translate(x, y - FOOT); if (flip) g.scale(-1, 1); g.drawImage(hero[+light], f * FW, 0, FW, FH, -32, 0, FW, FH); g.restore();
  if (me.pose === 'nap') zz(g, x + 20, y - 88, t);
  if (bang > t) { dot(g, x - 6, y - 118, '#2b2145', 12, 19); dot(g, x - 5, y - 117, '#fff', 10, 17); dot(g, x - 1, y - 114, '#e8546a', 3, 7); dot(g, x - 1, y - 105, '#e8546a', 3); }
}
function scene(g, t) {
  for (const n of order) if (!onFloor.has(n)) { if (n === 'vines') continue; drawOne(g, n, t); if (n === 'cat' && me.pose === 'nap') drawHero(g, t); }
  const inFront = f => me.a >= f.box[1] || me.b >= f.box[3];
  for (const f of FLOOR) if (me.pose === 'nap' || (me.pose === 'work' ? !f.parts.includes('chair') : inFront(f))) f.parts.forEach(n => drawOne(g, n, t));
  if (me.pose === 'work') { drawOne(g, 'chair', t); drawHero(g, t); drawOne(g, 'chair-back', t); }
  else if (me.pose !== 'nap') { drawHero(g, t); for (const f of FLOOR) if (!inFront(f)) f.parts.forEach(n => drawOne(g, n, t)); }
  drawOne(g, 'vines', t);
}
function render(t) {
  ctx.imageSmoothingEnabled = false;
  if (!sweep) return scene(ctx, t);
  const u = (t - sweep.t) / 800;   // the new light grows as a circle from Thao, as in the reference video
  if (u >= 1) { sweep = null; return scene(ctx, t); }
  light = !light; scene(ctx, t); light = !light;
  ctx.save(); ctx.beginPath(); ctx.arc(sweep.x, sweep.y, 8 + u * u * 680, 0, 7); ctx.clip(); scene(ctx, t); ctx.restore();
}

// ---------- walking
const STEP = 4;
function route2(a, b) {   // shortest walk on a coarse grid
  const N = 90, id = (i, j) => i * N + j, s = [Math.round(me.a / STEP), Math.round(me.b / STEP)], ok = (i, j) => free(i * STEP, j * STEP);
  const from = new Map([[id(...s), null]]), q = [s]; let best = s, bd = 1e9;
  for (let k = 0; k < q.length; k++) {
    const [i, j] = q[k], d = Math.hypot(i * STEP - a, j * STEP - b); if (d < bd) { bd = d; best = q[k]; }
    if (d < STEP * .8) break;
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const n = [i + x, j + y]; if (!ok(...n) || (x && y && (!ok(i + x, j) || !ok(i, j + y))) || from.has(id(...n))) continue;
      from.set(id(...n), q[k]); q.push(n);
    }
  }
  const path = []; for (let c = best; c; c = from.get(id(...c))) path.unshift([c[0] * STEP, c[1] * STEP]); path.shift(); return path;
}
function stand() { if (!me.pose) return; if (me.pose === 'work') [me.a, me.b] = [62, 162]; if (me.pose === 'nap') [me.a, me.b] = [64, 262]; me.pose = ''; }
function face(da, db) { const sx = da - db, sy = da + db; if (Math.abs(sy) > .01) me.dir = sy < 0 ? 'back' : 'front'; if (Math.abs(sx) > .01) me.flip = sx < 0; }
function walk(dt) {
  let da = 0, db = 0; const v = 92 * dt;
  const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (x || y) { stand(); me.path = []; me.then = null; const l = Math.hypot(x, y); da = (x + y * 1.4) / l * v * .75; db = (y * 1.4 - x) / l * v * .75; }
  else if (me.path.length) { const [a, b] = me.path[0], d = Math.hypot(a - me.a, b - me.b); if (d <= v) { [me.a, me.b] = me.path.shift(); if (!me.path.length) arrive(); me.moving = true; me.step++; return; } da = (a - me.a) / d * v; db = (b - me.b) / d * v; }
  me.moving = !!(da || db); if (!me.moving) { me.step = 0; return; }
  face(da, db); me.step++;
  if (me.path.length) { me.a += da; me.b += db; }
  else { if (free(me.a + da, me.b)) me.a += da; if (free(me.a, me.b + db)) me.b += db; }
}
function arrive() { const f = me.then; me.then = null; if (f) f(); }
function goTo(n) {
  const th = THINGS[n], done = () => { me.dir = me.b > 200 && n !== 'reef' && n !== 'satellite' ? 'front' : 'back'; me.flip = me.a < 66; use(n); };
  stand(); me.path = route2(...th.stand); me.then = done; hover = null; if (!me.path.length || still) { if (me.path.length) [me.a, me.b] = me.path.pop(); me.path = []; arrive(); }
}
function use(n) {
  const th = THINGS[n], t = performance.now();
  if (th.act === 'light') setLight(!light);
  else if (th.act === 'work') { me.pose = 'work'; closePanel(); }
  else if (th.act === 'nap') { me.pose = 'nap'; closePanel(); if (!light) setTimeout(() => me.pose === 'nap' && setLight(true), still ? 0 : 900); }
  else if (th.act === 'cat') purr = t + 2200;
  else { if (th.read) { me.pose = 'read'; } show(th.open); }
  follow();
}
function findNear() {
  if (me.pose || me.path.length) return null; let best = null, bd = 26;
  for (const n in THINGS) { const [a, b] = THINGS[n].stand, d = Math.hypot(a - me.a, b - me.b); if (d < bd) { bd = d; best = n; } } return best;
}

// ---------- light and dark
function paintUI() { document.body.dataset.light = +light; $('light').textContent = light ? 'Lights off' : 'Lights on'; $('light').setAttribute('aria-pressed', light); }
function setLight(v) {
  if (v === light) return; light = v; const t = performance.now();
  if (!still) { let [x, y] = at(me.a, me.b, 40); if (me.pose === 'nap') [x, y] = at(34, 268, 40); sweep = { t, x, y }; }
  if (!light) { if (me.pose === 'nap') stand(); bang = t + 1500; }
  try { localStorage.setItem('lab-light', +light); } catch {} paintUI();
}

// ---------- panel
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const btn = (text, f) => { const b = el('button', text); b.type = 'button'; b.onclick = f; return b; };
const link = (text, href) => { const a = el('a', text, 'btn'); a.href = encodeURI(href); a.target = '_blank'; a.rel = 'noopener'; return a; };
const bullets = arr => { const u = el('ul'); arr.forEach(x => u.append(el('li', x))); return u; };
const setHash = h => { try { if (location.hash !== h) history.replaceState(null, '', h || location.pathname + location.search); } catch {} };
function show(id) {
  if (panel.hidden) back = document.activeElement; open = id; panel.replaceChildren(); panel.hidden = false; panel.scrollTop = 0;
  const bar = el('div', '', 'bar'), left = el('span'), h = el('h2', id === 'projects' ? 'All projects' : titleOf(id)); h.id = 'ptitle'; h.tabIndex = -1;
  const p = byId[id], i = PROJECTS.indexOf(p);
  if (p) left.append(btn('Previous', () => show(PROJECTS[(i + PROJECTS.length - 1) % PROJECTS.length].id)), btn('Next', () => show(PROJECTS[(i + 1) % PROJECTS.length].id)));
  bar.append(left, btn('Close', closePanel)); panel.append(bar, h);
  if (id === 'projects') {
    GROUPS.forEach((name, k) => { panel.append(el('h3', name)); const u = el('ul', '', 'list'); PROJECTS.filter(q => q.group === k).forEach(q => { const li = el('li'), b = btn('', () => show(q.id)); b.append(el('b', q.name), el('span', q.sub)); li.append(b); u.append(li); }); panel.append(u); });
    panel.append(el('h3', 'More')); const u = el('ul', '', 'list'); [['about', 'About Thao'], ['education', 'Education'], ['experience', 'Experience'], ['skills', 'Courses and skills'], ['contact', 'Contact']].forEach(([k, s]) => { const li = el('li'); li.append(btn(s, () => show(k))); u.append(li); }); panel.append(u);
  } else if (p) {
    panel.append(el('p', p.sub)); if (p.when) panel.append(el('p', p.when, 'soft')); if (p.award) panel.append(el('p', p.award, 'award'));
    if (p.big) { const b = el('p', '', 'big'); b.append(el('b', p.big[0]), el('span', p.big[1])); panel.append(b); }
    panel.append(bullets(p.points), el('h3', 'Built with'), el('p', p.tech.join(', ')));
    if (p.photo) { const im = el('img'); im.src = p.photo; im.alt = p.name; panel.append(im); }
    if (p.video) { const v = el('video'); v.src = p.video; v.controls = true; panel.append(v); }
    if (p.link || p.report || p.videoDoc || p.docs) { const l = el('div', '', 'links'); if (p.link) l.append(link('Open the site', p.link)); if (p.report) l.append(link('Project report', p.report)); if (p.videoDoc) l.append(link('Educational video (PDF)', p.videoDoc)); (p.docs || []).forEach(d => l.append(link(d.label, d.href))); panel.append(l); }
  } else {
    const g = PAGES[id]; panel.append(el('p', g.sub, 'soft')); g.blocks.forEach(([t, a]) => { if (t) panel.append(el('h3', t)); if (a.length > 1) panel.append(bullets(a)); else panel.append(el('p', a[0])); });
    if (id === 'contact' || id === 'about') { const l = el('div', '', 'links'); l.append(link(PROFILE.email, 'mailto:' + PROFILE.email), link('GitHub: ThaoPPhan', PROFILE.github), link('LinkedIn: thaophan378', PROFILE.linkedin), link('Resume', PROFILE.resume)); panel.append(l); }
  }
  h.focus({ preventScroll: true }); setHash('#' + id);
}
function closePanel() { if (panel.hidden) return; panel.hidden = true; open = null; if (me.pose === 'read') me.pose = ''; setHash(''); (back && back.isConnected && back !== document.body ? back : canvas).focus({ preventScroll: true }); }
function route() { const id = location.hash.slice(1); if (id === 'projects' || byId[id] || PAGES[id]) { if (id !== open) show(id); } }

// ---------- input
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { closePanel(); return; }
  if (!ready || e.ctrlKey || e.metaKey || e.altKey || panel.contains(document.activeElement)) return;
  if (KEYS[e.code]) { keys[KEYS[e.code]] = true; e.preventDefault(); }
  else if (e.code === 'KeyE' || (e.key === 'Enter' && document.activeElement === canvas)) { e.preventDefault(); if (near) goTo(near); else if (me.pose) stand(); }
});
addEventListener('keyup', e => { if (KEYS[e.code]) keys[KEYS[e.code]] = false; });
addEventListener('blur', () => { keys = {}; });
const spot = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width | 0, (e.clientY - r.top) * H / r.height | 0]; };
function hit(x, y, slack = 0) {
  for (let k = order.length - 1; k >= 0; k--) { const n = order[k], s = box[n]; if (n === 'vines' || n === 'room') continue;
    if (x < s.x - slack || y < s.y - slack || x >= s.x + s.w + slack || y >= s.y + s.h + slack) continue;
    if (slack ? !THINGS[n] : mask[n] && !mask[n][y * W + x]) continue; return THINGS[n] ? n : slack ? null : 'solid'; } return null;
}
const pick = (x, y, slack) => { let n = hit(x, y); if ((!n || n === 'solid') && slack) n = hit(x, y, slack) || n; return n === 'solid' ? null : n; };
canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !ready) return; hover = pick(...spot(e), 2); canvas.style.cursor = hover ? 'pointer' : 'default'; });
canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('click', e => {
  if (!ready) return; const [x, y] = spot(e), n = pick(x, y, e.pointerType === 'touch' ? 5 : 2); canvas.focus({ preventScroll: true });
  if (n) return goTo(n);
  const s = x - 300, d = (y - 150) * 2; stand(); me.path = route2((d + s) / 2, (d - s) / 2); me.then = null;
});
$('light').onclick = () => ready && setLight(!light); $('all').onclick = () => show('projects'); $('contact').onclick = () => show('contact'); $('who').onclick = () => show('about');
addEventListener('hashchange', route);

// ---------- fitting the screen
function fit() {
  const w = view.clientWidth, h = view.clientHeight, whole = Math.min(w / W, h / H), s = w < 700 && h > w * .8 ? Math.min(h / H, 1.6) : whole;
  canvas.style.width = Math.floor(W * s) + 'px'; canvas.style.height = Math.floor(H * s) + 'px';
}
function follow(now) { const r = canvas.clientWidth / W; if (canvas.clientWidth <= view.clientWidth) return; const x = at(me.a, me.b)[0] * r - view.clientWidth / 2; view.scrollLeft += now ? x - view.scrollLeft : (x - view.scrollLeft) * .12; }
addEventListener('resize', () => { fit(); follow(true); });
let said = '';
function say() {
  const f = hover || near, touch = matchMedia('(pointer:coarse)').matches;
  const s = f ? (hover || touch ? labelOf(f) : `Press E: ${labelOf(f)}`) : me.pose === 'work' ? 'Working at the desk. Walk away any time.' : me.pose === 'nap' ? 'Napping. The lab wakes up while Thao dreams.' : touch ? 'Tap the floor to walk, or tap an object to open it. Swipe to look around.' : 'Walk with the arrow keys or WASD, or click any object to open it.';
  if (s !== said) hint.textContent = said = s;
}
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  hint.hidden = !panel.hidden; walk(dt); if (me.moving) follow(); near = panel.hidden ? findNear() : null; say(); render(t); requestAnimationFrame(frame);
}
if (navigator.webdriver) window.lab = { me, goTo, setLight, free, route2, hit };
start().catch(e => { hint.textContent = 'A picture did not load (' + e.message + '). Use All projects to read everything.'; });
}
