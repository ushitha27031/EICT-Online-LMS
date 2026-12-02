/* ============================================================
   EICT Virtual Academy — students' looks.
   The twelve ready-made looks are starting points; every part
   can then be changed: clothes (T-shirt, shirt, polo, hoodie,
   blouse, frock; trousers, jeans, shorts, skirt) and their
   colours, hair style and colour, skin, face shape, height,
   build and glasses. The same numbers draw the portrait and
   build the 3D character, so what you pick is what walks in.
   Looks 1, 2, 3, 4 and 7 are the original EICT avatars.
   ============================================================ */

export const AVATARS = [
  { id: 'b1', g: 'boy',  label: 'Teal tee',        skin: '#d49b74', hair: 'short',  hc: '#302822', top: '#237f92', kind: 'tee',    legs: '#2d3a4a' },
  { id: 'b2', g: 'boy',  label: 'Purple tee',      skin: '#9c654a', hair: 'short',  hc: '#302822', top: '#735b9a', kind: 'tee',    legs: '#3a3a40' },
  { id: 'b3', g: 'boy',  label: 'Blue tee, specs', skin: '#f1bd92', hair: 'short',  hc: '#302822', top: '#385d9b', kind: 'tee',    legs: '#40362e', glasses: 1 },
  { id: 'b4', g: 'boy',  label: 'Rust tee',        skin: '#79503b', hair: 'short',  hc: '#302822', top: '#b86d43', kind: 'tee',    legs: '#283344' },
  { id: 'b5', g: 'boy',  label: 'Green hoodie',    skin: '#c68a62', hair: 'curly',  hc: '#231c18', top: '#4d7c4f', kind: 'hoodie', legs: '#2b2f36' },
  { id: 'b6', g: 'boy',  label: 'Grey polo',       skin: '#a8704f', hair: 'side',   hc: '#1f1a17', top: '#5c6670', kind: 'polo',   legs: '#1f2b3d' },
  { id: 'g1', g: 'girl', label: 'Rose top',        skin: '#d49b74', hair: 'long',   hc: '#302822', top: '#9a537a', kind: 'blouse', legs: '#2d3a4a' },
  { id: 'g2', g: 'girl', label: 'Mustard frock',   skin: '#8d5a3f', hair: 'pony',   hc: '#211a16', top: '#c99a2e', kind: 'frock',  legs: '#34303a' },
  { id: 'g3', g: 'girl', label: 'Navy, specs',     skin: '#f0c09a', hair: 'bob',    hc: '#3a2a20', top: '#2f4a7a', kind: 'shirt',  legs: '#4a3f36', glasses: 1 },
  { id: 'g4', g: 'girl', label: 'Maroon, braid',   skin: '#b37650', hair: 'braid',  hc: '#1c1613', top: '#8a3b4a', kind: 'blouse', legs: '#283344', bottom: 'skirt' },
  { id: 'g5', g: 'girl', label: 'Mint cardigan',   skin: '#e0a880', hair: 'bun',    hc: '#2b211b', top: '#3f8f80', kind: 'hoodie', legs: '#33302d' },
  { id: 'g6', g: 'girl', label: 'Lavender, waves', skin: '#6e4632', hair: 'wavy',   hc: '#1a1411', top: '#7b6bb0', kind: 'frock',  legs: '#2b2f36' },
];
/* sir's own character: only sir's account can be him */
export const TEACHER = { id: 't1', g: 'teacher', label: 'Sir', skin: '#c68a62', hair: 'side', hc: '#1f1a17', top: '#f3f5f8', kind: 'shirt', legs: '#2b2f36', glasses: 1, tie: '#12355b' };
export const byId = id => (id === 't1' ? TEACHER : AVATARS.find(a => a.id === id) || AVATARS[0]);

