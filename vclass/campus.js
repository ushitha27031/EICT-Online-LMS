/* ============================================================
   EICT Virtual Academy — the campus.
   A corridor with doors: the Classroom (only for lessons), the ICT
   Arcade (six games), the Mission Room (study plan, Weekly MCQ,
   Power-Up, checkpoints, my progress) and the Hall of Fame (a red
   carpet, a velvet stage, the throne for number 1, last week's
   Top 3 on the podium and every week's Top 3 on the walls).
   Tap the floor to walk, tap a door or a station to go there.
   The same scenes run on phones, with lighter graphics.
   ============================================================ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildCharacter, AVATARS } from './avatars.js';
import { GAMES, bestOf } from './arcade.js';
import { fanfare, stopFanfare } from './sounds.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opt.aniso || 4;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opt.repeat); }
  t.userData.canvas = c; t.userData.draw = (fn) => { const x = c.getContext('2d'); x.clearRect(0, 0, w, h); (fn || draw)(x, w, h); t.needsUpdate = true; };
  draw(c.getContext('2d'), w, h);
  return t;
}
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const fit = (c, t, maxW, size, weight = 700, fam = '"Chakra Petch", system-ui') => { let s = size; c.font = `${weight} ${s}px ${fam}`; while (c.measureText(t).width > maxW && s > 10) { s -= 2; c.font = `${weight} ${s}px ${fam}`; } return s; };
const short = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[1][0] + '.' : p[0] || ''; };

export async function createCampus(host, opt = {}) {
  const hi = opt.quality !== 'low';
  const renderer = new THREE.WebGLRenderer({ antialias: hi, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = hi; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer(); labels.domElement.className = 'labels c-labels'; host.appendChild(labels.domElement);
  const fade = document.createElement('div'); fade.className = 'c-fade'; host.appendChild(fade);
  const pmrem = new THREE.PMREMGenerator(renderer), ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80);

  /* ---------- shared shapes and materials ---------- */
  const M = (color, rough = 0.7, x) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: 0 }, x || {}));
  const MAT = {
    wall: M('#eef0f3', 0.95), trim: M('#2b3a55', 0.6), wood: M('#9a6a42', 0.5), woodD: M('#5c3d26', 0.55), metal: M('#9aa3ad', 0.3, { metalness: 0.8 }),
    gold: M('#e8b64c', 0.28, { metalness: 1 }), silver: M('#d7dde3', 0.25, { metalness: 1 }), bronze: M('#c27a43', 0.3, { metalness: 1 }),
    dark: M('#14171d', 0.4), white: M('#ffffff', 0.6), leaf: M('#3f7f3c', 0.6), pot: M('#e7e2da', 0.55),
    velvet: M('#8f0f22', 0.95, { side: THREE.DoubleSide }), carpet: M('#b3122b', 0.98), black: M('#0b0d12', 0.5),
  };
  const box = (w, h, d, m, x, y, z, parent, r = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = hi; o.receiveShadow = true; parent.add(o); return o; };
  const plane = (w, h, m, x, y, z, ry, parent) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry || 0; parent.add(o); return o; };
  const screenMat = t => new THREE.MeshBasicMaterial({ map: t, toneMapped: false });

  /* every room: a scene, a floor you can walk on, walls, stations */
  function room(name, W, D, H, o = {}) {
    const scene = new THREE.Scene(); scene.environment = ENV; scene.environmentIntensity = o.env != null ? o.env : 0.45;
    scene.background = new THREE.Color(o.bg || '#cfd8e0');
    const R = { name, scene, bounds: [-W / 2 + 0.45, W / 2 - 0.45, -D / 2 + 0.45, D / 2 - 0.45], st: {}, picks: [], obst: [], entries: {}, ticks: [], W, D, H };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), o.floor); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = 'floor'; scene.add(floor); R.floor = floor;
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), o.ceil || M('#f4f4f1', 1, { emissive: '#d9d8d2', emissiveIntensity: 0.25 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = H; scene.add(ceil);
    const wm = o.wall || MAT.wall;
    [[W, 0, -D / 2, 0], [W, 0, D / 2, Math.PI], [D, -W / 2, 0, Math.PI / 2], [D, W / 2, 0, -Math.PI / 2]].forEach(([w, x, z, ry]) => { const p = plane(w, H, wm, x, H / 2, z, ry, scene); p.receiveShadow = true; });
    if (o.skirt !== false) [[W, 0, -D / 2 + 0.02, 0], [W, 0, D / 2 - 0.02, 0], [D, -W / 2 + 0.02, 0, Math.PI / 2], [D, W / 2 - 0.02, 0, Math.PI / 2]].forEach(([w, x, z, ry]) => { const b = box(w, 0.12, 0.03, o.skirtM || MAT.woodD, x, 0.06, z, scene); b.rotation.y = ry; b.castShadow = false; });
    rooms[name] = R; return R;
  }
  function light(R, o = {}) {
    R.scene.add(new THREE.HemisphereLight(o.sky || '#f4f8ff', o.ground || '#a08a70', o.hemi != null ? o.hemi : hi ? 0.55 : 0.9));
    const d = new THREE.DirectionalLight(o.key || '#fff6e8', o.keyI != null ? o.keyI : hi ? 1.7 : 1.1); d.position.set(o.kx || 2, 9, o.kz || 3); d.target.position.set(0, 0, 0);
    if (hi) { d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 5; d.shadow.bias = -0.0005; d.shadow.normalBias = 0.03; const s = Math.max(R.W, R.D) / 2 + 1; Object.assign(d.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 20 }); }
    R.scene.add(d, d.target);
  }
  /* a station: something you walk up to; its label floats above it and can be tapped too */
  function station(R, id, o) {
    const s = { id, ...o }; R.st[id] = s;
    if (o.obj) { o.obj.traverse(m => (m.userData.st = id)); R.picks.push(o.obj); }
    if (o.label) {
      const d = document.createElement('button'); d.className = 'c-tag' + (o.kind === 'door' ? ' door' : '') + (o.tone ? ' ' + o.tone : ''); d.type = 'button';
      d.innerHTML = `<i>${o.icon || ''}</i><b>${esc(o.label)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : '<small hidden></small>'}`;
      d.addEventListener('click', e => { e.stopPropagation(); go(id); });
      const L = new CSS2DObject(d); L.position.set(...o.tagAt); R.scene.add(L); s.tag = d;
    }
    return s;
  }
  const setSub = (s, t, tone) => { if (!s || !s.tag) return; const sm = s.tag.querySelector('small'); sm.textContent = t || ''; sm.hidden = !t; if (tone !== undefined) s.tag.className = 'c-tag' + (s.kind === 'door' ? ' door' : '') + (tone ? ' ' + tone : ''); };
  function plant(parent, x, z, s = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
    const pts = [[0, 0], [0.16, 0], [0.2, 0.04], [0.22, 0.42], [0.24, 0.45], [0.2, 0.45]].map(([a, b]) => new THREE.Vector2(a, b));
    const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), MAT.pot); pot.castShadow = hi; g.add(pot);
    const lg = new THREE.SphereGeometry(0.1, 8, 6); lg.scale(0.35, 1, 0.12); lg.translate(0, 0.1, 0);
    const lv = new THREE.InstancedMesh(lg, MAT.leaf, 26);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, up = 0.45 + (i / 26) * 0.7, le = 0.5 + ((i * 37) % 10) / 16; lv.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * 0.05, up, Math.sin(a) * 0.05), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * le, -a, Math.cos(a) * le)), new THREE.Vector3(1.6, 2.6, 1.6))); }
    lv.castShadow = hi; g.add(lv);
  }
  /* a door in a wall: frame, a leaf that swings open, a glowing sign above */
  function door(R, id, { x, z, ry, to, label, icon, color = '#2563eb', wide = 1, sub, standOff = 1.0 }) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.scene.add(g);
    const w = 1.15 * wide, h = 2.3;
    box(0.09, h + 0.09, 0.14, MAT.trim, -w / 2 - 0.045, (h + 0.09) / 2, 0.03, g); box(0.09, h + 0.09, 0.14, MAT.trim, w / 2 + 0.045, (h + 0.09) / 2, 0.03, g); box(w + 0.18, 0.09, 0.14, MAT.trim, 0, h + 0.045, 0.03, g);
    plane(w, h, MAT.dark, 0, h / 2, -0.01, 0, g);
    const leaves = [];
    const n = wide > 1.4 ? 2 : 1, lw = w / n;
    for (let i = 0; i < n; i++) {
      const piv = new THREE.Group(); piv.position.set(n === 1 ? -w / 2 : (i ? w / 2 : -w / 2), 0, 0.02); g.add(piv);
      const sgn = i ? -1 : 1, leaf = box(lw - 0.02, h - 0.02, 0.05, M(color, 0.45), sgn * (lw / 2), h / 2, 0, piv, 0.01);
      const win = plane(lw * 0.45, 0.55, M('#cfe9ff', 0.1, { transparent: true, opacity: 0.45 }), sgn * (lw / 2), 1.6, 0.03, 0, piv);
      box(0.03, 0.03, 0.14, MAT.metal, sgn * (lw - 0.12), 1.05, 0.04, piv);
      leaves.push({ piv, sgn }); void leaf; void win;
    }
    const signT = canvasTex(512, 128, (c, W2, H2) => { const gr = c.createLinearGradient(0, 0, W2, 0); gr.addColorStop(0, color); gr.addColorStop(1, '#0b1220'); c.fillStyle = gr; rr(c, 0, 0, W2, H2, 22); c.fill();
      c.fillStyle = '#fff'; c.font = '700 64px system-ui'; c.textAlign = 'center'; c.fillText(icon || '', 70, 86); c.textAlign = 'left'; fit(c, label, W2 - 150, 58); c.fillText(label, 130, 84); });
    const sign = plane(1.5 * Math.min(1.4, wide), 0.375 * Math.min(1.4, wide), screenMat(signT), 0, h + 0.4, 0.06, 0, g);
    const fwd = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const stand = [x + fwd.x * standOff, z + fwd.z * standOff];
    const s = station(R, id, { kind: 'door', to, obj: g, stand, face: [x, z], label, icon, sub, tagAt: [x + fwd.x * 0.3, 2.95, z + fwd.z * 0.3] });
    s.leaves = leaves; s.sign = sign;
    R.entries[to] = { x: x + fwd.x * 1.8, z: z + fwd.z * 1.8, ry };
    return s;
  }
  /* a wall screen with a canvas picture */
  function screen(R, w, h, x, y, z, ry, draw, res = [1024, 640]) {
    const t = canvasTex(res[0], res[1], draw), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; R.scene.add(g);
    box(w + 0.12, h + 0.12, 0.06, MAT.dark, 0, 0, 0, g, 0.02); const p = plane(w, h, screenMat(t), 0, 0, 0.035, 0, g);
    return { g, t, p };
  }
  const rooms = {};
  let R = null;

  /* =========================================================
     the corridor
     ========================================================= */
  {
    const tiles = canvasTex(512, 512, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9e3d6' : '#d7cdbb'; c.fillRect(i * 128, j * 128, 128, 128); c.strokeStyle = 'rgba(0,0,0,.08)'; c.strokeRect(i * 128 + 0.5, j * 128 + 0.5, 127, 127); } }, { repeat: [3, 9.5] });
    const H = room('hall', 6, 19, 3.2, { floor: M('#ffffff', 0.35, { map: tiles, envMapIntensity: 0.6 }), wall: M('#f1ede6', 0.95) });
    H.scene.position.z = 0;
    const off = -5.5;                                 /* corridor runs from z = 4 to z = −15 */
    H.scene.children.forEach(o => { if (o.isMesh) o.position.z += off; });
    H.bounds = [-2.55, 2.55, -14.55, 3.55];
    light(H, { kz: -3 });
    /* ceiling light strip */
    for (let z = 2; z > -14; z -= 3) box(1.6, 0.03, 0.5, M('#ffffff', 0.4, { emissive: '#fffaf0', emissiveIntensity: 1.4 }), 0, 3.18, z, H.scene);
    /* a blue stripe along both walls */
    box(0.02, 0.18, 19, MAT.trim, -2.99, 1.1, off, H.scene); box(0.02, 0.18, 19, MAT.trim, 2.99, 1.1, off, H.scene);
    const dClass = door(H, 'd-class', { x: -3, z: -2, ry: Math.PI / 2, to: 'classroom', label: 'Classroom', icon: '🎓', color: '#0ea5e9', sub: 'Checking…' });
    door(H, 'd-arcade', { x: -3, z: -9, ry: Math.PI / 2, to: 'arcade', label: 'ICT Arcade', icon: '🕹️', color: '#9333ea', sub: '6 games' });
    door(H, 'd-qa', { x: -3, z: -12.7, ry: Math.PI / 2, to: 'qa', label: 'Q&A Hall', icon: '🎤', color: '#d97706', sub: 'Ask sir anything' });
    door(H, 'd-mission', { x: 3, z: -5, ry: -Math.PI / 2, to: 'mission', label: 'Mission Room', icon: '🚀', color: '#16a34a', sub: 'Study plan · MCQ · Checkpoints' });
    door(H, 'd-fame', { x: 0, z: -15, ry: 0, to: 'fame', label: 'Hall of Fame', icon: '🏆', color: '#b91c1c', wide: 2, sub: 'Leaderboard · Top 3', standOff: 1.3 });
    /* the welcome screen: last week's Top 3 */
    const wel = screen(H, 2.2, 1.3, 2.96, 1.75, -10.5, -Math.PI / 2, (c, w, h) => drawWelcome(c, w, h, null), [880, 520]);
    station(H, 'podium', { kind: 'panel', obj: wel.g, stand: [1.8, -10.5], face: [3, -10.5], label: "Last week's Top 3", icon: '🥇', tagAt: [2.6, 2.75, -10.5] });
    H.welcome = wel;
    /* benches and plants */
    for (const z of [0.5, -6.8, -12.2]) { const b = box(0.45, 0.08, 1.5, MAT.wood, 2.55, 0.45, z, H.scene, 0.02); void b; box(0.4, 0.42, 0.06, MAT.metal, 2.55, 0.21, z - 0.6, H.scene); box(0.4, 0.42, 0.06, MAT.metal, 2.55, 0.21, z + 0.6, H.scene); H.obst.push({ x0: 2.2, x1: 3, z0: z - 0.85, z1: z + 0.85 }); }
    plant(H.scene, -2.5, 3.4, 1.1); plant(H.scene, 2.5, 3.4, 1.0); plant(H.scene, -2.5, -14.4, 1.2); plant(H.scene, 2.5, -14.4, 1.2);
    /* an EICT banner at the start */
    screen(H, 2.4, 0.6, 0, 2.55, 3.96, Math.PI, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#0ea5e9'); g.addColorStop(1, '#2563eb'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '700 120px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('EICT CAMPUS', w / 2, 150); }, [1024, 256]);
    H.spawn = { x: 0, z: 2.6, ry: Math.PI };
    H.classDoor = dClass;
  }
  function drawWelcome(c, w, h, FM) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a0b12'); g.addColorStop(1, '#3b0a16'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd166'; c.font = '700 44px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText("LAST WEEK'S TOP 3", w / 2, 70);
    const L = FM && FM.last; c.font = '500 26px system-ui'; c.fillStyle = '#f5d0d8'; c.fillText(L ? 'Week ' + String(L.i + 1).padStart(2, '0') + ' · ' + L.title : 'No week marked yet', w / 2, 112);
    const top = L ? L.top : [];
    [['🥇', '#ffd166'], ['🥈', '#e2e8f0'], ['🥉', '#e8a46a']].forEach(([m, col], i) => { const r = top[i], y = 190 + i * 100;
      c.globalAlpha = r ? 1 : 0.35; c.textAlign = 'left'; c.font = '56px system-ui'; c.fillText(m, 70, y + 18); c.fillStyle = col; fit(c, r ? r.name : '—', 520, 46); c.fillText(r ? r.name : '—', 160, y + 14);
      c.fillStyle = '#fff'; c.textAlign = 'right'; c.font = '700 44px "Chakra Petch", system-ui'; c.fillText(r ? r.mark + '%' : '', w - 70, y + 14); c.globalAlpha = 1; });
  }

  /* =========================================================
     the ICT Arcade
     ========================================================= */
  {
    const grid = canvasTex(256, 256, (c, w) => { c.fillStyle = '#0a0616'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(168,85,247,.55)'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, w - 3, w - 3); c.strokeStyle = 'rgba(34,211,238,.25)'; c.lineWidth = 1; c.strokeRect(w / 2, w / 2, 1, 1); }, { repeat: [12, 12] });
    const A = room('arcade', 12, 12, 3.4, { floor: M('#ffffff', 0.35, { map: grid, emissive: '#ffffff', emissiveMap: grid, emissiveIntensity: 0.35 }), wall: M('#1a1030', 0.9), ceil: M('#0d0a18', 1), bg: '#05030a', env: 0.25, skirtM: M('#22d3ee', 0.4, { emissive: '#22d3ee', emissiveIntensity: 1.2 }) });
    light(A, { sky: '#b4a6ff', ground: '#2a1840', hemi: hi ? 0.45 : 0.8, key: '#cdb8ff', keyI: hi ? 1.0 : 0.8 });
    /* neon strips */
    [['#a855f7', -2], ['#22d3ee', 0], ['#f472b6', 2]].forEach(([c, x]) => box(0.06, 0.04, 11, M(c, 0.3, { emissive: c, emissiveIntensity: 2 }), x * 2, 3.36, 0, A.scene));
    if (!hi) [['#a855f7', -3], ['#22d3ee', 3]].forEach(([c, x]) => { const p = new THREE.PointLight(c, 6, 9, 2); p.position.set(x, 2.6, 0); A.scene.add(p); });
    /* the cabinets */
    const spots = [['binary', -3.3, -5.3, 0], ['gates', 0, -5.3, 0], ['python', 3.3, -5.3, 0], ['order', -5.3, -1.6, Math.PI / 2], ['hex', -5.3, 1.9, Math.PI / 2], ['subnet', 5.3, -1.6, -Math.PI / 2]];
    for (const [id, x, z, ry] of spots) {
      const G = GAMES.find(g => g.id === id), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; A.scene.add(g);
      const body = M('#1b1530', 0.5), glow = M(G.color, 0.3, { emissive: G.color, emissiveIntensity: 1.6 });
      box(0.95, 1.9, 0.75, body, 0, 0.95, 0, g, 0.03);
      box(0.97, 0.06, 0.77, glow, 0, 1.92, 0, g); box(0.04, 1.9, 0.04, glow, -0.49, 0.95, 0.38, g); box(0.04, 1.9, 0.04, glow, 0.49, 0.95, 0.38, g);
      const sT = canvasTex(256, 220, (c, w, h) => { c.fillStyle = '#05030a'; c.fillRect(0, 0, w, h); c.strokeStyle = G.color; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = G.color; c.font = '700 84px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText(G.icon, w / 2, 110); c.fillStyle = '#fff'; fit(c, G.name, w - 30, 30); c.fillText(G.name, w / 2, 168); c.fillStyle = '#9aa6bf'; c.font = '500 18px system-ui'; c.fillText('TAP TO PLAY', w / 2, 198); });
      const scr = plane(0.72, 0.62, screenMat(sT), 0, 1.38, 0.38, 0, g); scr.rotation.x = -0.12;
      const panel = box(0.9, 0.08, 0.36, M('#2b2347', 0.5), 0, 0.98, 0.42, g); panel.rotation.x = 0.35;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), MAT.metal); stick.position.set(-0.2, 1.06, 0.45); g.add(stick);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), M('#ef4444', 0.3)); ball.position.set(-0.2, 1.13, 0.45); g.add(ball);
      ['#facc15', '#22c55e', '#3b82f6'].forEach((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.025, 14), M(c, 0.3, { emissive: c, emissiveIntensity: 0.6 })); b.position.set(0.05 + i * 0.1, 1.04, 0.44 - i * 0.01); b.rotation.x = 0.35; g.add(b); });
      const marq = canvasTex(256, 64, (c, w, h) => { c.fillStyle = G.color; c.fillRect(0, 0, w, h); c.fillStyle = '#05030a'; fit(c, G.name.toUpperCase(), w - 20, 34); c.textAlign = 'center'; c.fillText(G.name.toUpperCase(), w / 2, 44); });
      plane(0.9, 0.22, screenMat(marq), 0, 1.78, 0.39, 0, g);
      const fwd = [Math.sin(ry), Math.cos(ry)];
      A.obst.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.6, z1: z + 0.6 });
      station(A, 'g-' + id, { kind: 'game', game: id, obj: g, stand: [x + fwd[0] * 1.25, z + fwd[1] * 1.25], face: [x, z], label: G.name, icon: G.icon, sub: G.unit, tone: 'neon', tagAt: [x + fwd[0] * 0.5, 2.3, z + fwd[1] * 0.5] });
    }
    /* best scores on the wall, with binary rain */
    const best = screen(A, 2.6, 1.6, 5.95, 1.8, 1.9, -Math.PI / 2, (c, w, h) => drawBest(c, w, h), [800, 500]);
    A.best = best; station(A, 'best', { kind: 'panel', obj: best.g, stand: [4.6, 1.9], face: [6, 1.9], label: 'My best scores', icon: '🏅', tone: 'neon', tagAt: [5.5, 2.85, 1.9] });
    const rain = screen(A, 3.0, 1.15, -3.4, 2.2, 5.95, Math.PI, () => {}, [512, 192]);
    const cols = Array.from({ length: 32 }, () => Math.random() * 12);
    let rt = 0;
    A.ticks.push(dt => { rt += dt; if (rt < 0.09) return; rt = 0; rain.t.userData.draw((c, w, h) => { c.fillStyle = '#05030a'; c.fillRect(0, 0, w, h); c.font = '700 16px monospace';
      cols.forEach((y, i) => { for (let k = 0; k < 8; k++) { c.fillStyle = `rgba(${k ? '34,211,238' : '255,255,255'},${1 - k / 8})`; c.fillText(Math.random() < 0.5 ? '0' : '1', i * 16, (y - k) * 16); } cols[i] = y > 14 + Math.random() * 8 ? 0 : y + 1; });
      c.fillStyle = 'rgba(5,3,10,.55)'; c.fillRect(0, 70, w, 52); c.fillStyle = '#f472b6'; c.font = '700 40px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('ICT ARCADE', w / 2, 110); c.textAlign = 'left'; }); });
    door(A, 'd-hall', { x: 0, z: 6, ry: Math.PI, to: 'hall', label: 'Corridor', icon: '🚪', color: '#334155' });
    /* beanbags */
    [[-2.6, 3.4, '#a855f7'], [2.4, 3.6, '#22d3ee']].forEach(([x, z, c]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 12), M(c, 0.9)); b.scale.set(1, 0.55, 1); b.position.set(x, 0.25, z); b.castShadow = hi; A.scene.add(b); A.obst.push({ x0: x - 0.5, x1: x + 0.5, z0: z - 0.5, z1: z + 0.5 }); });
    A.spawn = { x: 0, z: 4.8, ry: Math.PI };
  }
  function drawBest(c, w, h) {
    c.fillStyle = '#05030a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a855f7'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#facc15'; c.font = '700 46px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('MY BEST SCORES', w / 2, 70);
    GAMES.forEach((G, i) => { const y = 135 + i * 58; c.textAlign = 'left'; c.fillStyle = G.color; c.font = '700 30px "Chakra Petch", system-ui'; c.fillText(G.icon, 50, y); c.fillStyle = '#fff'; c.font = '500 30px system-ui'; c.fillText(G.name, 130, y); c.textAlign = 'right'; c.fillStyle = G.color; c.font = '700 34px "Chakra Petch", system-ui'; c.fillText(String(bestOf(G.id)), w - 50, y); });
  }

  /* =========================================================
     the Mission Room
     ========================================================= */
  {
    const fl = canvasTex(256, 256, (c, w) => { c.fillStyle = '#dfe7ee'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(37,99,235,.18)'; c.lineWidth = 2; c.strokeRect(0, 0, w, w); }, { repeat: [7, 6] });
    const Mi = room('mission', 14, 12, 3.4, { floor: M('#ffffff', 0.4, { map: fl }), wall: M('#eaf1f8', 0.9) });
    light(Mi, {});
    for (const x of [-4, 0, 4]) for (const z of [-3, 2]) box(1.4, 0.03, 1.0, M('#ffffff', 0.4, { emissive: '#f2fbff', emissiveIntensity: 1.4 }), x, 3.38, z, Mi.scene);
    box(14, 0.4, 0.04, M('#0f3b66', 0.6), 0, 3.0, -5.97, Mi.scene);
    /* the study plan wall */
    const plan = screen(Mi, 6.2, 2.4, 0, 1.75, -5.93, 0, (c, w, h) => drawPlan(c, w, h, null), [1240, 480]);
    Mi.plan = plan; station(Mi, 'plan', { kind: 'panel', obj: plan.g, stand: [0, -3.6], face: [0, -6], label: 'Study plan', icon: '📅', sub: 'This week\'s mission', tagAt: [0, 3.25, -5.6] });
    /* kiosks */
    const kiosk = (id, x, z, ry, color, title, icon, sub) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; Mi.scene.add(g);
      box(0.9, 1.0, 0.5, M('#f8fafc', 0.4), 0, 0.5, 0, g, 0.04); box(0.92, 0.05, 0.52, M(color, 0.4, { emissive: color, emissiveIntensity: 0.6 }), 0, 1.02, 0, g);
      const t = canvasTex(512, 380, (c, w, h) => drawKiosk(c, w, h, color, icon, title, ['Loading…']));
      const s = new THREE.Group(); s.position.set(0, 1.42, 0.05); s.rotation.x = -0.2; g.add(s); box(1.15, 0.86, 0.05, MAT.dark, 0, 0, 0, s, 0.02); plane(1.07, 0.79, screenMat(t), 0, 0, 0.03, 0, s);
      const sg = canvasTex(512, 96, (c, w, h) => { c.fillStyle = color; rr(c, 0, 0, w, h, 20); c.fill(); c.fillStyle = '#fff'; c.font = '700 54px system-ui'; c.textAlign = 'center'; c.fillText(icon + ' ' + title, w / 2, 68); });
      plane(1.3, 0.24, screenMat(sg), 0, 2.15, 0, 0, g);
      const fwd = [Math.sin(ry), Math.cos(ry)];
      Mi.obst.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.6, z1: z + 0.6 });
      const st = station(Mi, id, { kind: 'panel', obj: g, stand: [x + fwd[0] * 1.3, z + fwd[1] * 1.3], face: [x, z], label: title, icon, sub, tagAt: [x + fwd[0] * 0.2, 2.6, z + fwd[1] * 0.2] });
      st.tex = t; st.color = color; st.title = title; st.icon = icon; return st;
    };
    kiosk('quest', -6.2, -2, Math.PI / 2, '#0891b2', 'Weekly MCQ', '🏝️', 'Island Quest');
    kiosk('power', -6.2, 2.4, Math.PI / 2, '#ca8a04', 'Power-Up', '⚡', '5 MCQs + weekend paper');
    kiosk('cp', 6.2, -2, -Math.PI / 2, '#dc2626', 'Checkpoint', '🏁', 'Your next exam');
    /* the progress console: a hologram ring of coins */
    {
      const g = new THREE.Group(); g.position.set(0, 0, 1.2); Mi.scene.add(g);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.7, 40), M('#0f172a', 0.4)); base.position.y = 0.35; base.castShadow = hi; g.add(base);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.04, 40), M('#38bdf8', 0.3, { emissive: '#38bdf8', emissiveIntensity: 1.2 })); top.position.y = 0.72; g.add(top);
      const ringT = canvasTex(1024, 128, (c, w, h) => drawRing(c, w, h, null));
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 48, 1, true), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false })); ring.position.y = 1.35; g.add(ring);
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 32), MAT.gold); coin.rotation.x = Math.PI / 2; coin.position.y = 1.35; g.add(coin);
      Mi.ticks.push((dt, t) => { ring.rotation.y += dt * 0.5; coin.rotation.z = t * 1.6; coin.position.y = 1.35 + Math.sin(t * 2) * 0.05; });
      Mi.obst.push({ x0: -1.1, x1: 1.1, z0: 0.1, z1: 2.3 });
      const st = station(Mi, 'stats', { kind: 'panel', obj: g, stand: [0, 3.1], face: [0, 1.2], label: 'My progress', icon: '🚀', sub: 'Coins · rank', tagAt: [0, 2.2, 1.2] });
      st.ring = ringT;
    }
    door(Mi, 'd-hall', { x: 0, z: 6, ry: Math.PI, to: 'hall', label: 'Corridor', icon: '🚪', color: '#334155' });
    plant(Mi.scene, -6.4, 5.4, 1.1); plant(Mi.scene, 6.4, 5.4, 1.1); plant(Mi.scene, 6.4, -5.4, 1.2);
    /* a wall of rank badges */
    screen(Mi, 3.2, 1.3, 6.95, 1.9, 2.6, -Math.PI / 2, (c, w, h) => { c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd166'; c.font = '700 40px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('RANKS', w / 2, 56);
      ['Recruit', 'Scout', 'Ranger', 'Elite', 'Commander', 'Legend'].forEach((r, i) => { const x = 70 + i * 132; c.fillStyle = ['#64748b', '#22c55e', '#0ea5e9', '#a855f7', '#f97316', '#facc15'][i]; c.beginPath(); c.arc(x + 20, 150, 46, 0, 7); c.fill(); c.fillStyle = '#0b1220'; c.font = '700 40px "Chakra Petch", system-ui'; c.fillText(i + 1, x + 20, 164); c.fillStyle = '#fff'; c.font = '500 22px system-ui'; c.fillText(r, x + 20, 236); c.fillStyle = '#94a3b8'; c.font = '500 18px system-ui'; c.fillText([0, 700, 2000, 4000, 6000, 8000][i].toLocaleString(), x + 20, 266); }); }, [820, 320]);
    Mi.spawn = { x: 0, z: 4.8, ry: Math.PI };
  }
  function drawPlan(c, w, h, P) {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0b1d3a'); g.addColorStop(1, '#0f3b66'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#4fd1ff'; c.font = '700 34px "Chakra Petch", system-ui'; c.textAlign = 'left'; c.fillText('STUDY PLAN · MISSIONS', 40, 56);
    const ws = (P && P.weeks) || [];
    if (!P) { c.fillStyle = '#cbd5e1'; c.font = '500 34px system-ui'; c.fillText('Loading your missions…', 40, 140); return; }
    if (!ws.length) { c.fillStyle = '#cbd5e1'; c.font = '500 34px system-ui'; c.fillText('Sir hasn\'t posted the missions yet.', 40, 140); return; }
    const i = P.cur, cur = ws[i] || {};
    c.fillStyle = '#fff'; fit(c, cur.title || 'Week ' + (i + 1), w - 80, 64); c.fillText(cur.title || 'Week ' + (i + 1), 40, 140);
    c.fillStyle = '#ffd166'; c.font = '500 28px system-ui'; c.fillText('Mission ' + String(i + 1).padStart(2, '0') + (cur.unit ? ' · ' + cur.unit : ''), 40, 186);
    const n = ws.length, x0 = 60, x1 = w - 60, y = 330;
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 6; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
    ws.forEach((x, k) => { const px = n > 1 ? x0 + ((x1 - x0) * k) / (n - 1) : (x0 + x1) / 2, mk = P.marks[k];
      c.fillStyle = mk ? '#22c55e' : k === i ? '#ffd166' : k < i ? '#64748b' : '#1e3a5f'; c.beginPath(); c.arc(px, y, k === i ? 22 : 15, 0, 7); c.fill();
      if (k === i) { c.strokeStyle = '#ffd166'; c.lineWidth = 4; c.beginPath(); c.arc(px, y, 32, 0, 7); c.stroke(); }
      if (n <= 24 || k % 2 === 0) { c.fillStyle = '#cbd5e1'; c.font = '500 18px system-ui'; c.textAlign = 'center'; c.fillText(String(k + 1), px, y + 52); if (mk) { c.fillStyle = '#86efac'; c.fillText(mk.mark + '%', px, y - 34); } } });
    c.textAlign = 'left'; c.fillStyle = '#94a3b8'; c.font = '500 22px system-ui'; c.fillText('● marked   ● this week   ● coming up', 40, h - 34);
  }
  function drawKiosk(c, w, h, color, icon, title, lines, live) {
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.fillStyle = color; c.fillRect(0, 0, w, 70);
    c.fillStyle = '#fff'; c.font = '700 40px system-ui'; c.textAlign = 'left'; c.fillText(icon + ' ' + title, 24, 50);
    if (live) { c.fillStyle = '#22c55e'; c.beginPath(); c.arc(w - 40, 35, 12, 0, 7); c.fill(); }
    lines.forEach((t, i) => { c.fillStyle = i ? '#cbd5e1' : '#fff'; const s = fit(c, t, w - 48, i ? 30 : 38, i ? 500 : 700, i ? 'system-ui' : '"Chakra Petch", system-ui'); void s; c.fillText(t, 24, 130 + i * 56); });
    c.fillStyle = '#64748b'; c.font = '500 22px system-ui'; c.fillText('Walk up or tap to open', 24, h - 24);
  }
  function drawRing(c, w, h, P) {
    c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(56,189,248,.18)'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7dd3fc'; c.font = '700 54px "Chakra Petch", system-ui'; c.textAlign = 'center';
    const t = P ? `${(P.coins || 0).toLocaleString()} COINS · ${P.rank ? P.rank[1].toUpperCase() : ''} · ` : 'MY PROGRESS · ';
    c.fillText(t + t, w / 2, 84);
  }

  /* =========================================================
     the Hall of Fame
     ========================================================= */
  {
    const F = room('fame', 12, 19, 4.4, { floor: M('#2a1f1a', 0.35, { envMapIntensity: 0.9 }), wall: M('#3b1d22', 0.9), ceil: M('#140b0d', 1), bg: '#0a0506', env: 0.35, skirtM: MAT.gold });
    F.scene.children.forEach(o => { if (o.isMesh) o.position.z += -0.5; });
    F.bounds = [-5.55, 5.55, -9.6, 8.55];
    F.scene.add(new THREE.HemisphereLight('#ffe3c2', '#2a1015', hi ? 0.35 : 0.75));
    const key = new THREE.DirectionalLight('#ffe9cf', hi ? 0.9 : 0.7); key.position.set(0, 9, 4); F.scene.add(key);
    /* wall panels with gold trim */
    for (const x of [-5.98, 5.98]) { box(0.03, 0.06, 19, MAT.gold, x, 1.0, -0.5, F.scene); box(0.03, 0.06, 19, MAT.gold, x, 3.6, -0.5, F.scene); }
    /* the red carpet with gold edges, from the door to the stage */
    box(2.0, 0.02, 13.2, MAT.carpet, 0, 0.01, 2.2, F.scene); box(0.06, 0.025, 13.2, MAT.gold, -1.0, 0.012, 2.2, F.scene); box(0.06, 0.025, 13.2, MAT.gold, 1.0, 0.012, 2.2, F.scene);
    /* rope stands along the carpet */
    const postG = new THREE.CylinderGeometry(0.035, 0.05, 0.95, 12), knobG = new THREE.SphereGeometry(0.06, 12, 10), baseG = new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20);
    const posts = [];
    for (const sx of [-1.35, 1.35]) for (let z = 8; z >= -3.5; z -= 2.3) { const p = new THREE.Mesh(postG, MAT.gold); p.position.set(sx, 0.48, z); F.scene.add(p); const k = new THREE.Mesh(knobG, MAT.gold); k.position.set(sx, 0.98, z); F.scene.add(k); const b = new THREE.Mesh(baseG, MAT.gold); b.position.set(sx, 0.02, z); F.scene.add(b); posts.push([sx, z]); }
    const ropeM = M('#9f1239', 0.9);
    for (let i = 0; i < posts.length - 1; i++) { const [ax, az] = posts[i], [bx, bz] = posts[i + 1]; if (ax !== bx) continue;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(ax, 0.92, az), new THREE.Vector3(ax, 0.66, (az + bz) / 2), new THREE.Vector3(bx, 0.92, bz));
      F.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.025, 8), ropeM)); }
    /* the stage: velvet skirt, gold edge, steps */
    const SY = 0.5;
    box(10, SY, 4.4, M('#1a0d10', 0.6), 0, SY / 2, -7.6, F.scene);
    { const sk = new THREE.PlaneGeometry(10, SY, 60, 1), p = sk.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * 0.03); sk.computeVertexNormals(); const m = new THREE.Mesh(sk, MAT.velvet); m.position.set(0, SY / 2, -5.36); F.scene.add(m); }
    box(10.1, 0.05, 0.1, MAT.gold, 0, SY + 0.02, -5.38, F.scene);
    box(2.4, 0.17, 0.4, MAT.carpet, 0, 0.085, -5.0, F.scene); box(2.4, 0.34, 0.4, MAT.carpet, 0, 0.17, -5.3, F.scene);
    F.obst.push({ x0: -5.2, x1: -1.25, z0: -9.9, z1: -5.25 }, { x0: 1.25, x1: 5.2, z0: -9.9, z1: -5.25 });
    /* velvet curtains behind */
    { const cg = new THREE.PlaneGeometry(11.8, 4.3, 80, 1), p = cg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 7) * 0.09 + Math.sin(x * 2.3) * 0.04); } cg.computeVertexNormals();
      const cur = new THREE.Mesh(cg, MAT.velvet); cur.position.set(0, 2.15, -9.82); F.scene.add(cur);
      const val = new THREE.PlaneGeometry(11.8, 0.7, 80, 3), q = val.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i); q.setZ(i, Math.sin(x * 4) * 0.08 + 0.05); q.setY(i, y - (y < 0 ? Math.abs(Math.sin(x * 2)) * 0.15 : 0)); } val.computeVertexNormals();
      const v = new THREE.Mesh(val, MAT.velvet); v.position.set(0, 4.0, -9.7); F.scene.add(v); box(11.9, 0.06, 0.08, MAT.gold, 0, 4.36, -9.66, F.scene); }
    /* HALL OF FAME sign */
    const signT = canvasTex(1024, 160, (c, w, h) => { c.fillStyle = '#ffd166'; c.font = '700 110px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.shadowColor = '#ff9f1c'; c.shadowBlur = 24; c.fillText('HALL OF FAME', w / 2, 120); });
    plane(4.6, 0.72, new THREE.MeshBasicMaterial({ map: signT, transparent: true, toneMapped: false }), 0, 3.55, -9.6, 0, F.scene);
    /* the throne */
    const throne = new THREE.Group(); throne.position.set(0, SY, -8.5); F.scene.add(throne);
    box(1.6, 0.25, 1.3, MAT.gold, 0, 0.125, 0, throne, 0.04);                                     /* dais */
    box(1.0, 0.45, 0.85, MAT.velvet, 0, 0.47, 0.05, throne, 0.08);                                /* seat */
    box(1.1, 0.12, 0.92, MAT.gold, 0, 0.7, 0.05, throne, 0.04);
    box(1.0, 1.55, 0.18, MAT.velvet, 0, 1.45, -0.36, throne, 0.08);                               /* back */
    { const fr = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 10, 30, Math.PI), MAT.gold); fr.position.set(0, 2.1, -0.36); throne.add(fr); }
    box(0.1, 1.9, 0.22, MAT.gold, -0.55, 1.2, -0.36, throne); box(0.1, 1.9, 0.22, MAT.gold, 0.55, 1.2, -0.36, throne);
    for (const sx of [-0.58, 0.58]) { box(0.16, 0.16, 0.85, MAT.gold, sx, 0.98, 0.05, throne, 0.04); const k = new THREE.Mesh(knobG, MAT.gold); k.scale.setScalar(1.4); k.position.set(sx, 1.1, 0.5); throne.add(k); }
    { const cr = new THREE.Group(); cr.position.set(0, 2.62, -0.36); throne.add(cr); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 20, 1, true), MAT.gold); cr.add(band);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 8), MAT.gold); sp.position.set(Math.sin(a) * 0.17, 0.11, Math.cos(a) * 0.17); cr.add(sp); const j = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), M('#e11d48', 0.2, { emissive: '#e11d48', emissiveIntensity: 0.5 })); j.position.set(Math.sin(a) * 0.175, 0.0, Math.cos(a) * 0.175); cr.add(j); }
      F.ticks.push((dt, t) => { cr.rotation.y = t * 0.6; cr.position.y = 2.62 + Math.sin(t * 1.5) * 0.04; }); }
    const kingT = canvasTex(512, 128, (c, w, h) => plate(c, w, h, '👑', 'The throne is empty', ''));
    plane(1.0, 0.25, screenMat(kingT), 0, 0.45 + 0.13, 0.66, 0, throne);
    station(F, 'throne', { kind: 'panel', obj: throne, stand: [0, -4.7], face: [0, -8.5], label: 'The throne', icon: '👑', sub: 'Number 1 on the leaderboard', tone: 'gold', tagAt: [0, SY + 3.15, -8.5] });
    /* the podium for last week's Top 3 */
    const pod = new THREE.Group(); pod.position.set(-2.9, SY, -7.0); F.scene.add(pod);
    const PODS = [[0, 0.55, MAT.gold, '1'], [-1.35, 0.38, MAT.silver, '2'], [1.35, 0.25, MAT.bronze, '3']];
    const podT = [];
    PODS.forEach(([x, h, m, n]) => { box(1.15, h, 0.85, M('#f8f4ec', 0.35), x, h / 2, 0, pod, 0.03); box(1.17, 0.05, 0.87, m, x, h, 0, pod);
      const t = canvasTex(256, 160, (c, w, H2) => { c.fillStyle = '#f8f4ec'; c.fillRect(0, 0, w, H2); c.fillStyle = '#b8860b'; c.font = '700 90px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText(n, w / 2, 100); c.fillStyle = '#475569'; c.font = '500 22px system-ui'; c.fillText('—', w / 2, 140); });
      plane(0.8, 0.5, screenMat(t), x, Math.min(h / 2, 0.3), 0.43, 0, pod); podT.push(t); });
    station(F, 'podium', { kind: 'panel', obj: pod, stand: [-2.9, -4.7], face: [-2.9, -7], label: "Last week's Top 3", icon: '🥇', tone: 'gold', tagAt: [-2.9, SY + 2.3, -7] });
    /* a giant trophy on the other side */
    { const g = new THREE.Group(); g.position.set(2.9, SY, -7.2); F.scene.add(g);
      box(0.9, 0.3, 0.9, M('#1a0d10', 0.5), 0, 0.15, 0, g, 0.03); box(0.7, 0.35, 0.7, MAT.gold, 0, 0.47, 0, g, 0.03);
      const cup = new THREE.Mesh(new THREE.LatheGeometry([[0.05, 0], [0.12, 0.02], [0.06, 0.12], [0.05, 0.5], [0.22, 0.62], [0.42, 1.0], [0.46, 1.25], [0.44, 1.27]].map(([a, b]) => new THREE.Vector2(a, b)), 40), MAT.gold); cup.position.y = 0.64; cup.castShadow = hi; g.add(cup);
      for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 24, Math.PI), MAT.gold); h.position.set(sx * 0.44, 1.65, 0); h.rotation.z = sx * -Math.PI / 2; g.add(h); }
      const tT = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#1a0d10'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd166'; c.font = '700 52px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('EICT', w / 2, 66); });
      plane(0.5, 0.19, screenMat(tT), 0, 0.47, 0.36, 0, g);
      F.ticks.push((dt, t) => { cup.rotation.y = t * 0.4; }); }
    /* the leaderboard screen */
    const board = screen(F, 3.6, 2.3, -5.92, 2.0, -2.3, Math.PI / 2, (c, w, h) => drawBoard(c, w, h, null), [900, 576]);
    box(0.08, 2.5, 3.8, MAT.gold, -5.97, 2.0, -2.3, F.scene);
    station(F, 'board', { kind: 'panel', obj: board.g, stand: [-4.1, -2.3], face: [-6, -2.3], label: 'Leaderboard', icon: '🏆', tone: 'gold', tagAt: [-5.6, 3.45, -2.3] });
    F.board = board;
    /* the weekly Top 3 frames along the walls */
    F.frames = [];
    [[-5.93, 5.8, Math.PI / 2], [-5.93, 2.6, Math.PI / 2], [5.93, 5.8, -Math.PI / 2], [5.93, 2.6, -Math.PI / 2], [5.93, -0.6, -Math.PI / 2], [5.93, -3.8, -Math.PI / 2]].forEach(([x, z, ry]) => {
      const fr = screen(F, 1.7, 1.25, x, 1.85, z, ry, (c, w, h) => drawFrame(c, w, h, null), [544, 400]);
      box(0.06, 1.48, 1.95, MAT.gold, x + (x < 0 ? -0.03 : 0.03), 1.85, z, F.scene).castShadow = false;
      const sx = x < 0 ? x + 1.4 : x - 1.4;
      F.frames.push({ fr, x, z, stand: [sx, z] });
    });
    /* spotlights (big screens) or soft glows (phones) */
    if (hi) {
      [[0, -8.5, '#ffd9a0', 34], [-2.9, -7, '#fff1d6', 26], [2.9, -7.2, '#ffe2b0', 22], [-4.5, -2.3, '#ffe2b0', 12]].forEach(([x, z, c, I]) => { const s = new THREE.SpotLight(c, I, 12, 0.42, 0.6, 1.2); s.position.set(x * 0.7, 4.3, z + 3); s.target.position.set(x, 0.8, z); F.scene.add(s, s.target); });
    } else {
      const p = new THREE.PointLight('#ffd9a0', 8, 8, 2); p.position.set(0, 3.2, -6.5); F.scene.add(p);
    }
    /* gold sparkles over the stage */
    { const N = hi ? 160 : 60, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 9; pos[i * 3 + 1] = 0.8 + Math.random() * 3.2; pos[i * 3 + 2] = -9.4 + Math.random() * 4.6; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const dot = canvasTex(32, 32, c => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,220,140,1)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
      const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); F.scene.add(pts);
      F.ticks.push((dt, t) => { pts.rotation.y = Math.sin(t * 0.1) * 0.05; pts.position.y = Math.sin(t * 0.5) * 0.1; pts.material.opacity = 0.7 + Math.sin(t * 3) * 0.3; }); }
    door(F, 'd-hall', { x: 0, z: 9, ry: Math.PI, to: 'hall', label: 'Corridor', icon: '🚪', color: '#334155' });
    F.spawn = { x: 0, z: 7.8, ry: Math.PI };
    F.kingT = kingT; F.podT = podT; F.pod = pod; F.throne = throne;
    F.statues = [];
  }
  function plate(c, w, h, icon, name, sub) {
    c.fillStyle = '#1a0d10'; rr(c, 0, 0, w, h, 16); c.fill(); c.strokeStyle = '#e8b64c'; c.lineWidth = 6; rr(c, 4, 4, w - 8, h - 8, 14); c.stroke();
    c.fillStyle = '#ffd166'; c.textAlign = 'center'; fit(c, icon + ' ' + name, w - 40, 44); c.fillText(icon + ' ' + name, w / 2, sub ? 62 : 80); if (sub) { c.fillStyle = '#f5d0d8'; c.font = '500 26px system-ui'; c.fillText(sub, w / 2, 104); }
  }
  function drawBoard(c, w, h, FM) {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1c0a0f'); g.addColorStop(1, '#2d0b14'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffd166'; c.font = '700 46px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('LEADERBOARD', w / 2, 62);
    c.fillStyle = '#f5d0d8'; c.font = '500 20px system-ui'; c.fillText('Average of every weekly paper', w / 2, 92);
    const L = FM ? FM.board.slice(0, 8) : [];
    if (!FM) { c.fillStyle = '#fff'; c.font = '500 30px system-ui'; c.fillText('Loading…', w / 2, 260); return; }
    if (!L.length) { c.fillStyle = '#fff'; c.font = '500 30px system-ui'; c.fillText('No papers marked yet', w / 2, 260); return; }
    L.forEach((r, i) => { const y = 145 + i * 54; c.fillStyle = i % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; c.fillRect(40, y - 36, w - 80, 50);
      c.textAlign = 'left'; c.fillStyle = ['#ffd166', '#e2e8f0', '#e8a46a'][i] || '#94a3b8'; c.font = '700 32px "Chakra Petch", system-ui'; c.fillText(i < 3 ? ['①', '②', '③'][i] : String(i + 1), 60, y);
      c.fillStyle = '#fff'; fit(c, r.name, 520, 30, 600, 'system-ui'); c.fillText(r.name, 130, y); c.textAlign = 'right'; c.fillStyle = r.avg > 74 ? '#86efac' : r.avg > 49 ? '#ffd166' : '#fda4af'; c.font = '700 32px "Chakra Petch", system-ui'; c.fillText(r.avg + '%', w - 60, y); });
  }
  function drawFrame(c, w, h, wk) {
    c.fillStyle = '#f8f4ec'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b8860b'; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
    c.textAlign = 'center'; c.fillStyle = '#7f1d1d'; c.font = '700 40px "Chakra Petch", system-ui'; c.fillText(wk ? 'WEEK ' + String(wk.i + 1).padStart(2, '0') : 'TOP 3', w / 2, 72);
    c.fillStyle = '#475569'; fit(c, wk ? wk.title : 'Waiting for marks', w - 70, 22, 500, 'system-ui'); c.fillText(wk ? wk.title : 'Waiting for marks', w / 2, 104);
    const top = wk ? wk.top : [];
    ['#b8860b', '#64748b', '#9a5b2e'].forEach((col, i) => { const r = top[i], y = 170 + i * 72; c.fillStyle = col; c.beginPath(); c.arc(70, y - 10, 24, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 26px "Chakra Petch", system-ui'; c.fillText(i + 1, 70, y - 1);
      c.textAlign = 'left'; c.fillStyle = '#1f2937'; fit(c, r ? short(r.name) : '—', 300, 32, 600, 'system-ui'); c.fillText(r ? short(r.name) : '—', 110, y); c.textAlign = 'right'; c.fillStyle = '#7f1d1d'; c.font = '700 30px "Chakra Petch", system-ui'; c.fillText(r ? r.mark + '%' : '', w - 50, y); c.textAlign = 'center'; });
  }

  /* =========================================================
     me: the player
     ========================================================= */
  const me = buildCharacter(THREE, opt.look || AVATARS[0]); const anim = me.userData.anim;
  const foot = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false })); foot.rotation.x = -Math.PI / 2; foot.position.y = 0.01; me.add(foot);
  let path = null, onArrive = null, yaw = Math.PI, pitch = 0.38, dist = innerWidth < 700 ? 5.2 : 4.8, busy = false;
  const keys = new Set();

  function inBox(x, z) { return R.obst.some(o => o && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1); }
  function clampPos(p) { const [x0, x1, z0, z1] = R.bounds; p.x = Math.max(x0, Math.min(x1, p.x)); p.z = Math.max(z0, Math.min(z1, p.z)); }
  function stepTo(p, nx, nz) { /* slide along obstacles; false when it could not move at all */
    const ox = p.x, oz = p.z;
    if (!inBox(nx, nz)) { p.x = nx; p.z = nz; } else if (!inBox(nx, p.z)) p.x = nx; else if (!inBox(p.x, nz)) p.z = nz; else return false;
    clampPos(p); return Math.hypot(p.x - ox, p.z - oz) > 1e-4;
  }
  /* walk round something in the way: try turning a little, then more, either side */
  function stepAround(p, dx, dz, st) {
    for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5]) {
      const c = Math.cos(a), s = Math.sin(a), ux = dx * c - dz * s, uz = dx * s + dz * c;
      const ox = p.x, oz = p.z;
      if (!inBox(p.x + ux * st, p.z + uz * st)) { p.x += ux * st; p.z += uz * st; clampPos(p); if (Math.hypot(p.x - ox, p.z - oz) > 1e-4) return [ux, uz]; }
    }
    return null;
  }
  function walkTo(x, z, cb) { path = { x, z }; onArrive = cb || null; }

  /* =========================================================
     moving between rooms
     ========================================================= */
  function setRoom(name, from) {
    const N = rooms[name]; if (!N) return;
    if (R) R.scene.remove(me);
    R = N; R.scene.add(me);
    const e = (from && R.entries[from]) || R.spawn;
    me.position.set(e.x, 0, e.z); me.rotation.y = from && R.entries[from] ? e.ry : e.ry; yaw = me.rotation.y;
    /* labels of other rooms must not show */
    for (const k in rooms) if (k !== name) rooms[k].scene.traverse(o => { if (o.isCSS2DObject) o.element.style.display = 'none'; });
    for (const s of Object.values(R.st)) if (s.leaves) s.leaves.forEach(l => (l.piv.rotation.y = 0));
    path = null; onArrive = null; anim.set('idle');
    if (name === 'fame') fanfare(); else stopFanfare();          /* the award fanfare as you walk onto the red carpet */
    opt.onRoom && opt.onRoom(name);
  }
  function fadeTo(fn) { fade.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => fade.classList.remove('on'), 60); }, 320); }
  function go(id) {
    const s = R.st[id]; if (!s || busy) return;
    walkTo(s.stand[0], s.stand[1], () => {
      me.rotation.y = Math.atan2(s.face[0] - me.position.x, s.face[1] - me.position.z);
      yaw = me.rotation.y;                      /* turn the camera to look at it too */
      if (s.kind === 'door') {
        if (s.to === 'classroom') { opt.onClassroom && opt.onClassroom(); return; }
        if (s.to === 'qa') { opt.onQA && opt.onQA(); return; }
        busy = true; let t = 0; const lv = s.leaves;
        const open = dt => { t += dt; lv.forEach(l => (l.piv.rotation.y = -l.sgn * Math.min(1.35, t * 3.2))); return t < 0.45; };
        swings.push(open);
        setTimeout(() => fadeTo(() => { setRoom(s.to, R.name); busy = false; }), 420);
        return;
      }
      opt.onStation && opt.onStation(s);
    });
  }
  const swings = [];

  /* =========================================================
     input: tap to walk or to visit; drag to look; WASD
     ========================================================= */
  const el = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const ptrs = new Map(); let downAt = null, moved = 0, pinch0 = 0;
  el.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = [e.clientX, e.clientY]; moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  el.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; ptrs.set(e.pointerId, [e.clientX, e.clientY]); const [c2, d2] = [...ptrs.values()]; const d = Math.hypot(c2[0] - d2[0], c2[1] - d2[1]); if (pinch0) dist = Math.max(2.2, Math.min(7.5, dist * (pinch0 / d))); pinch0 = d; void a; void b; moved = 99; return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (moved > 6) { yaw -= dx * 0.006; pitch = Math.max(0.08, Math.min(0.95, pitch + dy * 0.004)); }
  });
  const up = e => {
    const was = ptrs.has(e.pointerId); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0;
    if (!was || moved > 8 || !downAt) return;
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([...R.picks, R.floor], true)[0]; if (!hit) return;
    let o = hit.object; while (o && !o.userData.st && o.name !== 'floor') o = o.parent;
    if (o && o.userData.st) return go(o.userData.st);
    if (hit.object === R.floor) { const p = hit.point; walkTo(p.x, p.z); ripple(p); }
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
  el.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(2.2, Math.min(7.5, dist + e.deltaY * 0.004)); }, { passive: false });
  const onKey = e => { if (e.target.closest && e.target.closest('input,textarea,select,.ar,.c-drawer')) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { if (e.type === 'keydown') keys.add(k); else keys.delete(k); e.preventDefault(); } };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  /* a ring where you tapped */
  const ringM = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 28), new THREE.MeshBasicMaterial({ color: '#3fd99a', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); ringM.rotation.x = -Math.PI / 2;
  let ringT = 0; function ripple(p) { R.scene.add(ringM); ringM.position.set(p.x, 0.02, p.z); ringT = 0.6; }

  /* =========================================================
     the loop
     ========================================================= */
  const clock = new THREE.Clock(); let running = true;
  const tgt = new THREE.Vector3(), camP = new THREE.Vector3();
  function loop() {
    const raw = clock.getDelta(), dt = Math.min(0.1, raw), mdt = Math.min(0.5, raw), t = clock.elapsedTime;
    let moving = false;
    if (keys.size && !busy) {
      path = null; onArrive = null;
      const f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), s = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
      if (f || s) { const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = fx * f - fz * s, dz = fz * f + fx * s, l = Math.hypot(dx, dz);
        if (stepTo(me.position, me.position.x + (dx / l) * 2.2 * mdt, me.position.z + (dz / l) * 2.2 * mdt)) { me.rotation.y = Math.atan2(dx, dz); moving = true; } }
    } else if (path) {
      const dx = path.x - me.position.x, dz = path.z - me.position.z, d = Math.hypot(dx, dz);
      if (d < 0.06) { path = null; const cb = onArrive; onArrive = null; cb && cb(); }
      else { const st = Math.min(d, 2.2 * mdt), u = stepAround(me.position, dx / d, dz / d, st);
        if (u) { let dr = Math.atan2(u[0], u[1]) - me.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); me.rotation.y += dr * Math.min(1, dt * 10); moving = true;
          path.stuck = 0; path.tries = (path.tries || 0) + 1; if (path.tries > 4000) { path = null; const cb = onArrive; onArrive = null; cb && cb(); } }
        else { path = null; const cb = onArrive; onArrive = null; cb && cb(); } }
    }
    anim.set(moving ? 'walk' : 'idle'); anim.speed(2.2); anim.update(dt, t);
    if (moving && !ptrs.size) { let dy = me.rotation.y - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, dt * 1.6); }
    for (let i = swings.length - 1; i >= 0; i--) if (!swings[i](dt)) swings.splice(i, 1);
    if (ringT > 0) { ringT -= dt; ringM.material.opacity = Math.max(0, ringT / 0.6); ringM.scale.setScalar(1 + (0.6 - ringT)); }
    R.ticks.forEach(f => f(dt, t));
    /* camera behind and above me, kept inside the room */
    tgt.set(me.position.x, 1.35, me.position.z);
    {
      const bx = -Math.sin(yaw), bz = -Math.cos(yaw), [x0, x1, z0, z1] = R.bounds, m = 0.35;
      let room = dist * Math.cos(pitch);
      if (bx > 1e-4) room = Math.min(room, (x1 + m - tgt.x) / bx); if (bx < -1e-4) room = Math.min(room, (x0 - m - tgt.x) / bx);
      if (bz > 1e-4) room = Math.min(room, (z1 + m - tgt.z) / bz); if (bz < -1e-4) room = Math.min(room, (z0 - m - tgt.z) / bz);
      room = Math.max(0.6, room);
      camP.set(tgt.x + bx * room, Math.min(R.H - 0.2, tgt.y + room * Math.tan(pitch)), tgt.z + bz * room);
    }
    camera.position.lerp(camP, Math.min(1, dt * 8)); camera.lookAt(tgt);
    renderer.render(R.scene, camera); labels.render(R.scene, camera);
  }
  function resize() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h); labels.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 72 : 60; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  setRoom(opt.start || 'hall');
  camera.position.set(me.position.x, 3, me.position.z + 4);
  renderer.setAnimationLoop(loop);

  /* =========================================================
     data → pictures
     ========================================================= */
  function statue(look, mat, sit) {
    const s = buildCharacter(THREE, look); if (sit) { s.userData.anim.set('sit'); for (let i = 0; i < 30; i++) s.userData.anim.update(0.1, i * 0.1); } else for (let i = 0; i < 10; i++) s.userData.anim.update(0.1, i);
    s.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = hi; } }); return s;
  }
  const lookFor = code => { let h = 0; for (const ch of String(code || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AVATARS[h % AVATARS.length]; };
  return {
    rooms: Object.keys(rooms), get room() { return R.name; },
    get debug() { return { x: +me.position.x.toFixed(2), z: +me.position.z.toFixed(2), path: path && { x: path.x, z: path.z }, busy }; },
    stations(name) { return Object.values(rooms[name || R.name].st).map(s => ({ id: s.id, label: s.label, icon: s.icon, kind: s.kind, sub: s.tag && s.tag.querySelector('small').textContent })); },
    go(id) { go(id); }, goRoom(name) { if (name !== R.name) fadeTo(() => setRoom(name, R.name)); },
    setClass(open, txt) { const s = rooms.hall.classDoor; setSub(s, txt || (open ? 'Open now — walk in' : 'Closed right now'), open ? 'live' : ''); },
    setFame(FM) {
      const H = rooms.hall, F = rooms.fame;
      H.welcome.t.userData.draw((c, w, h) => drawWelcome(c, w, h, FM));
      F.board.t.userData.draw((c, w, h) => drawBoard(c, w, h, FM));
      const wks = FM.weeks.slice(-F.frames.length).reverse();
      F.frames.forEach((f, i) => { const wk = wks[i] || null; f.fr.t.userData.draw((c, w, h) => drawFrame(c, w, h, wk));
        const id = wk ? 'week-' + wk.i : null; if (id && !F.st[id]) station(F, id, { kind: 'panel', obj: f.fr.g, stand: f.stand, face: [f.x, f.z], label: 'Week ' + String(wk.i + 1).padStart(2, '0'), icon: '🏅', tone: 'gold', tagAt: [f.x + (f.x < 0 ? 0.3 : -0.3), 2.75, f.z] }); });
      for (const s of F.statues) s.removeFromParent(); F.statues = [];
      const top = FM.last ? FM.last.top : [];
      [[0, 0.55, MAT.gold], [-1.35, 0.38, MAT.silver], [1.35, 0.25, MAT.bronze]].forEach(([x, h, m], i) => { const r = top[i];
        F.podT[i].userData.draw((c, w, H2) => { c.fillStyle = '#f8f4ec'; c.fillRect(0, 0, w, H2); c.fillStyle = '#b8860b'; c.font = '700 70px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText(String(i + 1), w / 2, 70); c.fillStyle = '#1f2937'; fit(c, r ? short(r.name) : '—', w - 20, 30, 600, 'system-ui'); c.fillText(r ? short(r.name) : '—', w / 2, 112); c.fillStyle = '#7f1d1d'; c.font = '700 26px "Chakra Petch", system-ui'; c.fillText(r ? r.mark + '%' : '', w / 2, 146); });
        if (r) { const s = statue(lookFor(r.code), m); s.position.set(x, h, 0); s.scale.setScalar(0.9); F.pod.add(s); F.statues.push(s); } });
      const k = FM.king;
      F.kingT.userData.draw((c, w, h) => plate(c, w, h, '👑', k ? short(k.name) : 'The throne is empty', k ? 'average ' + k.avg + '%' : ''));
      if (k) { const s = statue(lookFor(k.code), MAT.gold, true); s.position.set(0, 0.25, 0.08); F.throne.add(s); F.statues.push(s); }
      setSub(H.st.podium, FM.last ? 'Week ' + String(FM.last.i + 1).padStart(2, '0') : '');
      setSub(F.st.throne, k ? short(k.name) + ' · ' + k.avg + '%' : 'Empty — top the leaderboard');
    },
    setProgrammes(P) {
      const Mi = rooms.mission; Mi.plan.t.userData.draw((c, w, h) => drawPlan(c, w, h, P));
      const ws = P.weeks || [], cur = ws[P.cur] || {}, t = Date.now(), msv = v => (v && v.toMillis ? v.toMillis() : v && v.seconds != null ? v.seconds * 1e3 : +new Date(v) || 0);
      const Q = P.quests || [], open = Q.find(w => t >= msv(w.openAt) && t <= msv(w.closeAt)), soon = Q.find(w => t < msv(w.openAt));
      const qDone = open && open.att && (open.att.done || t > msv(open.att.startedAt) + ((+open.minutes || 20) + 2) * 6e4);
      const q = Mi.st.quest; q.tex.userData.draw((c, w, h) => drawKiosk(c, w, h, q.color, q.icon, q.title, open ? [open.title || 'This week', qDone ? '✓ Done this week' : 'Open now — play!'] : soon ? [soon.title || 'Next island', 'Opens soon'] : ['No island open', 'Practise old ones'], open && !qDone));
      setSub(q, open ? (qDone ? 'Done this week ✓' : 'Open now!') : soon ? 'Next one soon' : 'Island Quest', open && !qDone ? 'live' : '');
      const pu = (P.journey.pu || {})[P.cur], pDone = pu && Array.isArray(pu.ok) && pu.ok.length >= 5;
      const p = Mi.st.power; p.tex.userData.draw((c, w, h) => drawKiosk(c, w, h, p.color, p.icon, p.title, [cur.title || 'This week', pDone ? '✓ Power-Up done' : '5 quick MCQs waiting', cur.paper && cur.paper.url ? 'Weekend paper this week' : ''], !pDone));
      setSub(p, pDone ? 'Done this week ✓' : 'Not done yet', pDone ? '' : 'live');
      const C = (P.cps || []).filter(c => !['cancelled', 'archived'].includes(c.stage) && !(P.cpMarks || {})[c.id]), c0 = C[0];
      const cp = Mi.st.cp; cp.tex.userData.draw((c, w, h) => drawKiosk(c, w, h, cp.color, cp.icon, cp.title, c0 ? ['Checkpoint ' + String(c0.n || '').padStart(2, '0'), c0.title || '', c0.mine && c0.mine.openA ? 'Your date is set' : 'Date coming soon'] : ['No checkpoint planned', 'Keep revising!']));
      setSub(cp, c0 ? 'Checkpoint ' + String(c0.n || '').padStart(2, '0') : 'Nothing planned');
      Mi.st.stats.ring.userData.draw((c, w, h) => drawRing(c, w, h, P));
      setSub(Mi.st.stats, P.rank ? P.rank[1] + ' · ' + (P.coins || 0).toLocaleString() + ' coins' : '');
      setSub(Mi.st.plan, cur.title ? 'Now: ' + cur.title : '');
    },
    refreshBest() { rooms.arcade.best.t.userData.draw(drawBest); },
    pause() { running = false; renderer.setAnimationLoop(null); },
    resume() { if (!running) { running = true; clock.getDelta(); renderer.setAnimationLoop(loop); } },
    dispose() { stopFanfare(); renderer.setAnimationLoop(null); ro.disconnect(); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); renderer.dispose(); host.innerHTML = ''; },
  };
}
