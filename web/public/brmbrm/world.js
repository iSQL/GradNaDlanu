// Builds the static 3D world and collision data from window.MAP.
// Metres; x east, y up, z south. Heading 0 = north, clockwise.
// Terrain and roads reach well past the village; the village itself is drawn by details.js. Trees are generated around the viewer.
'use strict';
window.World = (() => {
const T = THREE, M = window.MAP;
const col = h => new T.Color(h).convertSRGBToLinear();
const pts = (a, k = .1) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] * k, a[i + 1] * k]); return o; };
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = a => a[Math.floor(rnd() * a.length)];

/* ---------- collision: wall segments in a 10 m hash grid ---------- */
const grid = new Map(), segs = [], CELL = 10, key = (i, j) => (i + 5000) * 10000 + j + 5000;
function addSeg(ax, az, bx, bz, r = 0) {
  const id = segs.push([ax, az, bx, bz, r]) - 1;
  for (let i = Math.floor((Math.min(ax, bx) - 1) / CELL); i <= Math.floor((Math.max(ax, bx) + 1) / CELL); i++)
    for (let j = Math.floor((Math.min(az, bz) - 1) / CELL); j <= Math.floor((Math.max(az, bz) + 1) / CELL); j++) { const k = key(i, j); grid.has(k) ? grid.get(k).push(id) : grid.set(k, [id]); }
}
function nearSeg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return [ax + dx * t, az + dz * t, t]; }
// Push a circle out of every wall it touches. Returns the correction vector.
function resolve(x, z, r) {
  let ox = x, oz = z;
  for (let it = 0; it < 3; it++) { let hit = false; const seen = new Set();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const id of grid.get(key(i, j)) || []) {
      if (seen.has(id)) continue; seen.add(id); const s = segs[id], [px, pz] = nearSeg(x, z, s[0], s[1], s[2], s[3]), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), R = r + s[4];
      if (d < R && d > 1e-6) { x = px + dx / d * R; z = pz + dz / d * R; hit = true; } }
    if (!hit) break; }
  return [x - ox, z - oz];
}
// Fraction of the way from a to b before a wall blocks the view (1 = clear).
function sight(ax, az, bx, bz) { let best = 1; const rx = bx - ax, rz = bz - az, seen = new Set(), n = Math.ceil(Math.hypot(rx, rz) / 4);
  for (let q = 0; q <= n; q++) for (const id of grid.get(key(Math.floor((ax + rx * q / n) / CELL), Math.floor((az + rz * q / n) / CELL))) || []) { if (seen.has(id)) continue; seen.add(id);
    const s = segs[id]; if (s[4] || s.low) continue; const sx = s[2] - s[0], sz = s[3] - s[1], d = rx * sz - rz * sx; if (Math.abs(d) < 1e-9) continue;
    const t = ((s[0] - ax) * sz - (s[1] - az) * sx) / d, u = ((s[0] - ax) * rz - (s[1] - az) * rx) / d; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; }
  return best; }

/* ---------- geometry buffers ---------- */
class Buf { constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  v(x, y, z, n, c, u, w) { this.p.push(x, y, z); this.n.push(n[0], n[1], n[2]); this.c.push(c.r, c.g, c.b); this.u.push(u, w); }
  tri(a, b, d, n, c, ua, ub, ud) { this.v(...a, n, c, ...ua); this.v(...b, n, c, ...ub); this.v(...d, n, c, ...ud); }
  // horizontal triangle, wound to face up (or down)
  flat(a, b, d, y, c, up = 1, s = .125) { if (((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1])) * up < 0) [b, d] = [d, b]; const n = [0, up, 0]; for (const q of [a, b, d]) this.v(q[0], y, q[1], n, c, q[0] * s, q[1] * s); }
  poly(p, holes, y, c, up = 1) { const all = p.concat(...holes); for (const f of T.ShapeUtils.triangulateShape(p.map(q => new T.Vector2(...q)), holes.map(h => h.map(q => new T.Vector2(...q))))) this.flat(all[f[0]], all[f[1]], all[f[2]], y, c, up); }
  // free triangle with computed normal, flipped to point upwards
  slope(a, b, d, c) { let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[1] < 0) { [b, d] = [d, b]; n = n.map(q => -q); } const l = Math.hypot(...n) || 1; n = n.map(q => q / l); this.tri(a, b, d, n, c, [a[0] / 4, a[2] / 4 + a[1] / 4], [b[0] / 4, b[2] / 4 + b[1] / 4], [d[0] / 4, d[2] / 4 + d[1] / 4]); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); return g; } }