/* ---------------- what can be chosen ---------------- */
export const OPTIONS = {
  skin:  ['#f6d1b0', '#f1bd92', '#e0a880', '#d49b74', '#c68a62', '#b37650', '#a8704f', '#9c654a', '#8d5a3f', '#79503b', '#6e4632', '#553424'],
  face:  [['oval', 'Oval'], ['round', 'Round'], ['long', 'Long'], ['square', 'Square']],
  hair:  [['short', 'Short'], ['side', 'Side part'], ['curly', 'Curly'], ['buzz', 'Buzz cut'], ['long', 'Long'], ['wavy', 'Waves'], ['bob', 'Bob'], ['pony', 'Ponytail'], ['braid', 'Braid'], ['bun', 'Bun']],
  hc:    ['#161210', '#302822', '#4a3426', '#6b4423', '#8a5a2b', '#5a2230', '#b8894f', '#8c8c8c'],
  top:   [['tee', 'T-shirt'], ['shirt', 'Shirt'], ['polo', 'Polo'], ['hoodie', 'Hoodie'], ['blouse', 'Blouse'], ['frock', 'Frock']],
  bottom:[['trousers', 'Trousers'], ['jeans', 'Jeans'], ['shorts', 'Shorts'], ['skirt', 'Skirt']],
  cloth: ['#f3f5f8', '#1f2937', '#237f92', '#385d9b', '#2f4a7a', '#4d7c4f', '#3f8f80', '#c99a2e', '#b86d43', '#8a3b4a', '#9a537a', '#7b6bb0', '#e46a8b', '#5c6670', '#2d3a4a', '#40362e'],
  height:[0.9, 0.95, 1, 1.05, 1.1],
  build: [0.85, 0.95, 1, 1.1, 1.22],
};
const LONG = new Set(['long', 'wavy', 'bob', 'pony', 'braid', 'bun']);
const enumOf = (k, v, d) => (OPTIONS[k].some(o => (Array.isArray(o) ? o[0] : o) === v) ? v : d);
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : d);
const num = (v, lo, hi, d) => { const n = +v; return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

/* a look = the choices, small enough to share with the class */
export function lookOf(a) {
  return { sk: a.skin, fc: a.face || 'oval', hr: a.hair, hc: a.hc, tp: a.kind, tc: a.top, bt: a.bottom || (a.kind === 'frock' ? 'skirt' : 'trousers'), bc: a.legs, gl: a.glasses ? 1 : 0, ht: a.H || 1, bd: a.W || 1 };
}
export function cleanLook(l) {
  l = l || {};
  return {
    sk: hex(l.sk, '#d49b74'), fc: enumOf('face', l.fc, 'oval'), hr: enumOf('hair', l.hr, 'short'), hc: hex(l.hc, '#302822'),
    tp: enumOf('top', l.tp, 'tee'), tc: hex(l.tc, '#237f92'), bt: enumOf('bottom', l.bt, 'trousers'), bc: hex(l.bc, '#2d3a4a'),
    gl: l.gl ? 1 : 0, ht: num(l.ht, 0.9, 1.1, 1), bd: num(l.bd, 0.85, 1.22, 1),
  };
}
export const encodeLook = l => JSON.stringify(cleanLook(l));
export function decodeLook(s) { try { return cleanLook(typeof s === 'string' ? JSON.parse(s) : s); } catch (e) { return null; } }
/* a look → the description the portrait and the 3D builder use */
export function fromLook(l, label) {
  l = cleanLook(l);
  return { id: 'x', g: LONG.has(l.hr) ? 'girl' : 'boy', label: label || 'My look', skin: l.sk, face: l.fc, hair: l.hr, hc: l.hc, kind: l.tp, top: l.tc,
           bottom: l.tp === 'frock' ? 'skirt' : l.bt, legs: l.bc, glasses: l.gl, H: l.ht, W: l.bd };
}

/* ---------------- portraits (SVG) ---------------- */
const FRONT = 'M51 53Q42 12 80 13Q115 12 111 49Q93 34 75 35Q64 47 51 53';
export function portrait(a) {
  const W = a.W || 1, sx = x => (80 + (x - 80) * W).toFixed(1);
  const back = {
    long:  `<rect x="45" y="19" width="70" height="84" rx="30" fill="${a.hc}"/>`,
    wavy:  `<path d="M44 40Q40 70 46 96Q52 106 60 98Q66 108 74 100H86Q94 108 100 98Q108 106 114 96Q120 70 116 40Q112 16 80 16Q48 16 44 40Z" fill="${a.hc}"/>`,
    bob:   `<path d="M47 44Q46 16 80 15Q114 16 113 44V74Q113 82 104 82H56Q47 82 47 74Z" fill="${a.hc}"/>`,
    braid: `<rect x="49" y="20" width="62" height="58" rx="28" fill="${a.hc}"/><g fill="${a.hc}"><ellipse cx="107" cy="80" rx="7" ry="8"/><ellipse cx="108" cy="93" rx="6.5" ry="7.5"/><ellipse cx="109" cy="105" rx="6" ry="7"/></g><circle cx="109" cy="113" r="3" fill="#c0392b"/>`,
    pony:  `<path d="M106 30Q128 34 124 70Q122 86 114 92Q118 70 108 52Z" fill="${a.hc}"/>`,
    bun:   `<circle cx="80" cy="14" r="12" fill="${a.hc}"/>`,
  }[a.hair] || '';
  const front = {
    curly: `<g fill="${a.hc}"><path d="M51 53Q46 22 80 16Q114 22 109 50Q95 36 80 37Q64 38 51 53"/>${[[56,30],[64,22],[74,18],[86,18],[96,22],[104,30],[60,40],[100,40],[80,24]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`,
    side:  `<path d="M51 54Q44 14 82 14Q116 16 110 50Q104 30 70 32Q58 40 51 54" fill="${a.hc}"/><path d="M70 32Q84 22 104 30" stroke="#00000022" stroke-width="2" fill="none"/>`,
    buzz:  `<path d="M53 44Q52 20 80 19Q108 20 107 44Q96 30 80 30Q64 30 53 44" fill="${a.hc}" opacity=".9"/>`,
    pony:  `<path d="M51 52Q44 14 80 14Q114 14 110 50Q98 30 80 30Q60 32 51 52" fill="${a.hc}"/>`,
    bun:   `<path d="M51 52Q44 16 80 18Q114 16 110 50Q98 30 80 30Q60 32 51 52" fill="${a.hc}"/>`,
    bob:   `<path d="M50 56Q44 16 80 16Q116 16 110 56Q104 30 80 31Q58 30 50 56" fill="${a.hc}"/>`,
    wavy:  `<path d="M51 56Q42 14 80 15Q118 14 109 56Q102 34 86 33Q70 40 51 56" fill="${a.hc}"/>`,
  }[a.hair] || `<path d="${FRONT}" fill="${a.hc}"/>`;
  const k = a.kind;
  const collar = k === 'polo' || k === 'shirt'
    ? `<path d="M68 86L80 98L92 86" stroke="#ffffff88" stroke-width="3" fill="none"/>${k === 'shirt' ? '<g fill="#ffffffaa"><circle cx="80" cy="104" r="1.6"/><circle cx="80" cy="112" r="1.6"/></g>' : ''}`
    : k === 'hoodie' ? `<path d="M62 86Q80 104 98 86" stroke="#00000030" stroke-width="5" fill="none"/><path d="M74 96v12M86 96v12" stroke="#ffffffaa" stroke-width="2"/>`
    : k === 'blouse' ? `<path d="M64 86Q80 102 96 86" stroke="#ffffffb0" stroke-width="3" fill="none"/><g fill="${a.top}" stroke="#00000018"><circle cx="${sx(40)}" cy="98" r="10"/><circle cx="${sx(120)}" cy="98" r="10"/></g>`
    : k === 'frock' ? `<path d="M66 86L80 100L94 86" stroke="#ffffffa0" stroke-width="2.5" fill="none"/><path d="M${sx(44)} 114H${sx(116)}" stroke="#00000030" stroke-width="4"/><g fill="#ffffff70"><circle cx="58" cy="106" r="2"/><circle cx="102" cy="106" r="2"/><circle cx="70" cy="116" r="2"/><circle cx="90" cy="116" r="2"/></g>` : '';
  const tie = a.tie ? `<path d="M77 88h6l2 6-5 22-5-22z" fill="${a.tie}"/>` : '';
  const specs = a.glasses ? `<g fill="none" stroke="#29333d" stroke-width="2"><rect x="59" y="46.5" width="20" height="15" rx="6"/><rect x="81" y="46.5" width="20" height="15" rx="6"/><path d="M79 52h2"/></g>` : '';
  const lash = a.g === 'girl' ? `<path d="M64 48l3 2M96 48l-3 2" stroke="#25282b" stroke-width="1.5"/>` : '';
  const f = a.face || 'oval';
  const faceSvg = f === 'round' ? `<ellipse cx="80" cy="54" rx="31" ry="31" fill="${a.skin}"/>`
    : f === 'long' ? `<ellipse cx="80" cy="52" rx="25.5" ry="36" fill="${a.skin}"/>`
    : f === 'square' ? `<path d="M52 40Q52 18 80 18Q108 18 108 40V64Q108 86 80 86Q52 86 52 64Z" fill="${a.skin}"/>`
    : `<ellipse cx="80" cy="52" rx="28" ry="34" fill="${a.skin}"/>`;
  const label = String(a.label || '').replace(/[<>&"]/g, '');
  /* the same face as the 3D character: ears, real eyes with a sparkle, brows, nose, blush and a smile */
  const fw = f === 'round' ? 31 : f === 'long' ? 25.5 : 28, dk = shadeHex(a.skin, 0.86), brow = shadeHex(a.hc, 0.8);
  const ears = `<g fill="${a.skin}"><ellipse cx="${80 - fw - 1}" cy="56" rx="5" ry="7.5"/><ellipse cx="${80 + fw + 1}" cy="56" rx="5" ry="7.5"/></g><g fill="${dk}"><ellipse cx="${80 - fw - 1}" cy="56" rx="2.4" ry="4.2"/><ellipse cx="${80 + fw + 1}" cy="56" rx="2.4" ry="4.2"/></g>`;
  const eye = x => `<ellipse cx="${x}" cy="54" rx="4.6" ry="5.6" fill="#fff"/><circle cx="${x}" cy="54.6" r="3.5" fill="#3b2416"/><circle cx="${x}" cy="54.6" r="1.7" fill="#0d0f12"/><circle cx="${x + 1.3}" cy="52.8" r="1.1" fill="#fff"/><path d="M${x - 4.8} 51.6Q${x} 47.6 ${x + 4.8} 51.6" stroke="#1d1f22" stroke-width="1.4" fill="none"/>`;
  const brows = `<path d="M63 44.5Q69 41.5 74 44" stroke="${brow}" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M86 44Q91 41.5 97 44.5" stroke="${brow}" stroke-width="2.6" stroke-linecap="round" fill="none"/>`;
  const lashes = a.g === 'girl' ? `<path d="M64.5 50.5l-2.2-1.6M95.5 50.5l2.2-1.6" stroke="#1d1f22" stroke-width="1.4" stroke-linecap="round"/>` : '';
  const nose = `<path d="M78.5 60Q80 63.5 82 61" stroke="${shadeHex(a.skin, 0.72)}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
  const blush = `<g fill="#ff7a7a" opacity=".22"><ellipse cx="65" cy="64" rx="5.5" ry="3.2"/><ellipse cx="95" cy="64" rx="5.5" ry="3.2"/></g>`;
  const mouth = `<path d="M74 69Q80 74.5 86 69" stroke="${shadeHex(a.skin, 0.55)}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
  const body = `<path d="M${sx(25)} 120Q${sx(28)} 87 66 85H94Q${sx(132)} 87 ${sx(135)} 120" fill="${a.top}"/><path d="M${sx(25)} 120Q${sx(28)} 87 66 85Q${sx(40)} 96 ${sx(38)} 120Z" fill="#000" opacity=".1"/><path d="M${sx(135)} 120Q${sx(132)} 87 94 85Q${sx(120)} 96 ${sx(122)} 120Z" fill="#000" opacity=".1"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" role="img" aria-label="${label}"><rect width="160" height="120" rx="10" fill="#dce6eb"/><circle cx="80" cy="52" r="46" fill="#c4d6dd"/><circle cx="66" cy="36" r="30" fill="#fff" opacity=".18"/>${back}${body}${collar}${tie}<rect x="69" y="71" width="22" height="23" rx="8" fill="${a.skin}"/><rect x="69" y="71" width="22" height="9" rx="4" fill="#000" opacity=".12"/>${ears}${faceSvg}${blush}${front}${brows}${eye(69)}${eye(91)}${lashes}${nose}${mouth}${specs}</svg>`;
}
const shadeHex = (hex, f) => { const n = parseInt(hex.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join(''); };

/* ---------------- 3D characters ----------------
   Stylised, soft characters: a shaped body, tapered arms and legs with round joints,
   a slightly larger head with real eyes (white, iris, pupil, a sparkle), ears, brows,
   nose and a smile. Every moving part is ONE mesh per colour (the pieces are merged
   when the character is built), so a full class of 40 stays light on phones. */
const shade = (hex, f) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
const mix = (a, b, t) => { const p = h => [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16)); const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

/* shapes and materials are shared by everybody in the room */
const GEO = new Map(), MATS = new Map();
function geo(THREE, key, make) { if (!GEO.has(key)) GEO.set(key, make()); return GEO.get(key); }
function mat(THREE, color, rough = 0.75, extra) {
  const key = color + '|' + rough + '|' + (extra ? JSON.stringify(extra) : '');
  if (!MATS.has(key)) MATS.set(key, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough, metalness: 0 }, extra || {})));
  return MATS.get(key);
}
/* a limb: round at both ends, r1 at the top, r2 at the bottom, hanging down from y = 0 */
function taper(THREE, r1, r2, len, seg = 14) {
  return geo(THREE, `tp${r1}_${r2}_${len}_${seg}`, () => {
    const V = THREE.Vector2, pts = [], N = 5;
    for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + (i / N) * Math.PI / 2; pts.push(new V(Math.max(1e-4, Math.cos(a) * r2), -len + Math.sin(a) * r2)); }
    for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI / 2; pts.push(new V(Math.max(1e-4, Math.cos(a) * r1), Math.sin(a) * r1)); }
    return new THREE.LatheGeometry(pts, seg);
  });
}
/* a turned shape from [radius, height] pairs (body, hips, skirt) */
function lathe(THREE, key, pr, seg = 28, warp) {
  return geo(THREE, key, () => { const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), seg); if (warp) { warp(g); g.computeVertexNormals(); } return g; });
}
/* merge many small pieces into one mesh per (group, colour) */
function mergeList(THREE, list) {
  let nv = 0, ni = 0;
  for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  let vo = 0, io = 0;
  for (const [g, m] of list) {
    const P = g.attributes.position, N = g.attributes.normal; nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; else for (let i = 0; i < P.count; i++) idx[io++] = vo + i;
    vo += P.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
  return out;
}

export function buildCharacter(THREE, a) {
  const k = a.kind, bottom = k === 'frock' ? 'skirt' : (a.bottom || 'trousers'), W = a.W || 1, fat = 1 + (W - 1) * 0.75;
  const girl = a.g === 'girl', sir = a.g === 'teacher';
  const M = (c, r, x) => mat(THREE, c, r, x);
  /* materials: skin with a warm glow in the shadows, cloth that reads as cloth */
  const skin = M(a.skin, 0.55, { emissive: shade(a.skin, 0.16) }), skinD = M(shade(a.skin, 0.9), 0.6, { emissive: shade(a.skin, 0.12) });
  const top = M(a.top, k === 'hoodie' ? 0.95 : 0.8), topD = M(shade(a.top, 0.8), 0.85), topL = M(mix(a.top, '#ffffff', 0.35), 0.8);
  const hair = M(a.hc, 0.48, { emissive: shade(a.hc, 0.25) }), hairD = M(shade(a.hc, 0.75), 0.55);
  const legsM = M(a.legs, bottom === 'jeans' ? 0.95 : 0.86), legsD = M(shade(a.legs, 0.78), 0.9), stitch = M('#c9a25a', 0.7);
  const shoe = M(sir ? '#2a1d16' : '#f2f2f0', sir ? 0.35 : 0.6), sole = M(sir ? '#151515' : '#d9dde2', 0.8), lace = M(sir ? '#2a1d16' : '#9aa3ad', 0.7);
  const white = M('#fbfbfb', 0.25), iris = M(['#3b2416', '#2a1a10', '#4a3020'][(a.skin.charCodeAt(2) || 0) % 3], 0.3), black = M('#0d0f12', 0.2);
  const spark = mat(THREE, '#ffffff', 1, { emissive: '#ffffff', emissiveIntensity: 1 }), lip = M(mix(shade(a.skin, 0.7), '#b3505a', girl ? 0.35 : 0.15), 0.5);
  const blush = M(mix(a.skin, '#ff7a7a', 0.35), 0.8, { transparent: true, opacity: 0.32, depthWrite: false });

  /* pieces collect per (group, material) and are merged at the end */
  const bins = new Map(), tmpE = new THREE.Euler(), tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3();
  const put = (grp, g, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    let byM = bins.get(grp); if (!byM) bins.set(grp, (byM = new Map()));
    let l = byM.get(m); if (!l) byM.set(m, (l = []));
    const mx = new THREE.Matrix4().compose(tmpV.set(...p), tmpQ.setFromEuler(tmpE.set(...r)), tmpS.set(...(typeof s === 'number' ? [s, s, s] : s)));
    l.push([g, mx]);
  };
  const sph = (r, w = 18, h = 14) => geo(THREE, `s${r}_${w}_${h}`, () => new THREE.SphereGeometry(r, w, h));
  const tor = (R, t, a2 = Math.PI * 2, rs = 8, ts = 24) => geo(THREE, `t${R}_${t}_${a2.toFixed(3)}_${rs}`, () => new THREE.TorusGeometry(R, t, rs, ts, a2));
  const box = (x, y, z, r = 0.01) => geo(THREE, `b${x}_${y}_${z}`, () => roundBox(THREE, x, y, z, r));
  const cyl = (r1, r2, h, s = 16, open = false) => geo(THREE, `c${r1}_${r2}_${h}_${s}_${open}`, () => new THREE.CylinderGeometry(r1, r2, h, s, 1, open));

  const root = new THREE.Group();          // stands on the floor, faces +Z
  const hips = new THREE.Group(); hips.position.y = 0.86; root.add(hips);
  const chest = new THREE.Group(); hips.add(chest);
  const zf = 0.7 * fat;                    // body depth

  /* ---- body: one turned shape from the waist to the neck ---- */
  const waist = girl ? 0.122 : 0.142, sh = girl ? 0.158 : 0.178;
  const loose = k === 'hoodie';             /* a hoodie hangs over the trousers */
  const bodyPr = [[waist * (loose ? 1.22 : 0.98), loose ? -0.07 : -0.03], [waist * (loose ? 1.17 : 1), 0.06], [waist * (girl ? 0.98 : 1), 0.14], [(waist + sh) / 2 + 0.006, 0.25], [sh, 0.36], [sh + 0.006, 0.42], [sh - 0.01, 0.48], [sh * 0.72, 0.53], [0.066, 0.565], [0.05, 0.575]];
  put(chest, lathe(THREE, `body${girl}${loose}`, bodyPr, 30), k === 'frock' || k === 'blouse' ? top : top, [0, 0, 0], [0, 0, 0], [W, 1, zf]);
  /* hips / the top of the trousers */
  const hipR = girl ? 0.158 : 0.152;
  const hipPr = [[0.0005, -0.062], [0.09, -0.06], [hipR * 0.94, -0.035], [hipR, 0.02], [hipR * 0.97, 0.07], [waist - 0.012, 0.13]];
  put(hips, lathe(THREE, `hip${girl}`, hipPr, 28), k === 'frock' ? top : legsM, [0, 0, 0], [0, 0, 0], [W, 1, zf * 1.05]);

  /* ---- clothes details ---- */
  if (k === 'tee' || k === 'polo' || k === 'hoodie') put(chest, tor(0.06, 0.012, Math.PI * 2, 6, 24), topD, [0, 0.555, 0.004], [Math.PI / 2 + 0.25, 0, 0], [1.05, 0.8, 1]);
  if (k === 'shirt' || k === 'polo') {
    const col = k === 'shirt' ? topL : topD;
    for (const s of [-1, 1]) put(chest, box(0.06, 0.012, 0.05, 0.005), col, [s * 0.038, 0.553, 0.07 * fat], [0.5, s * 0.35, s * 0.45]);
    put(chest, tor(0.063, 0.013, Math.PI * 1.25, 6, 20), col, [0, 0.56, -0.004], [Math.PI / 2 + 0.2, 0, Math.PI * 1.375], [1.05, 0.8, 1]);
    const btn = M(shade(a.top, 0.62), 0.4);
    for (let i = 0; i < (k === 'shirt' ? 5 : 2); i++) { const y = 0.5 - i * 0.09; put(chest, sph(0.008, 8, 6), btn, [0, y, bodyR(bodyPr, y) * zf + 0.002]); }
    if (k === 'shirt') put(chest, box(0.006, 0.36, 0.004, 0.002), topD, [0, 0.33, bodyR(bodyPr, 0.33) * zf + 0.001]);
    if (k === 'shirt' && !sir) put(chest, box(0.05, 0.055, 0.006, 0.004), topD, [-0.07 * W, 0.39, bodyR(bodyPr, 0.39) * zf - 0.004], [0, -0.35, 0]);
  }
  if (k === 'hoodie') {
    put(chest, tor(0.1, 0.045, Math.PI * 2, 10, 22), top, [0, 0.52, -0.06], [1.25, 0, 0], [1.05 * W, 1, 1]);          // the hood, resting at the back
    put(chest, box(0.17, 0.09, 0.03, 0.02), topD, [0, 0.13, bodyR(bodyPr, 0.13) * zf - 0.006], [0, 0, 0], [W, 1, 1]); // front pocket
    for (const s of [-1, 1]) { put(chest, cyl(0.004, 0.004, 0.13, 6), M('#f1f1f1', 0.6), [s * 0.028, 0.45, bodyR(bodyPr, 0.45) * zf + 0.006]); put(chest, sph(0.008, 8, 6), M('#f1f1f1', 0.6), [s * 0.028, 0.38, bodyR(bodyPr, 0.38) * zf + 0.008]); }
  }
  if (k === 'blouse' || k === 'frock') {
    put(chest, tor(0.072, 0.011, Math.PI, 6, 20), topL, [0, 0.545, 0.055 * fat], [-0.65, 0, Math.PI]);               // soft neckline
    for (let i = 0; i < 3; i++) put(chest, sph(0.006, 8, 6), topL, [0, 0.47 - i * 0.05, bodyR(bodyPr, 0.47 - i * 0.05) * zf + 0.002]);
  }
  if (k === 'frock') put(hips, tor(0.15, 0.018, Math.PI * 2, 6, 30), topD, [0, 0.14, 0], [Math.PI / 2, 0, 0], [W * 0.88, zf * 0.86, 1]); // sash
  if (k === 'frock') put(hips, box(0.07, 0.05, 0.02, 0.012), topD, [0.06 * W, 0.14, -0.105 * zf], [0, 0.4, 0]);                       // bow
  if (bottom !== 'skirt' && k !== 'hoodie') {             /* belt + buckle */
    put(hips, tor(0.148, 0.013, Math.PI * 2, 6, 30), M('#2a2420', 0.45), [0, 0.12, 0], [Math.PI / 2, 0, 0], [W * 1.0, zf * 1.02, 1]);
    put(hips, box(0.034, 0.026, 0.01, 0.003), M('#c0a060', 0.3, { metalness: 0.6 }), [0, 0.12, 0.15 * zf * 1.02 + 0.006]);
  }
  if (bottom === 'jeans') for (const s of [-1, 1]) put(hips, box(0.05, 0.004, 0.003, 0.001), stitch, [s * 0.075 * W, 0.075, hipR * zf * 1.05 + 0.002], [0, 0, s * -0.35]);
  if (a.tie) {
    put(chest, box(0.05, 0.3, 0.012, 0.006), M(a.tie, 0.45), [0, 0.37, bodyR(bodyPr, 0.37) * zf + 0.008], [-0.05, 0, 0]);
    put(chest, box(0.04, 0.035, 0.022, 0.008), M(a.tie, 0.45), [0, 0.53, 0.07 * fat]);
  }

  /* skirt / frock: a flared, pleated shape that drapes when sitting */
  let skirt = null;
  if (bottom === 'skirt') {
    skirt = new THREE.Group(); hips.add(skirt);
    const g = lathe(THREE, 'skirt', Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [0.148 + t * t * 0.09 + t * 0.06, 0.14 - t * 0.52]; }), 48, g => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), t = Math.max(0, (0.14 - y) / 0.52), th = Math.atan2(z, x), f = 1 + Math.sin(th * 14) * 0.035 * t; p.setX(i, x * f); p.setZ(i, z * f); }
    });
    put(skirt, g, k === 'frock' ? M(a.top, 0.8, { side: THREE.DoubleSide }) : M(a.legs, 0.85, { side: THREE.DoubleSide }), [0, 0, 0], [0, 0, 0], [W, 1, 0.84 * fat]);
    put(skirt, tor(0.288, 0.01, Math.PI * 2, 5, 48), k === 'frock' ? topL : legsD, [0, -0.375, 0], [Math.PI / 2, 0, 0], [W, 0.84 * fat, 1]);   // hem
  }

  /* ---- neck + head ---- */
  put(chest, cyl(0.048, 0.056, 0.13, 14), skinD, [0, 0.6, 0]);
  const head = new THREE.Group(); head.position.set(0, 0.75, 0.012); chest.add(head);
  const face = new THREE.Group(); face.scale.setScalar(sir ? 1.1 : 1.2); head.add(face);
  const FACE = { oval: [0.93, 1.08, 1], round: [1.02, 1.0, 1.02], long: [0.86, 1.18, 0.97], square: [0.98, 1.04, 1] }[a.face || 'oval'];
  put(face, headGeo(THREE, a.face || 'oval'), skin, [0, 0, 0], [0, 0, 0], FACE);
  for (const s of [-1, 1]) {
    put(face, sph(0.03, 12, 10), skin, [s * 0.118 * FACE[0], -0.005, -0.004], [0, s * 0.3, 0], [0.42, 0.95, 0.72]);           // ears
    put(face, sph(0.018, 10, 8), skinD, [s * 0.121 * FACE[0], -0.005, 0.002], [0, 0, 0], [0.25, 0.6, 0.5]);
    put(face, sph(0.02, 10, 8), blush, [s * 0.066, -0.04, 0.1], [0, s * 0.5, 0], [1.25, 0.75, 0.4]);                        // cheeks
    put(face, geo(THREE, 'brow', () => new THREE.CapsuleGeometry(0.0068, 0.034, 3, 8)), hairD, [s * 0.046, 0.054, 0.113], [0, s * 0.25, Math.PI / 2 + s * (girl ? 0.16 : 0.07)], [1, 1, 0.8]);
  }
  put(face, sph(0.016, 12, 10), skinD, [0, -0.026, 0.124], [0, 0, 0], [0.9, 1.05, 1]);                                       // nose
  put(face, tor(0.022, 0.0048, Math.PI, 6, 14), lip, [0, -0.064, 0.112], [0.3, 0, Math.PI]);                                  // smile
  if (girl) put(face, sph(0.012, 10, 8), lip, [0, -0.07, 0.111], [0, 0, 0], [1.4, 0.45, 0.5]);
  /* eyes: white, iris, pupil and a sparkle; each eye is its own group so it can blink */
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.046, 0.012, 0.102); face.add(e); eyes.push(e);
    put(e, sph(0.026, 16, 12), white, [0, 0, 0], [0, 0, 0], [0.95, 1.12, 0.5]);
    put(e, sph(0.0175, 14, 10), iris, [0, -0.002, 0.008], [0, 0, 0], [1, 1.08, 0.55]);
    put(e, sph(0.009, 10, 8), black, [0, -0.002, 0.0125], [0, 0, 0], [1, 1.08, 0.5]);
    put(e, sph(0.0046, 8, 6), spark, [s * -0.005 + 0.004, 0.007, 0.0155]);
    if (girl) for (const t of [0.5, 0.95]) put(e, box(0.012, 0.004, 0.003, 0.001), black, [s * (0.012 + t * 0.012), 0.024 - t * 0.006, 0.006], [0, 0, s * (0.45 + t * 0.4)]);
    put(e, tor(0.026, 0.0028, Math.PI, 5, 14), black, [0, 0.002, 0.004], [-0.3, 0, 0], [0.95, 1.12, 1]);                    // upper lash line
  }
  if (a.glasses) {
    const fr = M('#1d2329', 0.3), glass = M('#bfe3ff', 0.05, { transparent: true, opacity: 0.18, depthWrite: false });
    for (const s of [-1, 1]) {
      put(face, tor(0.032, 0.0045, Math.PI * 2, 6, 22), fr, [s * 0.046, 0.012, 0.13], [0, 0, 0], [1.05, 0.9, 1]);
      put(face, geo(THREE, 'lensD', () => new THREE.CircleGeometry(0.031, 20)), glass, [s * 0.046, 0.012, 0.131], [0, 0, 0], [1.05, 0.9, 1]);
      put(face, box(0.005, 0.005, 0.12, 0.002), fr, [s * 0.079 * Math.max(1, FACE[0] * 1.08), 0.016, 0.07]);
    }
    put(face, box(0.026, 0.005, 0.006, 0.002), fr, [0, 0.018, 0.134]);
  }
  addHair(THREE, face, a, hair, hairD, put, sph, tor, cyl);

  /* ---- arms: shoulder → elbow → hand ---- */
  const longSleeve = k === 'hoodie' || k === 'shirt', puff = k === 'blouse' || k === 'frock';
  const sleeveM = top;
  const arm = s => {
    const shG = new THREE.Group(); shG.position.set(s * (girl ? 0.195 : 0.21) * W, 0.47, 0); chest.add(shG);
    put(shG, sph(0.053, 16, 12), sleeveM, [s * -0.008, -0.01, 0], [0, 0, 0], [fat, 0.95, fat]);                                 // shoulder
    if (puff) { put(shG, sph(0.07, 16, 12), sleeveM, [s * 0.004, -0.035, 0], [0, 0, 0], [fat * 1.02, 0.88, fat * 1.02]); put(shG, tor(0.05, 0.009, Math.PI * 2, 5, 18), topL, [0, -0.085, 0], [Math.PI / 2, 0, 0], [fat, fat, 1]); }
    else if (!longSleeve) { put(shG, taper(THREE, 0.06, 0.055, 0.1), sleeveM, [0, 0, 0], [0, 0, 0], [fat, 1, fat]); put(shG, tor(0.055, 0.009, Math.PI * 2, 5, 18), topD, [0, -0.1, 0], [Math.PI / 2, 0, 0], [fat, fat, 1]); }
    put(shG, taper(THREE, 0.046, 0.04, 0.22), longSleeve ? sleeveM : skin, [0, -0.03, 0], [0, 0, 0], [fat, 1, fat]);
    const el = new THREE.Group(); el.position.y = -0.265; shG.add(el);
    put(el, taper(THREE, 0.041, 0.031, 0.21), longSleeve ? sleeveM : skin, [0, 0, 0], [0, 0, 0], [fat, 1, fat]);
    if (longSleeve) put(el, tor(0.035, 0.009, Math.PI * 2, 5, 16), k === 'shirt' ? topL : topD, [0, -0.2, 0], [Math.PI / 2, 0, 0], [fat, fat, 1]);
    /* the hand: a soft palm, a row of fingers and a thumb */
    put(el, sph(0.038, 14, 10), skin, [0, -0.255, 0], [0, 0, 0], [0.82, 1, 0.55]);
    put(el, geo(THREE, 'fingers', () => new THREE.CapsuleGeometry(0.03, 0.02, 4, 10)), skin, [0, -0.3, 0.002], [0, 0, 0], [0.92, 1, 0.42]);
    put(el, geo(THREE, 'thumb', () => new THREE.CapsuleGeometry(0.011, 0.03, 3, 8)), skin, [s * -0.028, -0.262, 0.016], [0.3, 0, s * -0.55]);
    shG.rotation.z = s * 0.06;
    return { sh: shG, el };
  };
  const armL = arm(-1), armR = arm(1);

  /* ---- legs: hip → knee → foot ---- */
  const bare = bottom === 'shorts' || bottom === 'skirt';
  const leg = s => {
    const hp = new THREE.Group(); hp.position.set(s * 0.083 * W, 0, 0); hips.add(hp);
    put(hp, taper(THREE, 0.078, 0.06, 0.4), bottom === 'skirt' ? skin : legsM, [0, -0.02, 0], [0, 0, 0], [fat, 1, fat]);
    if (bottom === 'shorts') { put(hp, taper(THREE, 0.088, 0.078, 0.2), legsM, [0, -0.02, 0], [0, 0, 0], [fat, 1, fat]); put(hp, tor(0.078, 0.01, Math.PI * 2, 5, 18), legsD, [0, -0.25, 0], [Math.PI / 2, 0, 0], [fat, fat, 1]); }
    const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
    put(kn, taper(THREE, 0.06, bare ? 0.04 : 0.055, 0.36), bare ? skin : legsM, [0, 0, 0], [0, 0, 0], [fat * 0.98, 1, fat * 0.98]);
    if (!bare) put(kn, tor(0.056, 0.008, Math.PI * 2, 5, 18), legsD, [0, -0.35, 0], [Math.PI / 2, 0, 0], [fat * 0.98, fat * 0.98, 1]);
    if (bare) put(kn, cyl(0.042, 0.04, 0.05, 12), M('#f4f4f4', 0.8), [0, -0.36, 0]);                                            // socks
    const ft = new THREE.Group(); ft.position.y = -0.41; kn.add(ft);
    /* shoe: a rounded upper, a toe cap, laces and a sole */
    put(ft, geo(THREE, 'shoeU', () => { const g = new THREE.CapsuleGeometry(0.05, 0.11, 4, 12); g.rotateX(Math.PI / 2); return g; }), shoe, [0, 0.0, 0.045], [0, 0, 0], [1, 0.7, 1]);
    put(ft, box(0.104, 0.024, 0.235, 0.01), sole, [0, -0.033, 0.048]);
    if (!sir) for (let i = 0; i < 3; i++) put(ft, box(0.05, 0.005, 0.008, 0.002), lace, [0, 0.035 - i * 0.002, 0.03 + i * 0.026], [-0.35, 0, 0]);
    return { hp, kn, ft };
  };
  const legL = leg(-1), legR = leg(1);

  /* merge: one mesh per colour in each moving part */
  const made = [];
  for (const [grp, byM] of bins) for (const [m, list] of byM) {
    const g = mergeList(THREE, list); made.push(g);
    const o = new THREE.Mesh(g, m); o.castShadow = !m.transparent; o.receiveShadow = false; if (m.transparent) o.renderOrder = 2; grp.add(o);
  }

  root.scale.setScalar((a.H || 1) * (sir ? 1.07 : 1));
  const parts = { hips, chest, head, armL, armR, legL, legR, eyes, skirt, W, fat };
  root.userData.anim = makeAnimator(parts, root);
  root.userData.head = head;
  root.userData.dispose = () => made.forEach(g => g.dispose());
  return root;
}
/* the head: a sphere shaped into a face — fuller cheeks, a narrower chin (a square face keeps its jaw) */
function headGeo(THREE, f) {
  return geo(THREE, 'head' + f, () => {
    const g = new THREE.SphereGeometry(0.125, 40, 30), p = g.attributes.position, sq = f === 'square', rd = f === 'round';
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const ny = y / 0.125, nz = z / 0.125;
      if (ny < 0) { const t = -ny; x *= 1 - t * t * (sq ? 0.12 : rd ? 0.2 : 0.32); z *= 1 - t * t * 0.12; if (nz > 0) y -= t * t * nz * (sq ? 0.012 : 0.02); }
      if (nz > 0.2 && ny > -0.6 && ny < 0.15) z += 0.006 * Math.cos((ny + 0.22) * 4) * nz;           // cheeks
      if (nz < -0.3 && ny > -0.2) z *= 1.04;                                                         // the back of the head
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals(); return g;
  });
}
/* the body's radius at height y (so buttons and pockets sit right on the cloth) */
function bodyR(pr, y) {
  for (let i = 1; i < pr.length; i++) if (pr[i][1] >= y) { const [r0, y0] = pr[i - 1], [r1, y1] = pr[i]; return r0 + (r1 - r0) * ((y - y0) / (y1 - y0)); }
  return pr[pr.length - 1][0];
}
function roundBox(THREE, x, y, z, r) {
  /* a box with softened edges: a box whose corners are pulled in a little */
  const g = new THREE.BoxGeometry(x, y, z, 3, 3, 3), p = g.attributes.position, hx = x / 2 - r, hy = y / 2 - r, hz = z / 2 - r;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z)));
    const d = v.clone().sub(c); if (d.lengthSq() > 0) { d.setLength(Math.min(r, d.length())); v.copy(c).add(d); } p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

