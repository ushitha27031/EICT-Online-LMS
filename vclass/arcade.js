/* ============================================================
   EICT Virtual Academy — the ICT Arcade.
   Six quick games straight from the A/L syllabus. Every game is
   tap-to-play, so a phone works as well as a laptop. Best scores
   are kept on the student's own device.
   ============================================================ */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const best = { get(id) { try { return +localStorage.getItem('vc.arcade.' + id) || 0; } catch (e) { return 0; } }, set(id, v) { try { localStorage.setItem('vc.arcade.' + id, String(v)); } catch (e) {} } };

/* little sounds, made on the spot */
let AC = null;
function beep(ok) {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain();
    o.type = ok ? 'triangle' : 'square'; o.frequency.setValueAtTime(ok ? 660 : 180, AC.currentTime); if (ok) o.frequency.exponentialRampToValueAtTime(990, AC.currentTime + 0.12);
    g.gain.setValueAtTime(0.08, AC.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.22); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.24); } catch (e) {}
}

/* ---------------- 1. Binary Blaster ---------------- */
function binary(api) {
  let target = 0, bits = 0, round = 0, streak = 0;
  const next = () => { round++; target = round < 4 ? 1 + rnd(15) : round < 9 ? 16 + rnd(112) : 1 + rnd(255); bits = 0; draw(); };
  const draw = () => {
    const v = bits;
    api.body.innerHTML = `<div class="ar-q"><span>Make this number in binary</span><b class="ar-big">${target}</b></div>
      <div class="ar-bits">${[128, 64, 32, 16, 8, 4, 2, 1].map(p => `<button data-p="${p}" class="${v & p ? 'on' : ''}"><b>${v & p ? 1 : 0}</b><small>${p}</small></button>`).join('')}</div>
      <div class="ar-now">Now: <b>${v}</b> · <code>${v.toString(2).padStart(8, '0')}</code>${round > 8 ? ` · hex <code>${v.toString(16).toUpperCase()}</code>` : ''}</div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; bits ^= +b.dataset.p; draw();
    if (bits === target) { streak++; api.add(10 + Math.min(10, streak * 2), 'Correct! ' + target + ' = ' + target.toString(2)); setTimeout(next, 380); } };
  return { start() { api.timer(60); next(); } };
}

/* ---------------- 2. Gate Guru ---------------- */
const GATES = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), NOR: (a, b) => 1 - (a | b), XOR: (a, b) => a ^ b, XNOR: (a, b) => 1 - (a ^ b) };
function gates(api) {
  let q = null, n = 0;
  const pick = () => Object.keys(GATES)[rnd(n < 4 ? 3 : 6)];
  const next = () => {
    n++;
    const two = n > 3, g1 = pick(), g2 = pick(), notOut = n > 6 && rnd(2), A = rnd(2), B = rnd(2), C = rnd(2);
    const x = GATES[g1](A, B); let y = two ? GATES[g2](x, C) : x; if (notOut) y = 1 - y;
    q = { y };
    const box = (x0, y0, t) => `<g><rect x="${x0}" y="${y0}" width="74" height="44" rx="10" class="g"/><text x="${x0 + 37}" y="${y0 + 28}">${t}</text></g>`;
    const inp = (x0, y0, k, v) => `<g><circle cx="${x0}" cy="${y0}" r="15" class="i${v}"/><text x="${x0}" y="${y0 + 5}">${v}</text><text x="${x0 - 28}" y="${y0 + 5}" class="l">${k}</text></g>`;
    const svg = `<svg viewBox="0 0 360 170" class="ar-circ">
      ${inp(42, 36, 'A', A)}${inp(42, 86, 'B', B)}${two ? inp(42, 140, 'C', C) : ''}
      <path d="M57 36H95V50H110M57 86H95V72H110" class="w"/>${box(110, 39, g1)}
      ${two ? `<path d="M184 61H205V75H220M57 140H205V97H220" class="w"/>${box(220, 64, g2)}<path d="M294 86H${notOut ? 304 : 330}" class="w"/>` : `<path d="M184 61H${notOut ? 304 : 330}" class="w"/>`}
      ${notOut ? `<g><path d="M304 ${two ? 74 : 49}L326 ${two ? 86 : 61}L304 ${two ? 98 : 73}Z" class="g"/><circle cx="330" cy="${two ? 86 : 61}" r="4" class="g"/></g>` : ''}
      <text x="346" y="${two ? 91 : 66}" class="l">Y</text></svg>`;
    api.body.innerHTML = `<div class="ar-q"><span>What comes out at <b>Y</b>?</span></div>${svg}<div class="ar-ans two"><button data-a="0">0</button><button data-a="1">1</button></div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || !q) return; const ok = +b.dataset.a === q.y;
    if (ok) api.add(10, 'Right — Y = ' + q.y); else api.miss(5, 'Y was ' + q.y); q = null; setTimeout(next, 420); };
  return { start() { api.timer(90); next(); } };
}