/* ---------- painted textures ---------- */
function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function tex(c, srgb = true) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }
const noise = tex(canvas(256, 256, (g, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 205 + rnd() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},.55)`; const s = 1 + rnd() * 2.4; g.fillRect(rnd() * w, rnd() * h, s, s); } }));
// 8x8 cells, one cell = one window bay by one storey. Column 0's left strip stays blank wall.
function facade(kind) { const N = 8, S = 128, lit = document.createElement('canvas'); lit.width = lit.height = N * S; const e = lit.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, N * S, N * S);
  const base = canvas(N * S, N * S, g => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, N * S, N * S);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(90,80,70,${rnd() * .06})`; g.fillRect(rnd() * N * S, rnd() * N * S, 3, 5); }
    for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const x = q * S, y = r * S, on = rnd() < .42, glow = pick(['#ffd9a0', '#ffc987', '#fff0d0', '#e8efff']);
      const pane = (a, b, w, h, frame = '#e9e9e6') => { g.fillStyle = 'rgba(40,36,32,.28)'; g.fillRect(x + a - 5, y + b - 4, w + 10, h + 11); g.fillStyle = frame; g.fillRect(x + a - 3, y + b - 3, w + 6, h + 6);
        const l = g.createLinearGradient(0, y + b, 0, y + b + h); l.addColorStop(0, '#7f97a8'); l.addColorStop(.5, '#4a5d6b'); l.addColorStop(1, '#33424d'); g.fillStyle = l; g.fillRect(x + a, y + b, w, h);
        if (rnd() < .45) { g.fillStyle = pick(['#d8d2c4', '#cfc6b3', '#e4e2dc', '#b9a98f']); g.fillRect(x + a, y + b, w, h * (.2 + rnd() * .55)); }
        g.fillStyle = frame; g.fillRect(x + a + w / 2 - 2, y + b, 4, h); if (on) { e.fillStyle = glow; e.globalAlpha = .55 + rnd() * .45; e.fillRect(x + a, y + b, w, h); e.globalAlpha = 1; } };
      if (kind === 'flat') { g.fillStyle = 'rgba(70,62,54,.22)'; g.fillRect(x, y + S - 7, S, 7);
        if (q % 4 === 2) { g.fillStyle = '#5d5a56'; g.fillRect(x + 6, y + 10, S - 12, S - 18); pane(22, 22, 84, 78); g.fillStyle = pick(['#c9c3b8', '#bdb6aa', '#d6d1c7']); g.fillRect(x + 4, y + 74, S - 8, 44); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 4, y + 114, S - 8, 5); }
        else pane(28, 30, 72, 62); }
      if (kind === 'house') pane(36, 34, 56, 60, '#f7f4ee');
      if (kind === 'shop') { g.fillStyle = '#4a4744'; g.fillRect(x, y + 4, S, S - 4); pane(8, 34, S - 16, S - 46, '#2f3133'); g.fillStyle = pick(['#a8322b', '#23508c', '#2f6b48', '#d1a23a', '#5b5f66', '#ded9cf']); g.fillRect(x, y + 6, S, 22); }
      if (kind === 'works') { for (let k = 0; k < S; k += 8) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x + k, y, 3, S); } if (r % 2 === 0) pane(14, 26, 100, 34, '#8d9296'); } } });
  // blank strip used by short walls
  const g = base.getContext('2d'); g.fillStyle = '#efece7'; g.fillRect(0, 0, 14, N * S); return new T.MeshLambertMaterial({ map: tex(base), emissiveMap: tex(lit), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true }); }


/* ---------- terrain grids ---------- */
const Q = window.GRID, ES = 40, CS = 10; let elev, cover, blocked;
const inflate = async s => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
async function load() { const d = new Int16Array((await inflate(Q.elev)).buffer); cover = await inflate(Q.cover); elev = new Float32Array(d.length); for (let j = 0; j < Q.eh; j++) for (let i = 0, v = 0; i < Q.ew; i++) { v += d[j * Q.ew + i]; elev[j * Q.ew + i] = v / 10; } blocked = new Uint8Array(cover.length); Q.elev = Q.cover = null; }
// Height on the drawn surface: same triangle split as the terrain mesh.
function height(x, z) { const u = Math.max(0, Math.min(Q.ew - 1.001, (x - Q.x0) / ES)), v = Math.max(0, Math.min(Q.eh - 1.001, (z - Q.z0) / ES)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * Q.ew + i, h00 = elev[k], h10 = elev[k + 1], h01 = elev[k + Q.ew], h11 = elev[k + Q.ew + 1]; return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b); }
const cidx = (x, z) => { const i = Math.floor((x - Q.x0) / CS), j = Math.floor((z - Q.z0) / CS); return i < 0 || j < 0 || i >= Q.cw || j >= Q.ch ? -1 : j * Q.cw + i; };
const coverAt = (x, z) => { const k = cidx(x, z); return k < 0 ? 2 : cover[k]; };

/* ---------- way index: road segments in 100 m cells ---------- */
const ways = M.ways.map((w, i) => ({ ...w, i, p: pts(w.p) })), WC = 100, wgrid = new Map(), bgrid = new Map(), wkey = (i, j) => (i + 500) * 1000 + j + 500;
// Round the corners between mapped points; junctions stay exactly where they are mapped.
{ const uses = new Map(), k = q => Math.round(q[0] * 5) + ',' + Math.round(q[1] * 5); for (const w of ways) for (const q of w.p) uses.set(k(q), (uses.get(k(q)) || 0) + 1);
  for (const w of ways) w.p = w.p.flatMap((b, i, p) => { if (!i || i === p.length - 1 || uses.get(k(b)) > 1) return [b]; const a = p[i - 1], c = p[i + 1], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]); if (la < 3 || lc < 3) return [b]; const d = Math.min(la, lc, 24) * .45, s = [b[0] + (a[0] - b[0]) * d / la, b[1] + (a[1] - b[1]) * d / la], e = [b[0] + (c[0] - b[0]) * d / lc, b[1] + (c[1] - b[1]) * d / lc]; if (Math.abs((b[0] - s[0]) * (e[1] - b[1]) - (b[1] - s[1]) * (e[0] - b[0])) < .05 * d * d) return [b]; return [0, .25, .5, .75, 1].map(t => [0, 1].map(j => (1 - t) ** 2 * s[j] + 2 * t * (1 - t) * b[j] + t * t * e[j])); }); }
