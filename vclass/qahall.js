/* ============================================================
   EICT Virtual Academy — the Q&A Hall (3D).
   A half-circle lecture theatre: rows of seats rise from the
   bottom to the top, all facing a low stage where sir stands at a
   wide chalkboard. When a question is answered, sir writes the
   notes on the left of the board and draws the diagrams on the
   right, step by step, then turns to the class to talk.
   ============================================================ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildCharacter, fromLook, decodeLook, byId, TEACHER } from './avatars.js';

const C = new THREE.Vector3(0, 0, -5);                 /* the centre of the half circle (the stage) */
const ROWS = [4.6, 5.9, 7.2, 8.5, 9.8], RISE = 0.42, SPAN = 1.12;   /* row radii, step height, half-angle (rad) */
const BOARD = { x: 0, y: 2.45, z: -8.7, w: 7.6, h: 3.7 };
export const SEATS = [];
ROWS.forEach((r, i) => {
  const n = Math.max(5, Math.floor((2 * SPAN * r) / 0.95));
  for (let k = 0; k < n; k++) {
    const a = -SPAN + ((k + 0.5) / n) * 2 * SPAN, y = i * RISE + 0.25;
    SEATS.push({ id: `q${i}s${k}`, row: i, a, x: C.x + Math.sin(a) * (r + 0.15), z: C.z + Math.cos(a) * (r + 0.15), y, ry: a + Math.PI });
  }
});
/* front rows first, the middle of each row first */
export const SEAT_ORDER = [...SEATS].sort((p, q) => p.row - q.row || Math.abs(p.a) - Math.abs(q.a)).map(s => s.id);
const seatById = id => SEATS.find(s => s.id === id);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.canvas = c; draw && draw(c.getContext('2d'), w, h); return t;
}