/* ---------------- 3. Predict the Output (Python) ---------------- */
const PY = [
  ['x = 7\ny = 2\nprint(x // y, x % y)', ['3 1', '3.5 1', '3 0', '4 1'], 0],
  ['s = "EICT"\nprint(s[1:3])', ['IC', 'EIC', 'ICT', 'CT'], 0],
  ['n = 0\nfor i in range(1, 5):\n    n += i\nprint(n)', ['10', '15', '4', '5'], 0],
  ['print(2 ** 3 ** 2)', ['512', '64', '36', '18'], 0],
  ['a = [3, 1, 2]\na.sort()\nprint(a[-1])', ['3', '2', '1', '[1, 2, 3]'], 0],
  ['x = 10\nif x > 5 and x < 8:\n    print("A")\nelse:\n    print("B")', ['B', 'A', 'AB', 'Error'], 0],
  ['print(len("A/L ICT"))', ['7', '6', '5', '8'], 0],
  ['i = 1\nwhile i < 20:\n    i = i * 3\nprint(i)', ['27', '9', '18', '81'], 0],
  ['def f(a, b=2):\n    return a * b\nprint(f(4), f(4, 3))', ['8 12', '8 7', '6 12', '4 12'], 0],
  ['print(int("12") + 3, "12" + "3")', ['15 123', '123 15', '15 15', 'Error'], 0],
  ['t = (1, 2, 3)\nprint(t[1] * 2)', ['4', '2', '6', '(2, 2)'], 0],
  ['d = {"a": 1, "b": 2}\nprint(d["b"] + len(d))', ['4', '3', '2', 'Error'], 0],
  ['print(10 / 4)', ['2.5', '2', '2.0', '3'], 0],
  ['x = [1, 2, 3, 4]\nprint(x[1:])', ['[2, 3, 4]', '[1, 2, 3]', '[2, 3]', '2'], 0],
  ['for c in "abc":\n    print(c, end="")', ['abc', 'a b c', 'c', 'cba'], 0],
  ['print(bin(5))', ['0b101', '101', '5', '0x5'], 0],
  ['print(not (3 > 2) or 1 == 1)', ['True', 'False', 'None', 'Error'], 0],
  ['x = 5\nx += 2\nx *= 3\nprint(x)', ['21', '17', '15', '30'], 0],
  ['s = "banana"\nprint(s.count("a"))', ['3', '2', '6', '1'], 0],
  ['print(max([4, 9, 2]) - min(4, 9, 2))', ['7', '9', '2', '5'], 0],
  ['n = 17\nprint(n % 2 == 0)', ['False', 'True', '1', '0'], 0],
  ['print("Hi" * 3)', ['HiHiHi', 'Hi3', 'Hi Hi Hi', 'Error'], 0],
];
function python(api) {
  let L = shuffle(PY).slice(0, 10), k = -1, ans = 0, t0 = 0;
  const next = () => {
    k++; if (k >= L.length) return api.end();
    const [code, opts, a] = L[k], order = shuffle(opts.map((o, i) => [o, i]));
    ans = order.findIndex(o => o[1] === a); t0 = Date.now();
    api.body.innerHTML = `<div class="ar-q"><span>Question ${k + 1} of ${L.length} · what does it print?</span></div>
      <pre class="ar-code">${esc(code)}</pre><div class="ar-ans">${order.map((o, i) => `<button data-a="${i}"><code>${esc(o[0])}</code></button>`).join('')}</div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || ans < 0) return; const ok = +b.dataset.a === ans;
    b.classList.add(ok ? 'ok' : 'no'); if (!ok) api.body.querySelectorAll('[data-a]')[ans].classList.add('ok');
    const fast = Math.max(0, 10 - Math.floor((Date.now() - t0) / 1500));
    if (ok) api.add(10 + fast, fast ? `Correct · +${fast} speed bonus` : 'Correct'); else api.miss(0, 'Not quite — see the green one');
    ans = -1; setTimeout(next, ok ? 650 : 1400); };
  return { start() { api.timer(0); next(); } };
}

/* ---------------- 4. In the Right Order ---------------- */
const ORDERS = [
  ['The OSI model, layer 7 down to layer 1', ['Application', 'Presentation', 'Session', 'Transport', 'Network', 'Data Link', 'Physical']],
  ['TCP/IP model, top to bottom', ['Application', 'Transport', 'Internet', 'Network Access']],
  ['The waterfall SDLC, first to last', ['Feasibility study', 'Requirement analysis', 'Design', 'Development', 'Testing', 'Implementation', 'Maintenance']],
  ['The machine cycle', ['Fetch', 'Decode', 'Execute', 'Store']],
  ['Smallest to largest', ['Bit', 'Nibble', 'Byte', 'Kilobyte', 'Megabyte', 'Gigabyte', 'Terabyte']],
  ['Generations of computers, first to fifth', ['Vacuum tubes', 'Transistors', 'Integrated circuits', 'Microprocessors', 'Artificial intelligence']],
  ['Fastest to slowest memory', ['Registers', 'Cache', 'RAM', 'SSD', 'Hard disk']],
  ['Number bases, smallest base first', ['Binary (2)', 'Octal (8)', 'Decimal (10)', 'Hexadecimal (16)']],
];
function order(api) {
  const L = shuffle(ORDERS).slice(0, 5); let k = -1, step = 0, cur = null, wrong = 0;
  const next = () => {
    k++; if (k >= L.length) return api.end();
    cur = L[k]; step = 0; wrong = 0;
    api.body.innerHTML = `<div class="ar-q"><span>Round ${k + 1} of ${L.length} · tap them in order</span><b>${esc(cur[0])}</b></div>
      <ol class="ar-done"></ol><div class="ar-tiles">${shuffle(cur[1]).map(t => `<button data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-t]'); if (!b || !cur || b.disabled) return;
    if (b.dataset.t === cur[1][step]) { step++; b.disabled = true; b.classList.add('ok'); api.body.querySelector('.ar-done').insertAdjacentHTML('beforeend', `<li>${esc(b.dataset.t)}</li>`); beep(true);
      if (step === cur[1].length) { const pts = Math.max(5, cur[1].length * 5 - wrong * 4); api.add(pts, wrong ? `Done · ${wrong} slip${wrong > 1 ? 's' : ''}` : 'Perfect order!'); cur = null; setTimeout(next, 800); } }
    else { wrong++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); api.miss(0, 'Not that one yet'); } };
  return { start() { api.timer(0); next(); } };
}

/* ---------------- 5. Hex Colour Match ---------------- */
function hexgame(api) {
  let k = 0, ans = 0;
  const hx = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  const PAL = [0x00, 0x33, 0x66, 0x99, 0xcc, 0xff];
  const col = () => [PAL[rnd(6)], PAL[rnd(6)], PAL[rnd(6)]];
  const near = c => { const d = c.slice(), i = rnd(3); d[i] = PAL[(PAL.indexOf(d[i]) + 1 + rnd(4)) % 6]; return d; };
  const next = () => {
    k++; if (k > 12) return api.end();
    const c = col(), opts = [c]; while (opts.length < 4) { const d = rnd(2) ? near(c) : col(); if (!opts.some(o => hx(o) === hx(d))) opts.push(d); }
    const L = shuffle(opts); ans = L.findIndex(o => hx(o) === hx(c));
    const showCode = k % 2 === 0;
    api.body.innerHTML = showCode
      ? `<div class="ar-q"><span>Colour ${k} of 12 · which colour is this CSS code?</span><b class="ar-big"><code>${hx(c)}</code></b></div><div class="ar-sw">${L.map((o, i) => `<button data-a="${i}" style="background:${hx(o)}" aria-label="colour ${i + 1}"></button>`).join('')}</div>`
      : `<div class="ar-q"><span>Colour ${k} of 12 · which code makes this colour?</span></div><div class="ar-swatch" style="background:${hx(c)}"></div><div class="ar-ans">${L.map((o, i) => `<button data-a="${i}"><code>${hx(o)}</code></button>`).join('')}</div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || ans < 0) return; const ok = +b.dataset.a === ans;
    b.classList.add(ok ? 'ok' : 'no'); api.body.querySelectorAll('[data-a]')[ans].classList.add('ok');
    if (ok) api.add(10, 'Correct — RR GG BB, each 00 to FF'); else api.miss(0, 'Remember: #RRGGBB');
    ans = -1; setTimeout(next, ok ? 600 : 1300); };
  return { start() { api.timer(0); next(); } };
}

/* ---------------- 6. Subnet Sprint ---------------- */
function subnet(api) {
  let q = null, n = 0;
  const ip = () => [rnd(2) ? 192 : 10, rnd(2) ? 168 : rnd(256), rnd(256), 1 + rnd(254)];
  const net = (a, p) => { const v = ((a[0] << 24) >>> 0) + (a[1] << 16) + (a[2] << 8) + a[3]; const m = p ? (0xffffffff << (32 - p)) >>> 0 : 0; return (v & m) >>> 0; };
  const dot = v => [v >>> 24, (v >>> 16) & 255, (v >>> 8) & 255, v & 255].join('.');
  const next = () => {
    n++;
    const p = n < 4 ? 24 : [24, 16, 8, 25, 26, 27][rnd(6)], a = ip(), b = a.slice();
    if (rnd(2)) { b[3] = 1 + rnd(254); if (p < 24) b[2] = rnd(256); if (p < 16) b[1] = rnd(256); }
    else { const i = p >= 24 ? 2 : p >= 16 ? 1 : 0; b[i] = (b[i] + 1 + rnd(5)) % 256; if (p > 24) b[3] = (a[3] + 64 + rnd(100)) % 254 + 1; }
    q = { same: net(a, p) === net(b, p), na: dot(net(a, p)), nb: dot(net(b, p)) };
    api.body.innerHTML = `<div class="ar-q"><span>Are these two computers on the <b>same network</b>?</span></div>
      <div class="ar-ips"><div><small>PC 1</small><code>${a.join('.')}/${p}</code></div><div><small>PC 2</small><code>${b.join('.')}/${p}</code></div></div>
      <div class="ar-ans two"><button data-a="1">✔ Same network</button><button data-a="0">✘ Different</button></div>`;
  };
  api.body.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || !q) return; const ok = (+b.dataset.a === 1) === q.same;
    if (ok) api.add(10, 'Right · network ' + q.na); else api.miss(5, `Networks: ${q.na} and ${q.nb}`); q = null; setTimeout(next, ok ? 450 : 1500); };
  return { start() { api.timer(60); next(); } };
}