function addHair(THREE, face, a, hairM, hairD, put, sph, tor, cyl) {
  const H = a.hair;
  const cap = (r, ts, tl, ps = 0, pl = Math.PI * 2) => geo(THREE, `hc${r}_${ts}_${tl}_${ps.toFixed(2)}_${pl.toFixed(2)}`, () => new THREE.SphereGeometry(r, 32, 20, ps, pl, ts, tl));
  if (H === 'buzz') {
    put(face, cap(0.129, 0, 1.3), hairM, [0, 0.008, -0.008], [-0.3, 0, 0], [0.95, 1.1, 1.03]);
    put(face, cap(0.128, 0.6, 1.45, Math.PI * 0.95, Math.PI * 1.1), hairM, [0, 0, 0], [0, 0, 0], [0.95, 1.09, 1.03]);
    return;
  }
  /* the crown and the back of the head */
  const F = { oval: [0.93, 1.08, 1], round: [1.02, 1.0, 1.02], long: [0.86, 1.18, 0.97], square: [0.98, 1.04, 1] }[a.face || 'oval'];
  put(face, cap(0.129, 0, 1.22), hairM, [0, 0.006, -0.006], [-0.42, 0, 0], [F[0] * 1.035, F[1] * 1.03, 1.04]);
  put(face, cap(0.128, 0.6, 1.25, Math.PI * 0.96, Math.PI * 1.08), hairM, [0, 0, -0.004], [0, 0, 0], [F[0] * 1.035, F[1] * 1.02, 1.05]);
  /* a few soft locks at the hairline, so the hair has some life */
  const locks = (n, y, z, sx, rot) => { for (let i = 0; i < n; i++) { const t = (i / (n - 1) - 0.5) * 2; put(face, sph(0.03, 12, 8), hairM, [t * sx, y - t * t * 0.025, z - t * t * 0.035], [0.5, t * 0.5, rot + t * 0.35], [1.35, 0.5, 0.75]); } };
  if (H === 'short') locks(5, 0.098, 0.088, 0.07, 0);
  if (H === 'side') { locks(5, 0.1, 0.086, 0.07, 0.3); put(face, sph(0.045, 12, 8), hairM, [-0.035, 0.115, 0.07], [0.5, 0, 0.35], [1.4, 0.38, 0.7]); }
  if (H === 'curly') {
    for (let i = 0; i < 22; i++) { const t = (i / 22) * Math.PI * 2, ring = i % 2 ? 0.118 : 0.1, y = 0.07 + (i % 3) * 0.025;
      put(face, sph(0.04, 12, 8), i % 4 ? hairM : hairD, [Math.cos(t) * ring, y, Math.sin(t) * ring * 0.92 - 0.012]); }
    for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; put(face, sph(0.042, 12, 8), hairM, [Math.cos(t) * 0.05, 0.14, Math.sin(t) * 0.05]); }
  }
  if (H === 'long' || H === 'wavy') {
    put(face, shell(THREE, 0.136, H === 'wavy' ? 0.17 : 0.152, 0.36), M2(THREE, hairM), [0, -0.135, -0.008], [0, 0, 0], [1, 1, 0.97]);
    locks(5, 0.098, 0.088, 0.075, -0.15);
    if (H === 'wavy') for (let i = 0; i < 11; i++) { const t = Math.PI * (0.45 + i * 0.11); put(face, sph(0.03, 10, 8), i % 2 ? hairD : hairM, [Math.sin(t) * 0.165, -0.305 + (i % 2) * 0.015, Math.cos(t) * 0.16], [0, 0, 0], [1, 1.3, 1]); }
  }
  if (H === 'bob') {
    put(face, shell(THREE, 0.137, 0.152, 0.17), M2(THREE, hairM), [0, -0.045, -0.008]);
    put(face, sph(0.072, 16, 10), hairM, [0, 0.1, 0.075], [0, 0, 0], [1.65, 0.45, 0.7]);
  }
  if (H === 'pony') {
    locks(5, 0.098, 0.088, 0.07, 0);
    put(face, tor(0.022, 0.009, Math.PI * 2, 6, 14), M2c(THREE, '#d64566'), [0, 0.06, -0.135], [0.3, 0, 0]);
    put(face, geo(THREE, 'pony', () => new THREE.CapsuleGeometry(0.03, 0.17, 6, 12)), hairM, [0, -0.045, -0.165], [0.42, 0, 0], [1, 1, 0.85]);
  }
  if (H === 'braid') {
    locks(5, 0.098, 0.088, 0.07, 0);
    for (let i = 0; i < 8; i++) put(face, sph(0.035 - i * 0.0018, 12, 8), i % 2 ? hairD : hairM, [(i % 2 ? 1 : -1) * 0.007, -0.01 - i * 0.045, -0.15 - Math.min(i, 2) * 0.012], [0, 0, (i % 2 ? 1 : -1) * 0.4], [1.05, 1.25, 1]);
    put(face, tor(0.016, 0.007, Math.PI * 2, 6, 12), M2c(THREE, '#d64566'), [0, -0.37, -0.17], [Math.PI / 2, 0, 0]);
  }
  if (H === 'bun') {
    locks(5, 0.098, 0.088, 0.07, 0);
    put(face, sph(0.064, 16, 12), hairM, [0, 0.125, -0.095]);
    put(face, tor(0.05, 0.008, Math.PI * 2, 6, 18), hairD, [0, 0.105, -0.085], [Math.PI / 2 - 0.6, 0, 0]);
  }
}
/* hair that falls around the head but leaves the face open */
const shell = (THREE, r1, r2, h) => geo(THREE, `sh${r1}_${r2}_${h}`, () => new THREE.CylinderGeometry(r1, r2, h, 30, 3, true, Math.PI * 0.33, Math.PI * 1.34));
const M2 = (THREE, m) => mat(THREE, '#' + m.color.getHexString(), m.roughness, { emissive: '#' + m.emissive.getHexString(), side: THREE.DoubleSide });
const M2c = (THREE, c) => mat(THREE, c, 0.5);
const box2 = (THREE, x, y, z) => geo(THREE, `bx${x}_${y}_${z}`, () => new THREE.BoxGeometry(x, y, z));