export async function createQAHall(host, opt = {}) {
  const hi = opt.quality !== 'low';
  const renderer = new THREE.WebGLRenderer({ antialias: hi, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hi ? 2 : 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = hi; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer(); labels.domElement.className = 'labels'; host.appendChild(labels.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1a1512');
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80);
  const M = (c, r = 0.7, x) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, x || {}));
  const MAT = { wood: M('#8a5a36', 0.5), woodL: M('#b07a4a', 0.5), carpet: M('#3b2f4a', 0.95), wall: M('#2a2230', 0.9), seat: M('#a3283a', 0.85), metal: M('#9aa3ad', 0.3, { metalness: 0.8 }), stage: M('#5a3a24', 0.45), trim: M('#d4a14a', 0.35, { metalness: 0.7 }) };

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight('#ffeedd', '#3a2a30', hi ? 0.5 : 0.95));
  const key = new THREE.DirectionalLight('#fff2e0', hi ? 1.4 : 1.0); key.position.set(3, 12, 8); key.target.position.set(0, 0, -3);
  if (hi) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 30 }); }
  scene.add(key, key.target);
  if (hi) { const s = new THREE.SpotLight('#fff1d6', 40, 16, 0.5, 0.6, 1.2); s.position.set(0, 7, 1); s.target.position.set(0, 1.5, -7.5); scene.add(s, s.target); }
  else { const p = new THREE.PointLight('#fff1d6', 10, 10, 2); p.position.set(0, 4, -4); scene.add(p); }

  /* ---------- the room ---------- */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 26), MAT.carpet); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallG = new THREE.CylinderGeometry(12.5, 12.5, 8, 64, 1, true, Math.PI / 2 + 0.25, Math.PI * 2 - 0.5);
  const wall = new THREE.Mesh(wallG, M('#3a2a33', 0.9, { side: THREE.BackSide })); wall.position.set(C.x, 4, C.z); scene.add(wall);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), M('#2c2027', 0.9)); back.position.set(0, 4, -9.3); scene.add(back);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(13, 48), M('#151015', 1)); ceil.rotation.x = Math.PI / 2; ceil.position.set(C.x, 8, C.z); scene.add(ceil);
  /* warm wall lights around the room */
  for (let k = 0; k < 10; k++) { const a = -2.3 + k * 0.51; const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), M('#ffd9a0', 0.3, { emissive: '#ffcc80', emissiveIntensity: 2 })); l.position.set(C.x + Math.sin(a) * 12.3, 3.2, C.z + Math.cos(a) * 12.3); scene.add(l); }

  /* the tiers: each row is a curved step, with a long curved desk */
  const sector = (r0, r1, a0, a1) => { const s = new THREE.Shape(), N = 40;
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * (i / N); s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r1, -Math.cos(a) * r1); }
    for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * (i / N); s.lineTo(Math.sin(a) * r0, -Math.cos(a) * r0); } return s; };
  const ext = (shape, depth) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g; };
  ROWS.forEach((r, i) => {
    const h = i * RISE + 0.25;
    const step = new THREE.Mesh(ext(sector(r - 0.75, (ROWS[i + 1] || r + 1.4) - 0.75 + (i === ROWS.length - 1 ? 0.6 : 0), -SPAN - 0.12, SPAN + 0.12), h), MAT.wood); step.position.copy(C); step.receiveShadow = true; step.castShadow = hi; scene.add(step);
    const edge = new THREE.Mesh(ext(sector(r - 0.77, r - 0.72, -SPAN - 0.12, SPAN + 0.12), h + 0.02), MAT.trim); edge.position.copy(C); scene.add(edge);
    const desk = new THREE.Mesh(ext(sector(r - 0.62, r - 0.32, -SPAN, SPAN), 0.05), MAT.woodL); desk.position.set(C.x, h + 0.74, C.z); desk.castShadow = hi; desk.receiveShadow = true; scene.add(desk);
    const front = new THREE.Mesh(ext(sector(r - 0.64, r - 0.6, -SPAN, SPAN), 0.72), MAT.wood); front.position.set(C.x, h + 0.02, C.z); scene.add(front);
  });
  /* the chairs: instanced, all facing the stage */
  const seatG = new RoundedBoxGeometry(0.46, 0.08, 0.42, 2, 0.03), backG = new RoundedBoxGeometry(0.46, 0.5, 0.06, 2, 0.03), legG = new THREE.CylinderGeometry(0.03, 0.04, 0.42, 8);
  const seats = new THREE.InstancedMesh(seatG, MAT.seat, SEATS.length), backs = new THREE.InstancedMesh(backG, MAT.seat, SEATS.length), legs = new THREE.InstancedMesh(legG, MAT.metal, SEATS.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), off = new THREE.Vector3();
  SEATS.forEach((s, i) => {
    q.setFromEuler(e.set(0, s.ry, 0));
    seats.setMatrixAt(i, m4.compose(new THREE.Vector3(s.x, s.y + 0.44, s.z), q, one));
    off.set(0, 0.72, -0.22).applyQuaternion(q); backs.setMatrixAt(i, m4.compose(new THREE.Vector3(s.x + off.x, s.y + off.y, s.z + off.z), q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0))), one));
    legs.setMatrixAt(i, m4.compose(new THREE.Vector3(s.x, s.y + 0.21, s.z), q, one));
  });
  [seats, backs, legs].forEach(m => { m.castShadow = hi; m.receiveShadow = true; scene.add(m); });
  seats.userData.pick = true;

  /* the stage and the board */
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 0.3, 48, 1, false, -Math.PI / 2, Math.PI), MAT.stage); stage.position.set(C.x, 0.15, C.z); stage.receiveShadow = true; scene.add(stage);
  const stage2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 3.7), MAT.stage); stage2.position.set(0, 0.15, -6.85); stage2.receiveShadow = true; scene.add(stage2);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.03, 8, 48, Math.PI), MAT.trim); rim.rotation.set(Math.PI / 2, 0, Math.PI); rim.position.set(C.x, 0.3, C.z); scene.add(rim);
  const BT = canvasTex(1280, 640, (c, w, h) => chalkBg(c, w, h));
  const boardG = new THREE.Group(); boardG.position.set(BOARD.x, BOARD.y, BOARD.z); scene.add(boardG);
  const frame = new THREE.Mesh(new RoundedBoxGeometry(BOARD.w + 0.3, BOARD.h + 0.3, 0.1, 3, 0.04), M('#6b4423', 0.5)); boardG.add(frame);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), new THREE.MeshBasicMaterial({ map: BT, toneMapped: false })); scr.position.z = 0.055; boardG.add(scr);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(BOARD.w * 0.8, 0.05, 0.14), M('#6b4423', 0.5)); tray.position.set(0, -BOARD.h / 2 - 0.18, 0.08); boardG.add(tray);
  for (let i = 0; i < 4; i++) { const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 8), M(['#ffffff', '#ffd166', '#7dd3fc', '#f9a8d4'][i], 0.8)); ch.rotation.z = Math.PI / 2; ch.position.set(-1.2 + i * 0.2, -BOARD.h / 2 - 0.14, 0.1); boardG.add(ch); }
  const lectern = new THREE.Mesh(new RoundedBoxGeometry(0.7, 1.1, 0.5, 2, 0.04), MAT.wood); lectern.position.set(2.6, 0.85, -5.6); lectern.castShadow = hi; scene.add(lectern);
  const signT = canvasTex(1024, 128, (c, w) => { c.fillStyle = '#ffd166'; c.font = '700 84px "Chakra Petch", system-ui'; c.textAlign = 'center'; c.fillText('Q & A  HALL', w / 2, 96); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.45), new THREE.MeshBasicMaterial({ map: signT, transparent: true, toneMapped: false })); sign.position.set(0, BOARD.y + BOARD.h / 2 + 0.55, BOARD.z + 0.05); scene.add(sign);

  /* ---------- sir ---------- */
  const sir = buildCharacter(THREE, TEACHER); sir.position.set(0, 0.3, -6.3); scene.add(sir);
  const sirA = sir.userData.anim; const sirTo = new THREE.Vector3().copy(sir.position); let sirFace = 0, sirWrite = false, sirTalk = false;
  const sirTag = tag('Sir', 'sir'); sir.userData.head.add(sirTag);

  /* ---------- the board's drawing ---------- */
  const B = { title: '', notes: [], code: '', shapes: [], anim: null, dirty: true, recap: '', funny: false, q: null };
  function chalkBg(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d3b2c'); g.addColorStop(1, '#163023'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; c.fillRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 120, 2 + Math.random() * 6); } }
  const COL = { white: '#f4f4ef', yellow: '#ffe28a', cyan: '#9fe3ff', green: '#a7f3c0', pink: '#ffb3d1', orange: '#ffc285' };
  const FONT = '"Chakra Petch", "Noto Sans Sinhala", "Iskoola Pota", system-ui';
  const wrap = (c, t, maxW) => { const out = []; let line = ''; for (const w of String(t).split(/\s+/)) { const tryL = line ? line + ' ' + w : w; if (c.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; } if (line) out.push(line); return out; };
  /* draw everything, with the newest item only partly done (p = 0…1) */
  function paint(p = 1) {
    const c = BT.userData.canvas.getContext('2d'), w = 1280, h = 640; chalkBg(c, w, h);
    c.textBaseline = 'alphabetic'; c.lineCap = 'round'; c.lineJoin = 'round';
    /* title */
    c.fillStyle = '#ffe28a'; c.font = `700 40px ${FONT}`; c.fillText((B.funny ? '😄 ' : '') + (B.title || ''), 34, 56);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 74); c.lineTo(w - 30, 74); c.stroke();
    c.beginPath(); c.moveTo(700, 86); c.lineTo(700, h - 20); c.setLineDash([6, 10]); c.stroke(); c.setLineDash([]);
    if (B.q) { c.fillStyle = '#9fe3ff'; c.font = `500 26px ${FONT}`; wrap(c, B.q, 620).slice(0, 4).forEach((l, i) => c.fillText(l, 34, 120 + i * 36)); }
    /* the notes, left */
    const items = B.notes, last = items.length - 1;
    let y = B.q ? 120 + Math.min(4, wrap(c, B.q, 620).length) * 36 + 16 : 118;
    items.forEach((it, i) => {
      const part = i === last && B.anim === 'note' ? p : 1;
      if (it.k === 'code') {
        c.font = `500 22px "IBM Plex Mono", monospace`; const L = it.t.split('\n').slice(0, 9);
        const shown = Math.floor(L.join('\n').length * part); let n = 0;
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(30, y - 26, 650, L.length * 28 + 14);
        L.forEach((l, j) => { const s = l.slice(0, Math.max(0, shown - n)); n += l.length + 1; c.fillStyle = '#a7f3c0'; c.fillText(s, 44, y + j * 28); });
        y += L.length * 28 + 22; return;
      }
      c.font = `${it.k === 'recap' ? 700 : 500} ${it.k === 'recap' ? 28 : 30}px ${FONT}`;
      c.fillStyle = it.k === 'recap' ? '#ffe28a' : it.k === 'funny' ? '#ffb3d1' : '#f4f4ef';
      const lines = wrap(c, it.t, 640), total = lines.join(' ').length; let shown = Math.floor(total * part);
      lines.forEach(l => { c.fillText(l.slice(0, Math.max(0, shown)), 40, y); shown -= l.length + 1; y += 40; });
      y += 6;
    });
    /* the drawings, right: a 100 × 100 grid in a 540 × 520 box */
    const ox = 725, oy = 100, S = 5.3, X = v => ox + Math.max(0, Math.min(100, +v || 0)) * S, Y = v => oy + Math.max(0, Math.min(100, +v || 0)) * S;
    B.shapes.forEach((s, i) => {
      const part = i === B.shapes.length - 1 && B.anim === 'shape' ? p : 1, col = COL[s.color] || COL.white;
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4;
      const label = (t, x, y2) => { if (!t || part < 0.95) return; c.font = `600 22px ${FONT}`; c.textAlign = 'center'; c.fillText(String(t).slice(0, 20), x, y2); c.textAlign = 'left'; };
      if (s.shape === 'box') { const x = X(s.x), yy = Y(s.y), ww = (+s.w || 10) * S, hh = (+s.h || 8) * S; const per = 2 * (ww + hh), d = per * part;
        c.beginPath(); c.moveTo(x, yy); const seg = [[x + ww, yy], [x + ww, yy + hh], [x, yy + hh], [x, yy]]; let left = d, px = x, py = yy;
        for (const [nx, ny] of seg) { const L = Math.hypot(nx - px, ny - py); if (left >= L) { c.lineTo(nx, ny); left -= L; px = nx; py = ny; } else { c.lineTo(px + (nx - px) * (left / L), py + (ny - py) * (left / L)); break; } }
        c.stroke(); label(s.text, x + ww / 2, yy + hh / 2 + 8); }
      else if (s.shape === 'circle') { const r = Math.max(2, +s.w || 6) * S; c.beginPath(); c.arc(X(s.x), Y(s.y), r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); c.stroke(); label(s.text, X(s.x), Y(s.y) + 8); }
      else if (s.shape === 'arrow' || s.shape === 'line') {
        const x1 = X(s.x), y1 = Y(s.y), x2 = x1 + (X(s.x2) - x1) * part, y2 = y1 + (Y(s.y2) - y1) * part;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        if (s.shape === 'arrow' && part > 0.9) { const a = Math.atan2(y2 - y1, x2 - x1); c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - 16 * Math.cos(a - 0.45), y2 - 16 * Math.sin(a - 0.45)); c.moveTo(x2, y2); c.lineTo(x2 - 16 * Math.cos(a + 0.45), y2 - 16 * Math.sin(a + 0.45)); c.stroke(); }
        label(s.text, (x1 + X(s.x2)) / 2, (y1 + Y(s.y2)) / 2 - 10);
      }
      else if (s.shape === 'label') { c.font = `600 24px ${FONT}`; c.fillText(String(s.text || '').slice(0, Math.ceil(String(s.text || '').length * part)), X(s.x), Y(s.y)); }
    });
    BT.needsUpdate = true;
  }

  /* ---------- people in the hall ---------- */
  const people = new Map();
  function tag(name, k) { const d = document.createElement('div'); d.className = 'tag' + (k ? ' ' + k : ''); d.innerHTML = '<b></b>'; d.querySelector('b').textContent = name; const o = new CSS2DObject(d); o.position.set(0, 0.36, 0); return o; }
  function place(P, sid) {
    const s = seatById(sid); if (!s) { P.obj.visible = false; return; }
    P.obj.visible = true; P.obj.position.set(s.x, s.y, s.z); P.obj.rotation.y = s.ry; P.seat = sid; P.anim.set('sit');
  }
  function upsert(uid, p, mine) {
    let P = people.get(uid);
    const key = (p.lk || '') + '|' + (p.av || '');
    if (P && P.key !== key) { remove(uid); P = null; }
    if (!P) {
      const a = p.lk ? fromLook(decodeLook(p.lk) || {}, p.n) : byId(p.av || 'b1'), obj = buildCharacter(THREE, a);
      scene.add(obj); const L = tag(p.n || 'Student', mine ? 'me' : ''); obj.userData.head.add(L);
      P = { uid, obj, anim: obj.userData.anim, label: L, key, mine: !!mine, seat: null }; people.set(uid, P);
      for (let i = 0; i < 20; i++) P.anim.update(0.1, i * 0.1);
    }
    P.label.element.querySelector('b').textContent = p.n || 'Student';
    P.label.element.classList.toggle('asking', !!p.asking);
    P.anim.hand(!!p.asking);
    if (p.seat !== P.seat) place(P, p.seat);
    return P;
  }
  function remove(uid) { const P = people.get(uid); if (!P) return; P.label.element.remove(); P.obj.removeFromParent(); if (P.obj.userData.dispose) P.obj.userData.dispose(); people.delete(uid); }

  /* ---------- camera: from my seat, looking at the board; or straight at the board ---------- */
  let view = 'seat', yaw = 0, pitch = 0, mySeat = null;
  const look = new THREE.Vector3(), camTo = new THREE.Vector3(), lookTo = new THREE.Vector3(BOARD.x, BOARD.y - 0.2, BOARD.z);
  function camTarget() {
    if (view === 'board' || !mySeat) {
      const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, asp = w / h;
      const need = Math.max(BOARD.h / 2 / Math.tan((camera.fov * Math.PI) / 360), (BOARD.w / 2) / (Math.tan((camera.fov * Math.PI) / 360) * asp)) * 1.12;
      camTo.set(BOARD.x, BOARD.y, BOARD.z + need); lookTo.set(BOARD.x, BOARD.y, BOARD.z); return;
    }
    const s = seatById(mySeat), fx = Math.sin(s.ry), fz = Math.cos(s.ry);
    camTo.set(s.x - fx * 0.55, s.y + 1.55, s.z - fz * 0.55);
    const dx = BOARD.x - camTo.x, dz = BOARD.z - camTo.z, base = Math.atan2(dx, dz), d = Math.hypot(dx, dz);
    const a = base + yaw, py = BOARD.y - 0.4 - camTo.y + Math.tan(pitch) * d;
    lookTo.set(camTo.x + Math.sin(a) * d, camTo.y + py, camTo.z + Math.cos(a) * d);
  }

  /* ---------- input: drag to look around, tap a free seat to move there ---------- */
  const el = renderer.domElement, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null, moved = 0;
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; moved = 0; });
  el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; moved += Math.abs(dx) + Math.abs(dy); down = [e.clientX, e.clientY];
    if (view === 'seat') { yaw = Math.max(-1.2, Math.min(1.2, yaw - dx * 0.004)); pitch = Math.max(-0.5, Math.min(0.5, pitch - dy * 0.003)); } });
  el.addEventListener('pointerup', e => {
    const was = down; down = null; if (!was || moved > 8) return;
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(seats, false)[0]; if (h && opt.onSeat) opt.onSeat(SEATS[h.instanceId].id);
  });

  /* ---------- the loop ---------- */
  const clock = new THREE.Clock(); let animT = 0, animDur = 0, animDone = null, lastPaint = 0;
  function loop() {
    const raw = clock.getDelta(), dt = Math.min(0.1, raw), t = clock.elapsedTime;
    /* the board's current stroke */
    if (B.anim) { animT += raw; const p = Math.min(1, animT / animDur);
      if (t - lastPaint > 0.05 || p >= 1) { paint(p); lastPaint = t; }
      if (p >= 1) { B.anim = null; const d = animDone; animDone = null; d && d(); } }
    else if (B.dirty) { paint(1); B.dirty = false; }
    /* sir: walks to where he writes, faces the board while writing, the class while talking */
    const dx = sirTo.x - sir.position.x, dz = sirTo.z - sir.position.z, d = Math.hypot(dx, dz);
    if (d > 0.03) { const st = Math.min(d, 1.6 * Math.min(0.5, raw)); sir.position.x += (dx / d) * st; sir.position.z += (dz / d) * st; sirA.set('walk'); sirA.speed(1.6); sirFace = Math.atan2(dx, dz); }
    else { sirA.set('idle'); sirFace = sirWrite ? Math.PI : 0; }
    let dr = sirFace - sir.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); sir.rotation.y += dr * Math.min(1, dt * 6);
    sirA.hand(sirWrite && d <= 0.03); sirA.update(dt, t);
    if (sirTalk && !sirWrite) sir.userData.head.rotation.x += Math.sin(t * 9) * 0.03;
    for (const P of people.values()) { P.anim.update(dt, t); if (P.mine) P.label.visible = view !== 'seat'; }   /* my own name tag would sit in the middle of my view */
    camTarget(); camera.position.lerp(camTo, Math.min(1, dt * 4)); look.lerp(lookTo, Math.min(1, dt * 5)); camera.lookAt(look);
    renderer.render(scene, camera); labels.render(scene, camera);
  }
  function resize() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h); labels.setSize(w, h); camera.aspect = w / h; camera.fov = w < h ? 70 : 58; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();
  camTarget(); camera.position.copy(camTo); look.copy(lookTo);
  paint(1); renderer.setAnimationLoop(loop);

  /* one board item, drawn over `ms`, sir writing it */
  function stroke(kind, ms) { return new Promise(res => { B.anim = kind; animT = 0; animDur = Math.max(0.15, ms / 1000); animDone = res; sirWrite = true; sirTo.set(kind === 'shape' ? 2.0 : -2.0, 0.3, -7.6); }); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let token = 0;
  return {
    seats: SEATS, order: SEAT_ORDER,
    upsert, remove, people,
    setMine(sid) { mySeat = sid; },
    setView(v) { view = v === 'board' ? 'board' : 'seat'; yaw = 0; pitch = 0; }, get view() { return view; },
    /* the board between answers */
    idle(title, sub) { token++; B.title = title || 'Ask sir anything about ICT'; B.q = sub || null; B.notes = []; B.shapes = []; B.funny = false; B.anim = null; B.dirty = true; sirWrite = false; sirTalk = false; sirTo.set(0, 0.3, -6.3); },
    question(name, q) { token++; B.title = name + ' asks:'; B.q = q; B.notes = [{ k: 'text', t: '… sir is thinking' }]; B.shapes = []; B.funny = false; B.anim = null; B.dirty = true; sirWrite = false; sirTo.set(0.4, 0.3, -6.0); },
    /* write one step of an answer; resolves when the writing is done */
    async step(st, { title, q, funny, fresh } = {}) {
      const my = ++token;
      if (fresh) { B.notes = []; B.shapes = []; }
      if (funny) { B.shapes = []; B.notes = []; B.funny = true; }
      if (title != null) B.title = title; if (q !== undefined) B.q = q; B.dirty = true;
      const lines = (st.write || []).filter(Boolean).slice(0, 5);
      if (funny) { B.notes.push({ k: 'funny', t: st.say || '' }); await stroke('note', 900); if (my !== token) return; }
      /* when the notes fill the left side, a fresh page */
      if (B.notes.length + lines.length > 9) { B.notes = B.notes.slice(-2); }
      for (const l of lines) { B.notes.push({ k: 'text', t: l }); await stroke('note', 250 + l.length * 32); if (my !== token) return; }
      if (st.code) { B.notes.push({ k: 'code', t: st.code }); await stroke('note', 400 + st.code.length * 18); if (my !== token) return; }
      for (const s of (st.draw || []).slice(0, 12)) { B.shapes.push(s); await stroke('shape', s.shape === 'label' ? 500 : 700); if (my !== token) return; }
      sirWrite = false; sirTo.set(0, 0.3, -6.0);
    },
    recap(t) { if (t) { B.notes.push({ k: 'recap', t: '★ ' + t }); B.dirty = true; } },
    /* the whole answer at once (someone who walks in late) */
    showAll(a, name, q) {
      token++; B.anim = null; B.title = a.title || ''; B.q = name ? name + ': ' + q : q; B.notes = []; B.shapes = []; B.funny = false;
      for (const st of a.steps || []) { (st.write || []).forEach(t => B.notes.push({ k: 'text', t })); if (st.code) B.notes.push({ k: 'code', t: st.code }); (st.draw || []).forEach(s => B.shapes.push(s)); }
      B.notes = B.notes.slice(-9); if (a.recap) B.notes.push({ k: 'recap', t: '★ ' + a.recap }); B.dirty = true; sirWrite = false;
    },
    talk(on) { sirTalk = !!on; },
    stop() { token++; B.anim = null; sirWrite = false; sirTalk = false; },
    wait,
    dispose() { renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); host.innerHTML = ''; },
  };
}