export const GAMES = [
  { id: 'binary', name: 'Binary Blaster', unit: 'Data representation', color: '#22d3ee', icon: '01', how: 'A number appears. Tap the bits (128, 64 … 1) to build it in binary before the minute runs out. Streaks give bonus points.', make: binary },
  { id: 'gates', name: 'Gate Guru', unit: 'Digital circuits', color: '#a78bfa', icon: '⊕', how: 'Look at the inputs and the gates, then tap what comes out at Y: 0 or 1. Ninety seconds; wrong answers cost 5.', make: gates },
  { id: 'python', name: 'Predict the Output', unit: 'Programming (Python)', color: '#facc15', icon: '>_', how: 'Ten short Python programs. Read each one and pick what it prints. The faster you answer, the bigger the bonus.', make: python },
  { id: 'order', name: 'In the Right Order', unit: 'Networking · SDLC · Hardware', color: '#34d399', icon: '≡', how: 'OSI layers, SDLC stages, the machine cycle… Tap the tiles in the right order. Fewer slips, more points.', make: order },
  { id: 'hex', name: 'Hex Colour Match', unit: 'Web development', color: '#fb7185', icon: '#', how: 'Twelve colours. Match the CSS hex code (#RRGGBB) to its colour, or the colour to its code.', make: hexgame },
  { id: 'subnet', name: 'Subnet Sprint', unit: 'Data communication', color: '#60a5fa', icon: '⇄', how: 'Two IP addresses with a prefix (/24, /16 …). Decide quickly: same network or different? One minute.', make: subnet },
];
export const bestOf = id => best.get(id);