/* ---------------- procedural animation ----------------
   states: idle, walk, sit — plus "hand up" and a quick "reach"
   (passing a chit or a pen). Poses blend, so sitting down and
   standing up are smooth rather than a snap. */
function makeAnimator(P, root) {
  const st = { mode: 'idle', w: { idle: 1, walk: 0, sit: 0 }, phase: Math.random() * 6, hand: 0, handOn: false, reach: 0, blink: 0, speed: 0 };
  const lerp = (a, b, t) => a + (b - a) * t;
  return {
    set(mode) { if (mode && st.w[mode] != null) st.mode = mode; },
    get mode() { return st.mode; },
    hand(on) { st.handOn = !!on; },
    reach() { st.reach = 1; },
    speed(v) { st.speed = v; },
    update(dt, t) {
      for (const k in st.w) st.w[k] = lerp(st.w[k], k === st.mode ? 1 : 0, Math.min(1, dt * 6));
      const W = st.w, sp = Math.max(0.6, Math.min(1.6, st.speed / 1.4 || 1));
      st.phase += dt * 7.5 * sp * (W.walk > 0.05 ? 1 : 0);
      const s = Math.sin(st.phase), c = Math.cos(st.phase);
      const br = Math.sin(t * 1.8) * 0.006;
      /* hips height: standing 0.86, seated 0.50 (chair seat 0.46) */
      P.hips.position.y = 0.86 * (W.idle + W.walk) + 0.5 * W.sit + Math.abs(c) * 0.025 * W.walk;
      P.hips.position.z = -0.06 * W.sit;
      P.chest.rotation.x = 0.05 * W.walk + 0.06 * W.sit;
      P.chest.position.y = br;
      P.chest.rotation.y = s * 0.06 * W.walk;
      /* a skirt sways when walking and drapes over the knees when sitting */
      if (P.skirt) {
        P.skirt.rotation.x = s * 0.04 * W.walk - 0.22 * W.sit;
        P.skirt.scale.set(1 + 0.16 * W.sit, 1 - 0.38 * W.sit, 1 + 1.15 * W.sit);
        P.skirt.position.set(0, 0.045 * W.sit, 0.12 * W.sit);
      }
      /* legs */
      P.legL.hp.rotation.x = s * 0.55 * W.walk - 1.5 * W.sit;
      P.legR.hp.rotation.x = -s * 0.55 * W.walk - 1.5 * W.sit;
      P.legL.kn.rotation.x = Math.max(0, -c) * 0.9 * W.walk + 1.45 * W.sit;
      P.legR.kn.rotation.x = Math.max(0, c) * 0.9 * W.walk + 1.45 * W.sit;
      P.legL.ft.rotation.x = 0.05 * W.sit; P.legR.ft.rotation.x = 0.05 * W.sit;
      /* arms: swing when walking, forearms on the desk when sitting */
      P.armL.sh.rotation.x = -s * 0.45 * W.walk - 0.55 * W.sit;
      P.armL.el.rotation.x = -0.25 * W.walk - 0.9 * W.sit;
      st.hand = lerp(st.hand, st.handOn ? 1 : 0, Math.min(1, dt * 7));
      st.reach = Math.max(0, st.reach - dt * 1.6);
      const rch = Math.sin(Math.min(1, st.reach) * Math.PI);
      const baseR = s * 0.45 * W.walk - 0.55 * W.sit;
      P.armR.sh.rotation.x = lerp(lerp(baseR, -1.4, rch), -2.9 + Math.sin(t * 6) * 0.08, st.hand);
      P.armR.sh.rotation.z = lerp(0.07, 0.25, st.hand);
      P.armR.el.rotation.x = lerp(lerp(-0.25 * W.walk - 0.9 * W.sit, -0.2, rch), -0.15, st.hand);
      P.head.rotation.x = -0.04 * W.sit + Math.sin(t * 0.7) * 0.02;
      P.head.rotation.y = Math.sin(t * 0.45 + st.phase * 0.1) * 0.12 * (W.idle + W.sit);
      /* blink */
      st.blink -= dt; const bl = st.blink < 0.12 && st.blink > 0 ? 0.15 : 1;
      if (st.blink < 0) st.blink = 2.5 + Math.random() * 3;
      P.eyes.forEach(e => (e.scale.y = bl));
    },
  };
}