const add = (g, x0, z0, x1, z1, v) => { for (let i = Math.floor(Math.min(x0, x1) / WC); i <= Math.floor(Math.max(x0, x1) / WC); i++) for (let j = Math.floor(Math.min(z0, z1) / WC); j <= Math.floor(Math.max(z0, z1) / WC); j++) { const k = wkey(i, j); g.has(k) ? g.get(k).push(v) : g.set(k, [v]); } };
for (const w of ways) for (let i = 1; i < w.p.length; i++) add(wgrid, ...w.p[i - 1], ...w.p[i], [w, i]);
function around(g, x, z, r) { const o = new Set(); for (let i = Math.floor((x - r) / WC); i <= Math.floor((x + r) / WC); i++) for (let j = Math.floor((z - r) / WC); j <= Math.floor((z + r) / WC); j++) for (const v of g.get(wkey(i, j)) || []) o.add(v); return o; }
function nearestWay(x, z, ok = () => true, reach = 300) { for (let r = 60; ; r = Math.min(r * 2.5, reach)) { let b = null; for (const [w, i] of around(wgrid, x, z, r)) { if (!ok(w)) continue; const a = w.p[i - 1], c = w.p[i], q = nearSeg(x, z, a[0], a[1], c[0], c[1]), d = Math.hypot(q[0] - x, q[1] - z); if (!b || d < b.d) b = { d, w, x: q[0], z: q[1], h: Math.atan2(c[0] - a[0], -(c[1] - a[1])) }; } if ((b && b.d <= r) || r >= reach) return b; } }

const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const EDGE = 1500, border = [...Array(72)].map((_, i) => [Math.cos(i / 36 * Math.PI) * EDGE, Math.sin(i / 36 * Math.PI) * EDGE]), sets = M.sets.map(s => ({ n: s.n, p: pts(s.p, 1) }));
const buildings = []; // { p, box, h, y }
const solidAt = (x, z) => { for (const b of bgrid.get(wkey(Math.floor(x / WC), Math.floor(z / WC))) || []) if (x > b.box[0] && x < b.box[2] && z > b.box[1] && z < b.box[3] && inPoly(x, z, b.p)) return b; return null; };

/* ---------- field pattern, drawn per pixel ---------- */
const FIELD = `
float h2(vec2 p){ p=mod(floor(p+.5),289.); float a=mod((34.*p.x+1.)*p.x,289.)+p.y; return mod((34.*a+1.)*a,289.)/289.; }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }
vec3 fields(vec2 p,float dist){ vec2 g=p/430.,c=floor(g),id=c; float m1=9.; for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){ vec2 q=c+vec2(float(i),float(j)); vec2 o=q+.15+.7*vec2(h2(q),h2(q+17.))-g; float d=dot(o,o); if(d<m1){m1=d;id=q;} }
 float a=(h2(id+3.)-.5)*1.3+.15; if(h2(id+5.)>.6)a+=1.57; vec2 u=vec2(cos(a)*p.x+sin(a)*p.y,-sin(a)*p.x+cos(a)*p.y); float w=16.+34.*h2(id+9.),len=170.+190.*h2(id+11.);
 float s=floor(u.x/w),t=floor(u.y/len+h2(vec2(s,id.x))*.4); float k=h2(vec2(s*1.7+id.x*31.,t*3.1+id.y*17.)); vec3 col=k<.27?crop[0]:k<.5?crop[1]:k<.62?crop[2]:k<.78?crop[3]:k<.9?crop[4]:crop[5];
 col*=.9+.2*h2(vec2(s,t)+id); float near=1.-smoothstep(25.,140.,dist); float period=k<.27?.35:.75; col*=1.-near*.28*smoothstep(-.2,.8,sin(u.x*6.2832/period+vn(p*1.3)*1.1));
 float e=min(fract(u.x/w),1.-fract(u.x/w))*w; col=mix(col,crop[6],(1.-smoothstep(.3,.9,e))*(1.-smoothstep(120.,900.,dist))*.8); return col; }`;