let open = null;
export function arcadeOpen() { return !!open; }
export function closeArcade() { if (open) open.close(); }
export function openArcade(id, { onClose } = {}) {
  closeArcade();
  const G = GAMES.find(g => g.id === id); if (!G) return;
  const el = document.createElement('div'); el.className = 'ar'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', G.name);
  el.innerHTML = `<div class="ar-win" style="--c:${G.color}"><header><span class="ar-ic">${esc(G.icon)}</span><div><b>${esc(G.name)}</b><small>${esc(G.unit)}</small></div>
    <span class="ar-hud"><span>Score <b class="sc">0</b></span><span class="tmw" hidden>⏱ <b class="tm">0</b></span><span>Best <b class="bs">${best.get(id)}</b></span></span><button class="ar-x" aria-label="Close">✕</button></header>
    <div class="ar-body"></div><div class="ar-fb" aria-live="polite"></div></div>`;
  document.body.appendChild(el); document.body.classList.add('ar-on');
  const body = el.querySelector('.ar-body'), fb = el.querySelector('.ar-fb');
  let score = 0, tmr = null, game = null, ended = false;
  const say = (t, ok) => { fb.textContent = t; fb.className = 'ar-fb on ' + (ok ? 'ok' : 'no'); clearTimeout(fb._t); fb._t = setTimeout(() => (fb.className = 'ar-fb'), 1300); };
  const api = {
    body,
    add(n, t) { score += n; el.querySelector('.sc').textContent = score; beep(true); say('+' + n + ' · ' + t, true); },
    miss(n, t) { score = Math.max(0, score - n); el.querySelector('.sc').textContent = score; beep(false); say((n ? '−' + n + ' · ' : '') + t, false); el.querySelector('.ar-win').classList.remove('hit'); void el.offsetWidth; el.querySelector('.ar-win').classList.add('hit'); },
    timer(sec) { clearInterval(tmr); el.querySelector('.tmw').hidden = !sec; if (!sec) return; let s = sec; el.querySelector('.tm').textContent = s;
      tmr = setInterval(() => { s--; el.querySelector('.tm').textContent = s; if (s <= 10) el.querySelector('.tmw').classList.add('low'); if (s <= 0) api.end(); }, 1000); },
    end() {
      if (ended) return; ended = true; clearInterval(tmr); body.onclick = null;
      const old = best.get(id), rec = score > old; if (rec) best.set(id, score);
      body.innerHTML = `<div class="ar-over"><span>${rec ? '🏆 New best score!' : 'Game over'}</span><b class="ar-big">${score}</b><small>Your best: ${Math.max(old, score)}</small>
        <div class="ar-ans two"><button data-again>↻ Play again</button><button data-out>Back to the arcade</button></div></div>`;
      el.querySelector('.bs').textContent = Math.max(old, score);
      body.onclick = e => { if (e.target.closest('[data-again]')) intro(true); if (e.target.closest('[data-out]')) close(); };
    },
  };
  function intro(go) {
    ended = false; score = 0; el.querySelector('.sc').textContent = 0; el.querySelector('.tmw').classList.remove('low'); clearInterval(tmr); el.querySelector('.tmw').hidden = true;
    const run = () => { body.onclick = null; game = G.make(api); game.start(); };
    if (go) return run();
    body.innerHTML = `<div class="ar-intro"><span class="ar-ic big">${esc(G.icon)}</span><h2>${esc(G.name)}</h2><p>${esc(G.how)}</p><button class="btn primary big" data-go>▶ Start</button></div>`;
    body.onclick = e => { if (e.target.closest('[data-go]')) run(); };
  }
  function close() { clearInterval(tmr); el.remove(); document.body.classList.remove('ar-on'); open = null; onClose && onClose(); }
  el.querySelector('.ar-x').onclick = close;
  el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  open = { close };
  intro(false);
  setTimeout(() => { const b = el.querySelector('[data-go]'); b && b.focus(); }, 50);
}