function build(scene) {
  /* roads clear trees from the cells they cross; so do buildings */
  const stamp = (x, z, r) => { for (let a = -r; a <= r; a += Math.min(r, 8) || 1) for (let b = -r; b <= r; b += Math.min(r, 8) || 1) { const k = cidx(x + a, z + b); if (k >= 0) blocked[k] = 1; } };
  for (const w of ways) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6); for (let k = 0; k <= n; k++) stamp(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, w.s === 2 ? 3 : 5); }
  // mapped lakes and river polygons complete the satellite water
  for (const q of M.water) for (const o of q.p) { const p = pts(o, 1), hs = q.h.map(h => pts(h, 1)), xs = p.map(v => v[0]), zs = p.map(v => v[1]); for (let x = Math.max(Q.x0, Math.min(...xs)) + 2; x < Math.min(Q.x1, Math.max(...xs)); x += CS) for (let z = Math.max(Q.z0, Math.min(...zs)) + 2; z < Math.min(Q.z1, Math.max(...zs)); z += CS) if (inPoly(x, z, p) && !hs.some(h => inPoly(x, z, h))) cover[cidx(x, z)] = 6; }

  /* the detailed village: its yards are grass, its trees are placed, its houses are solid */
  const VL = window.VILLAGE; for (const a of [...VL.resi.map(p => pts(p, 1)), ...[...VL.cemetery, ...VL.churchyard, ...VL.pitches.map(q => q.p)].map(p => pts(p))]) { const xs = a.map(q => q[0]), zs = a.map(q => q[1]); for (let x = Math.min(...xs) - 5; x < Math.max(...xs) + 10; x += CS / 2) for (let z = Math.min(...zs) - 5; z < Math.max(...zs) + 10; z += CS / 2) if (inPoly(x, z, a)) { const k = cidx(x, z); if (cover[k] !== 6) cover[k] = 2; blocked[k] = 1; } }
  for (const h of VL.houses) { const p = pts(h.p), xs = p.map(q => q[0]), zs = p.map(q => q[1]), rec = { p, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], a: h.a || '', n: h.n, id: h.id, t: h.t }; if (h.t !== 'mast') p.forEach((a, i) => addSeg(...a, ...p[(i + 1) % p.length])); buildings.push(rec); add(bgrid, ...rec.box, rec); stamp((rec.box[0] + rec.box[2]) / 2, (rec.box[1] + rec.box[3]) / 2, Math.min(14, Math.hypot(rec.box[2] - rec.box[0], rec.box[3] - rec.box[1]) / 2)); }
  /* ---------- terrain ---------- */
  const land = new Uint8Array(Q.cw * Q.ch * 4); for (let k = 0; k < cover.length; k++) { const c = cover[k]; land[k * 4] = c === 1 ? 255 : 0; land[k * 4 + 1] = c === 3 ? 255 : 0; land[k * 4 + 2] = c === 6 ? 255 : 0; land[k * 4 + 3] = c >= 4 && c < 6 ? 255 : 0; }
  const lt = new T.DataTexture(land, Q.cw, Q.ch, T.RGBAFormat); lt.magFilter = T.LinearFilter; lt.minFilter = T.LinearMipmapLinearFilter; lt.generateMipmaps = true; lt.anisotropy = 4; lt.needsUpdate = true;
  const U = { land: { value: lt }, eye: { value: new T.Vector2 }, now: { value: 0 }, crop: { value: ['#c4ae72', '#6f8c43', '#b5a04a', '#b5a278', '#846b53', '#869f58', '#788d51'].map(col) }, tone: { value: ['#8aa353', '#49652f', '#9a9a72', '#5b7f86'].map(col) } };
  const tm = new T.MeshLambertMaterial({ color: 0xffffff });
  tm.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float canopy; varying vec3 vP; varying float vC; uniform vec2 eye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat far_=smoothstep(520.,660.,distance(position.xz,eye)); transformed.y+=canopy*far_*10.; vP=transformed; vC=far_;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying float vC; uniform sampler2D land; uniform vec3 crop[7]; uniform vec3 tone[4]; uniform float now;' + FIELD).replace('#include <color_fragment>', `
      vec2 q=vP.xz; float dist=length(vViewPosition); vec2 wob=(vec2(vn(q*.07),vn(q*.07+40.))-.5)*9.*(1.-smoothstep(300.,1500.,dist)); vec4 L=texture2D(land,(q+wob-vec2(${Q.x0}.,${Q.z0}.))/vec2(${Q.cw * CS}.,${Q.ch * CS}.));
      float gn=vn(q*.9)*.5+vn(q*4.)*.3+vn(q*.05)*.6; vec3 c=tone[0]*(.72+.4*gn); if(L.g>.02)c=mix(c,fields(q,dist),smoothstep(.35,.65,L.g)); c=mix(c,tone[2]*mix(vec3(1.),tone[0]/tone[2],.45)*(.75+.35*gn),smoothstep(.4,.7,L.a)*.6);
      vec3 tr=tone[1]*mix(.75+.35*gn,.55+.75*vn(q*.09)*vn(q*.03+7.)+.3*vn(q*.2),smoothstep(300.,900.,dist)); c=mix(c,tr,smoothstep(.35,.65,L.r));
      float wt=smoothstep(.45,.55,L.b); c=mix(c,tone[3]*(.8+.35*vn(q*.35+vec2(now*.35,now*.2))),wt); diffuseColor.rgb*=c;`); };
  const N = 16, idx = []; const nv = N + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * nv + i, b = a + 1, c = a + nv, d = c + 1; idx.push(a, c, b, b, c, d); }
  const EW = Q.ew, eh = (i, j) => elev[Math.max(0, Math.min(Q.eh - 1, j)) * EW + Math.max(0, Math.min(EW - 1, i))], can = (i, j) => { let t = 0; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) if (coverAt(Q.x0 + i * ES + a * 10 + 5, Q.z0 + j * ES + b * 10 + 5) === 1) t++; return t / 16; };
  const canG = new Float32Array(Q.ew * Q.eh); for (let j = 0; j < Q.eh; j++) for (let i = 0; i < EW; i++) canG[j * EW + i] = can(i, j);
  for (let cj = 0; cj < Q.eh - 1; cj += N) for (let ci = 0; ci < EW - 1; ci += N) { const P = new Float32Array(nv * nv * 3), No = new Float32Array(nv * nv * 3), Ca = new Float32Array(nv * nv); let k = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nv; i++, k++) { const a = Math.min(EW - 1, ci + i), b = Math.min(Q.eh - 1, cj + j), n = [eh(a - 1, b) - eh(a + 1, b), 2 * ES, eh(a, b - 1) - eh(a, b + 1)], l = Math.hypot(...n); P.set([Q.x0 + a * ES, eh(a, b), Q.z0 + b * ES], k * 3); No.set(n.map(v => v / l), k * 3); Ca[k] = canG[b * EW + a]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(No, 3)); g.setAttribute('canopy', new T.BufferAttribute(Ca, 1)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 12; const m = new T.Mesh(g, tm); m.renderOrder = -5; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }

  /* ---------- roads and streams, draped, one mesh per 1280 m cell ---------- */
  const G = { verge: col('#9a9a70'), big: col('#55575a'), road: col('#626366'), gravel: col('#b3aa98'), dirt: col('#9c835f'), grass: col('#80924e'), line: col('#e6e4dc'), water: col('#5b8088') }, RC = 1280, cells = new Map();
  const layer = (x, z, l) => { const k = Math.floor(x / RC) + ',' + Math.floor(z / RC); if (!cells.has(k)) cells.set(k, [new Buf, new Buf, new Buf, new Buf, new Buf]); return cells.get(k)[l]; };
  const along = (p, st) => { const o = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st)); for (let k = 1; k <= n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return o; };
  const v3 = q => [q[0], height(q[0], q[1]) + .06, q[1]], UP = [0, 1, 0];
  const face = (B, a, b, c, col) => { if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; B.tri(v3(a), v3(b), v3(c), UP, col, [a[0] / 8, a[1] / 8], [b[0] / 8, b[1] / 8], [c[0] / 8, c[1] / 8]); };
  const strip = (p, o0, o1, c, l, cut) => { const n = p.length, S = p.map((b, i) => { const a = p[Math.max(0, i - 1)], d = p[Math.min(n - 1, i + 1)]; let u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]]; const lu = Math.hypot(...u), lv = Math.hypot(...v); u = lu ? [u[0] / lu, u[1] / lu] : lv ? [v[0] / lv, v[1] / lv] : [1, 0]; v = lv ? [v[0] / lv, v[1] / lv] : u; let mx = -(u[1] + v[1]), mz = u[0] + v[0]; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; const k = Math.min(1.8, 1 / Math.max(.3, mx * -u[1] + mz * u[0])); return [[b[0] + mx * k * o0, b[1] + mz * k * o0], [b[0] + mx * k * o1, b[1] + mz * k * o1]]; });
    for (let i = 1; i < n; i++) { if (cut && !cut(i)) continue; const B = layer(...p[i], l); face(B, S[i - 1][0], S[i - 1][1], S[i][1], c); face(B, S[i - 1][0], S[i][1], S[i][0], c); } };
  const cap = (q, r, c, l) => { const B = layer(...q, l); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832; face(B, q, [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r], [q[0] + Math.cos(b) * r, q[1] + Math.sin(b) * r], c); } };
  for (const s of M.streams) strip(along(pts(s.p, 1), 10), -s.w / 2, s.w / 2, G.water, 0);
  const rails = [];
  for (const w of ways) { const h = w.w / 2, main = w.h === 'secondary' || w.h === 'tertiary', c = w.s === 2 ? G.dirt : w.s === 1 ? G.gravel : main ? G.big : G.road, p = along(w.p, 8), l = main ? 3 : 2; w.fine = p;
    strip(p, -h - .7, h + .7, G.verge, 1); strip(p, -h, h, c, l); cap(p[0], h, c, l); cap(p.at(-1), h, c, l); if (w.s === 2) strip(p, -.35, .35, G.grass, l);
    if (main) { const q = along(w.p, 3); strip(q, -.07, .07, G.line, 4, i => i % 4 < 2); strip(p, h - .22, h - .1, G.line, 4); strip(p, -h + .1, -h + .22, G.line, 4); }
    if (w.b) for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .1) continue; const n = [-(b[1] - a[1]) / L * (h + .5), (b[0] - a[0]) / L * (h + .5)]; for (const g of [-1, 1]) { const a1 = [a[0] + n[0] * g, a[1] + n[1] * g], b1 = [b[0] + n[0] * g, b[1] + n[1] * g]; rails.push([a1, b1, L]); addSeg(...a1, ...b1); segs.at(-1).low = 1; } } }
  const rm = new T.MeshLambertMaterial({ vertexColors: true, map: noise, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -24 });
  for (const L of cells.values()) L.forEach((b, i) => { if (!b.p.length) return; const m = new T.Mesh(b.geo(), rm); m.renderOrder = -4 + i * .1; m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); });

  /* ---------- buildings, one mesh pair per 1280 m cell ---------- */
  const mats = { flat: facade('flat'), house: facade('house'), shop: facade('shop'), works: facade('works') }, roofM = new T.MeshLambertMaterial({ vertexColors: true, map: noise }), bc = new Map(), blocks = [];
  const wallTone = ['#efe6d2', '#e9d7b4', '#f3efe6', '#dcc7a2', '#e8cbb4', '#cfd8d2', '#ecdcc8', '#f0e2a8', '#d9d6cf', '#c98f6c'].map(col), brick = ['#b0694c', '#a86048', '#c08a68', '#b9b1a4', '#a39a8c'].map(col), tile = ['#a5533a', '#9a4a34', '#b2603f', '#8c4737', '#7a4636', '#a9694f'].map(col), metal = ['#a7a9aa', '#8f959a', '#9c6a55', '#b8b4aa'].map(col);
  const obb = p => { let b = null; p.forEach((a, i) => { const c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .5) return; const u = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) { const s = q[0] * u[0] + q[1] * u[1], t = -q[0] * u[1] + q[1] * u[0]; x0 = Math.min(x0, s); x1 = Math.max(x1, s); y0 = Math.min(y0, t); y1 = Math.max(y1, t); } const A = (x1 - x0) * (y1 - y0); if (!b || A < b.A) b = { A, q: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([s, t]) => [s * u[0] - t * u[1], s * u[1] + t * u[0]]) }; }); return b; };
  const list = [...M.named.map(b => ({ p: pts(b.p), l: b.l, k: b.k, a: b.a })), ...M.buildings.map(b => { const p = [[b[0] / 10, b[1] / 10]]; for (let i = 2; i < b.length; i += 2) p.push([(b[0] + b[i]) / 10, (b[1] + b[i + 1]) / 10]); return { p, l: 0, k: '', a: '' }; })];
  const holyAt = M.holy.map(h => ({ x: h[0], z: h[1], n: h[2] }));
  for (const b of list) { const p = b.p; let A = 0, cx = 0, cz = 0; p.forEach((q, i) => { const c = p[(i + 1) % p.length]; A += q[0] * c[1] - c[0] * q[1]; cx += q[0] / p.length; cz += q[1] / p.length; }); if (A < 0) { p.reverse(); A = -A; } A /= 2;
    const church = holyAt.find(h => Math.hypot(h.x - cx, h.z - cz) < 14 && A > 40), O = obb(p) || { A: A, q: p }, solidR = A / O.A > .7, big = /industrial|warehouse/.test(b.k) || (!b.k && A > 420), shed = !b.k && A < 45, kind = church ? 'house' : big ? 'works' : /school|public|apartments|hospital/.test(b.k) ? 'flat' : /retail|commercial/.test(b.k) ? 'shop' : 'house';
    const H = church ? 7 : b.l ? b.l * 3 : big ? 4.5 + rnd() * 2 : shed ? 2.3 : A < 75 ? 2.8 : rnd() < .33 ? 5.8 : 3.3, ys = p.map(q => height(...q)), lo = Math.min(...ys) - .4, base = Math.max(...ys), top = base + H, bare = (shed || (A < 75 && rnd() < .5)) && !b.k;
    const wall = (church ? col('#f1ece0') : pick(shed || bare ? brick : wallTone)).clone().multiplyScalar(.88 + rnd() * .14), rc = church ? col('#6f5a4c') : pick(big ? metal : shed && rnd() < .4 ? metal : tile), xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const rec = { p, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)], a: b.a }; buildings.push(rec); add(bgrid, ...rec.box, rec); stamp(cx, cz, Math.min(12, Math.sqrt(A) / 2 + 3));
    const k = Math.floor(cx / RC) + ',' + Math.floor(cz / RC); if (!bc.has(k)) bc.set(k, { flat: new Buf, house: new Buf, shop: new Buf, works: new Buf, roof: new Buf }); const S = bc.get(k), W_ = S[kind], R_ = S.roof;
    p.forEach((a, i) => { const c = p[(i + 1) % p.length], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < .05) return; addSeg(a[0], a[1], c[0], c[1]); const n = [dz / L, 0, -dx / L], bays = Math.round(L / 3.4), blank = L < 2.2 || shed || (bare && i % 2), o = Math.floor(rnd() * 8) / 8, v = Math.floor(rnd() * 8) / 8, u0 = blank ? .001 : o, u1 = blank ? .009 : o + bays / 8, vb = v - (base - lo) / 24, vt = v + Math.max(1, Math.round(H / 3)) / 8;
      if (base - lo > .5) { W_.tri([c[0], lo, c[1]], [a[0], lo, a[1]], [a[0], base, a[1]], n, wall, [.009, 0], [.001, 0], [.001, .1]); W_.tri([c[0], lo, c[1]], [a[0], base, a[1]], [c[0], base, c[1]], n, wall, [.009, 0], [.001, .1], [.009, .1]); } const y0 = base - lo > .5 ? base : lo;
      W_.tri([c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], top, a[1]], n, wall, [u1, v], [u0, v], [u0, vt]); W_.tri([c[0], y0, c[1]], [a[0], top, a[1]], [c[0], top, c[1]], n, wall, [u1, v], [u0, vt], [u1, vt]); });
    if (solidR) { const q0 = O.q, d = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]), t = d(q0[0], q0[1]) < d(q0[1], q0[2]) ? 0 : 1, eav = shed ? .15 : .45, m = [(q0[0][0] + q0[2][0]) / 2, (q0[0][1] + q0[2][1]) / 2], sw = d(q0[t], q0[t + 1]), ln = d(q0[t + 1], q0[(t + 2) % 4]), q = [0, 1, 2, 3].map(i => q0[(i + t) % 4]).map(v => [m[0] + (v[0] - m[0]) * (1 + 2 * eav / O.A ** .5), m[1] + (v[1] - m[1]) * (1 + 2 * eav / O.A ** .5)]), rise = Math.min(church ? 6 : 4.4, sw * (big ? .14 : church ? .5 : .32)), hip = !shed && !big && rnd() < .4 ? Math.min(.46, sw * .5 / ln) : 0;
      const m0 = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2], m1 = [(q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2], y = top - .05, r0 = [m0[0] + (m1[0] - m0[0]) * hip, y + rise, m0[1] + (m1[1] - m0[1]) * hip], r1 = [m1[0] + (m0[0] - m1[0]) * hip, y + rise, m1[1] + (m0[1] - m1[1]) * hip], e = q.map(v => [v[0], y, v[1]]);
      R_.slope(e[1], e[2], r1, rc); R_.slope(e[1], r1, r0, rc); R_.slope(e[3], e[0], r0, rc); R_.slope(e[3], r0, r1, rc);
      if (hip) { R_.slope(e[0], e[1], r0, rc); R_.slope(e[2], e[3], r1, rc); } else for (const [a, c, r, s] of [[e[0], e[1], r0, m0], [e[2], e[3], r1, m1]]) { let g = [s[0] - m[0], 0, s[1] - m[1]]; const l = Math.hypot(...g) || 1; g = g.map(v => v / l); const f = (c[2] - a[2]) * g[0] - (c[0] - a[0]) * g[2] > 0; R_.tri(...(f ? [c, a, r] : [a, c, r]), g, wall, [0, 0], [0, 0], [0, 0]); }
      if (!shed && !big && !church && rnd() < .7) { const c = [r0[0] * .65 + r1[0] * .35, r0[2] * .65 + r1[2] * .35]; blocks.push([c[0], y + rise - .1, c[1], .55, 1.3, .55, 0, '#8d5a45']); } }
    else R_.poly(p, [], top, rc);
    if (church) { const f = O.q, w0 = Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) < Math.hypot(f[1][0] - f[2][0], f[1][1] - f[2][1]) ? [f[0], f[1], f[2], f[3]] : [f[1], f[2], f[3], f[0]], e0 = [(w0[0][0] + w0[1][0]) / 2, (w0[0][1] + w0[1][1]) / 2], e1 = [(w0[2][0] + w0[3][0]) / 2, (w0[2][1] + w0[3][1]) / 2], west = e0[0] < e1[0] ? e0 : e1, o = west === e0 ? e1 : e0, l = Math.hypot(o[0] - west[0], o[1] - west[1]) || 1, x = west[0] + (o[0] - west[0]) / l * 2.2, z = west[1] + (o[1] - west[1]) / l * 2.2, a = -Math.atan2(o[1] - west[1], o[0] - west[0]); blocks.push([x, lo, z, 4, base - lo + 15, 4, a, '#f1ece0'], [x, base + 14.8, z, 4.5, .5, 4.5, a, '#cfc6b4']); const d = new T.Mesh(new T.LatheGeometry([[0, 5.2], [.12, 4.4], [.5, 3.6], [1.5, 2.6], [2, 1.5], [1.9, .5], [1.7, 0]].map(v => new T.Vector2(...v)), 16), new T.MeshLambertMaterial({ color: col('#4d6a62'), side: T.DoubleSide })); d.position.set(x, base + 15.2, z); d.castShadow = true; scene.add(d); blocks.push([x, base + 20.2, z, .12, 1.7, .12, a, '#d9b75a'], [x, base + 21.1, z, .12, .12, .9, a, '#d9b75a']); }
  }
  const shadowed = []; for (const [k, S] of bc) { const [i, j] = k.split(',').map(Number); for (const n in S) if (S[n].p.length) { const m = new T.Mesh(S[n].geo(), n === 'roof' ? roofM : mats[n]); m.receiveShadow = true; m.matrixAutoUpdate = false; m.cx = (i + .5) * RC; m.cz = (j + .5) * RC; shadowed.push(m); scene.add(m); } }

  /* ---------- small things ---------- */
  const O = new T.Object3D(), lam = (h, o = {}) => new T.MeshLambertMaterial({ color: col(h), ...o });
  const boxes = (l, sh = true) => { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), lam('#ffffff'), Math.max(1, l.length)); m.count = l.length; l.forEach((b, i) => { O.position.set(b[0], b[1], b[2]); O.rotation.set(0, b[6], 0); O.scale.set(b[3], b[4], b[5]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, col(b[7])); }); m.castShadow = sh; m.frustumCulled = false; scene.add(m); };
  for (const [a, b, L] of rails) { const y = (height(...a) + height(...b)) / 2; blocks.push([(a[0] + b[0]) / 2, y + .75, (a[1] + b[1]) / 2, L, .12, .1, -Math.atan2(b[1] - a[1], b[0] - a[0]), '#c9ccce'], [a[0], y - .5, a[1], .12, 1.4, .12, 0, '#c9ccce']); }
  boxes(blocks);
  // pylons and cables along mapped power lines
  const bars = [], leg = (x, y, z, a, b) => bars.push(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2]);
  for (const [x, z] of M.towers) { const y = height(x, z); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { leg(x, y, z, [i * 2.4, 0, j * 2.4], [i * .5, 20, j * .5]); leg(x, y, z, [i * .5, 20, j * .5], [0, 29, 0]); leg(x, y, z, [i * 2.4, 0, j * 2.4], [-j * 1.4, 10, i * 1.4]); leg(x, y, z, [i * 1.45, 10, j * 1.45], [-j * .5, 20, i * .5]); addSeg(x + i * 2.4, z + j * 2.4, x + i * 2.4, z + j * 2.4, .15); } for (const h of [20, 24]) { leg(x, y, z, [-4.5, h, 0], [4.5, h, 0]); leg(x, y, z, [0, h, -4.5], [0, h, 4.5]); } }
  for (const l of M.lines) { const p = pts(l, 1); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * 4, (b[0] - a[0]) / L * 4], ya = height(...a) + 20, yb = height(...b) + 20; for (const g of [-1, 0, 1]) { const pt = t => [a[0] + (b[0] - a[0]) * t + n[0] * g, ya + (yb - ya) * t + (g ? 0 : 4) - 4 * t * (1 - t) * Math.min(9, L * .03), a[1] + (b[1] - a[1]) * t + n[1] * g]; for (let k = 0; k < 8; k++) bars.push(...pt(k / 8), ...pt((k + 1) / 8)); } } }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(bars, 3)); scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#5a6064' })));

  /* ---------- trees: generated on a fixed jittered grid where the land cover says trees ---------- */
  const soft = g => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } return g; };
  const TC = 160, own = new Map(); for (const t of VL.trees) if (t[3] !== 2) { const k = Math.floor(t[0] / TC) * 100000 + Math.floor(t[1] / TC); own.has(k) ? own.get(k).push(t) : own.set(k, [t]); }
  const tcache = new Map(), rh = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function treesIn(ci, cj) { const k = ci * 100000 + cj; if (tcache.has(k)) return tcache.get(k); const o = [], n = 20, s = TC / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gi = ci * n + i, gj = cj * n + j, x = (gi + .1 + .8 * rh(gi, gj, 1)) * s, z = (gj + .1 + .8 * rh(gi, gj, 2)) * s, q = cidx(x, z); if (q < 0 || blocked[q]) continue; const c = cover[q], p = c === 1 ? .8 : c === 4 ? .1 : c === 2 ? .035 : c === 3 ? .002 : 0; if (rh(gi, gj, 3) < p) o.push([x, z, height(x, z) - .15, (c === 1 ? .95 : .65) + .65 * rh(gi, gj, 4), rh(gi, gj, 5)]); } for (const t of own.get(k) || []) o.push([t[0], t[1], height(t[0], t[1]) - .1, t[2], (Math.abs(t[0] * 7.13 + t[1] * 3.7)) % 1]); if (tcache.size > 260) tcache.delete(tcache.keys().next().value); tcache.set(k, o); return o; }
  const crownN = merge([[0, 0, 0, 1.9], [1.1, -.5, .5, 1.35], [-1, -.3, -.6, 1.45], [.1, 1.1, -.3, 1.3]].map(([x, y, z, r]) => new T.IcosahedronGeometry(r, 1).translate(x, y, z))), crownF = soft(new T.IcosahedronGeometry(2.35, 0).scale(1, 1.2, 1)).translate(0, .3, 0), NN = 1500, NF = 26000;
  const im = (g, m, n, sh) => { const i = new T.InstancedMesh(g, m, n); i.frustumCulled = false; i.castShadow = sh; i.count = 0; i.instanceMatrix.setUsage(T.DynamicDrawUsage); if (m.color.r > .99) i.setColorAt(0, col('#fff')); scene.add(i); return i; };
  const tn = im(crownN, lam('#ffffff'), NN, true), tf = im(crownF, lam('#ffffff'), NF, false), tk = im(new T.CylinderGeometry(.13, .24, 3.6, 6).translate(0, 1.8, 0), lam('#6b5744'), NN, true), greens = ['#5e7f3a', '#6b8940', '#4f7238', '#7c9346', '#56793c', '#47682f'].map(col); let tx = 1e9, tz = 1e9, close = [];
  function plant(x, z) { if (Math.hypot(x - tx, z - tz) < 25) return; tx = x; tz = z; let a = 0, f = 0; close = []; const R = 670, A = tn.instanceMatrix.array, F = tf.instanceMatrix.array, K = tk.instanceMatrix.array, ca = tn.instanceColor.array, cf = tf.instanceColor.array, set = (M_, i, t, y, sy) => { const c = Math.cos(t[4] * 9) * t[3], s = Math.sin(t[4] * 9) * t[3], o = i * 16; M_[o] = c; M_[o + 1] = 0; M_[o + 2] = -s; M_[o + 3] = 0; M_[o + 4] = 0; M_[o + 5] = t[3] * sy; M_[o + 6] = 0; M_[o + 7] = 0; M_[o + 8] = s; M_[o + 9] = 0; M_[o + 10] = c; M_[o + 11] = 0; M_[o + 12] = t[0]; M_[o + 13] = y; M_[o + 14] = t[1]; M_[o + 15] = 1; };
    for (let i = Math.floor((x - R) / TC); i <= Math.floor((x + R) / TC); i++) for (let j = Math.floor((z - R) / TC); j <= Math.floor((z + R) / TC); j++) { const dx = Math.max(i * TC - x, 0, x - (i + 1) * TC), dz = Math.max(j * TC - z, 0, z - (j + 1) * TC); if (dx * dx + dz * dz > R * R) continue; for (const t of treesIn(i, j)) { const d = Math.hypot(t[0] - x, t[1] - z), g = greens[Math.floor(t[4] * 6)], sy = .95 + t[4] * .45; if (d < 170 && a < NN) { set(A, a, t, t[2] + 4.9 * t[3], sy); set(K, a, t, t[2], 1); ca[a * 3] = g.r; ca[a * 3 + 1] = g.g; ca[a * 3 + 2] = g.b; a++; if (d < 60) close.push(t); } else if (d < R && f < NF) { set(F, f, t, t[2] + 4.7 * t[3], sy); cf[f * 3] = g.r * .92; cf[f * 3 + 1] = g.g * .92; cf[f * 3 + 2] = g.b * .92; f++; } } }
    for (const [m, n] of [[tn, a], [tk, a], [tf, f]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
  // InstancedMesh colours are sized on first use, so allocate them in full
  for (const [m, n] of [[tn, NN], [tf, NF]]) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  function trunks(o, r) { for (const t of close) { const dx = o.x - t[0], dz = o.z - t[1], R = r + .24 * t[3], d = Math.hypot(dx, dz); if (d < R && d > 1e-5) { o.x = t[0] + dx / d * R; o.z = t[1] + dz / d * R; } } }
  function follow(x, z, now) { U.eye.value.set(x, z); U.now.value = now; plant(x, z); for (const m of shadowed) m.castShadow = Math.abs(m.cx - x) < 780 && Math.abs(m.cz - z) < 780; }
  // where you may go: the municipality plus a 250 m rim
  const bw = W2(Q.x1 - Q.x0), bh = W2(Q.z1 - Q.z0); function W2(v) { return Math.round(v / 50); } const zone = canvas(bw, bh, g => { g.scale(1 / 50, 1 / 50); g.translate(-Q.x0, -Q.z0); g.beginPath(); border.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 500; g.fill(); g.stroke(); }).getContext('2d').getImageData(0, 0, bw, bh).data;
  const allowed = (x, z) => { const i = Math.floor((x - Q.x0) / 50), j = Math.floor((z - Q.z0) / 50); return i >= 0 && j >= 0 && i < bw && j < bh && zone[(j * bw + i) * 4 + 3] > 100 && Math.hypot(x, z) < EDGE; };
  return { mats, follow, trunks, allowed, holy: holyAt };
}
// Joins simple geometries into one (positions and normals only).
function merge(list) { const p = [], n = []; for (let g of list) { if (g.index) g = g.toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return o; }
return { load, build, resolve, sight, addSeg, segs, nearSeg, merge, col, pts, canvas, pick, rnd, height, coverAt, cover: () => cover, ways, wgrid, bgrid, around, nearestWay, solidAt, buildings, sets, border, inPoly };
})();
