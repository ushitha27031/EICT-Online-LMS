/* ============================================================
   EICT Virtual Academy — the computer on your desk (lab mode).

   A small desktop with the programs an A/L ICT student needs:
     HTML Studio  write HTML/CSS/JS, see the page live
     Python       write Python, give it input, run it, see the output
                  (Python itself runs inside the browser — Pyodide)
     Notepad, Calculator, Paint
   Works on phones too. Everything a student makes is saved on
   their own device; nothing is uploaded.
   ============================================================ */
const PYV = '0.29.5';
const PYB = () => (window.VC_CDN && window.VC_CDN.pyodide) || `https://cdn.jsdelivr.net/pyodide/v${PYV}/full/`;
const store = { get(k, d) { try { const v = localStorage.getItem('pc.' + k); return v == null ? d : v; } catch (e) { return d; } },
                set(k, v) { try { localStorage.setItem('pc.' + k, v); } catch (e) {} } };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  html: '<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="36" rx="6" fill="#e44d26"/><path d="M17 18l-6 6 6 6M31 18l6 6-6 6M27 15l-6 18" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  py: '<svg viewBox="0 0 48 48"><path d="M24 4c-9 0-9 4-9 4v6h9v2H11S4 15 4 24s6 9 6 9h4v-5s0-6 6-6h10s6 0 6-6V10s1-6-12-6z" fill="#3776ab"/><path d="M24 44c9 0 9-4 9-4v-6h-9v-2h13s7 1 7-8-6-9-6-9h-4v5s0 6-6 6H18s-6 0-6 6v8s-1 6 12 6z" fill="#ffd43b"/><circle cx="19" cy="9" r="1.8" fill="#fff"/><circle cx="29" cy="39" r="1.8" fill="#fff"/></svg>',
  note: '<svg viewBox="0 0 48 48"><rect x="9" y="5" width="30" height="38" rx="4" fill="#fdf6d8"/><path d="M15 15h18M15 22h18M15 29h12" stroke="#8a7a3a" stroke-width="3" stroke-linecap="round"/></svg>',
  calc: '<svg viewBox="0 0 48 48"><rect x="9" y="4" width="30" height="40" rx="5" fill="#334155"/><rect x="13" y="8" width="22" height="9" rx="2" fill="#a7f3d0"/><g fill="#e2e8f0"><circle cx="17" cy="24" r="2.6"/><circle cx="24" cy="24" r="2.6"/><circle cx="31" cy="24" r="2.6"/><circle cx="17" cy="31" r="2.6"/><circle cx="24" cy="31" r="2.6"/><circle cx="31" cy="31" r="2.6"/><circle cx="17" cy="38" r="2.6"/><circle cx="24" cy="38" r="2.6"/></g><circle cx="31" cy="38" r="2.6" fill="#f59e0b"/></svg>',
  paint: '<svg viewBox="0 0 48 48"><path d="M24 5C13 5 5 13 5 23s8 19 17 19c3 0 4-2 3-4s0-5 3-5h5c6 0 10-4 10-10C43 13 35 5 24 5z" fill="#fde68a"/><circle cx="15" cy="20" r="3.5" fill="#ef4444"/><circle cx="23" cy="13" r="3.5" fill="#3b82f6"/><circle cx="32" cy="16" r="3.5" fill="#22c55e"/><circle cx="35" cy="25" r="3.5" fill="#a855f7"/></svg>',
};
const APPS = [['html', 'HTML Studio'], ['py', 'Python'], ['note', 'Notepad'], ['calc', 'Calculator'], ['paint', 'Paint']];

const START_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>My first page</title>
  <style>
    body { font-family: sans-serif; background: #f0f7ff; padding: 20px; }
    h1 { color: #0f4c81; }
    button { padding: 8px 16px; font-size: 16px; }
  </style>
</head>
<body>
  <h1>Hello, EICT!</h1>
  <p>Change this text and watch the page update.</p>
  <button onclick="document.querySelector('p').textContent = 'You clicked!'">Click me</button>
</body>
</html>`;
const START_PY = `# Python — press Run (or Ctrl+Enter)
name = input("What is your name? ")
print("Hello,", name)

# a truth table for AND
for a in (0, 1):
    for b in (0, 1):
        print(a, b, "->", a and b)
`;

let el = null, cur = '', py = null, pyBusy = false, pyReady = null;

export function openPC(opts = {}) {
  if (!el) build();
  el.hidden = false; document.body.classList.add('pc-on');
  el.querySelector('.pc-user').textContent = opts.name ? opts.name + "'s PC" : 'My PC';
  if (!cur) show('');
  setTimeout(() => el.querySelector('.pc-win').focus(), 50);
}
export function closePC() { if (el) { el.hidden = true; document.body.classList.remove('pc-on'); } }
export const pcOpen = () => !!(el && !el.hidden);

function build() {
  el = document.createElement('div'); el.className = 'pc'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Computer');
  el.innerHTML = `<div class="pc-win" tabindex="-1">
    <div class="pc-desk"><div class="pc-icons">${APPS.map(([k, n]) => `<button class="pc-ic" data-app="${k}">${ICONS[k]}<span>${n}</span></button>`).join('')}</div>
      <div class="pc-wall"><b>EICT ONLINE</b><span>Computer lab</span></div></div>
    <div class="pc-app" hidden></div>
    <div class="pc-bar"><button class="pc-start" data-app="" title="Desktop"><b>⊞</b></button><span class="pc-open"></span><span class="pc-user"></span><span class="pc-clock"></span><button class="pc-x" data-pcx title="Close the computer">✕ Close</button></div>
  </div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => { const a = e.target.closest('[data-app]'); if (a) show(a.dataset.app); if (e.target.closest('[data-pcx]')) closePC(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && pcOpen() && !e.target.closest('.pc-app textarea')) closePC(); });
  const tick = () => { el.querySelector('.pc-clock').textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' }); };
  tick(); setInterval(tick, 20000);
}
function show(k) {
  cur = k; const app = el.querySelector('.pc-app'), desk = el.querySelector('.pc-desk');
  el.querySelector('.pc-open').innerHTML = k ? `${ICONS[k]}<span>${APPS.find(x => x[0] === k)[1]}</span>` : '';
  if (!k) { app.hidden = true; desk.hidden = false; app.innerHTML = ''; return; }
  desk.hidden = true; app.hidden = false;
  ({ html: htmlApp, py: pyApp, note: noteApp, calc: calcApp, paint: paintApp })[k](app);
}
/* tab key types spaces in the code editors */
function tabs(ta) {
  ta.addEventListener('keydown', e => {
    if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
  });
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------------- HTML Studio ---------------- */
function htmlApp(box) {
  box.innerHTML = `<div class="pc-tool"><button data-h="run" class="pc-run">▶ Run</button><label class="pc-chk"><input type="checkbox" id="hAuto" checked> Live</label>
    <button data-h="new">New</button><button data-h="save">Download .html</button><span class="pc-hint">Your page is saved on this device.</span></div>
    <div class="pc-split"><textarea class="pc-code" spellcheck="false" aria-label="HTML code"></textarea><iframe class="pc-out" title="Your page" sandbox="allow-scripts allow-modals"></iframe></div>`;
  const ta = box.querySelector('textarea'), out = box.querySelector('iframe');
  ta.value = store.get('html', START_HTML); tabs(ta);
  const run = () => { out.srcdoc = ta.value; store.set('html', ta.value); };
  let t; ta.addEventListener('input', () => { store.set('html', ta.value); if (box.querySelector('#hAuto').checked) { clearTimeout(t); t = setTimeout(run, 500); } });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  box.querySelector('.pc-tool').onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return;
    if (b.dataset.h === 'run') run();
    if (b.dataset.h === 'new' && confirm('Start a new page? (Download this one first if you want to keep it.)')) { ta.value = START_HTML; run(); }
    if (b.dataset.h === 'save') download('my-page.html', ta.value, 'text/html'); };
  run();
}

/* ---------------- Python (Pyodide in a worker, so a long loop never freezes the class) ---------------- */
const WORKER = `
let py=null,ob='',eb='';
const dOut=new TextDecoder(),dErr=new TextDecoder();
/* print() text goes out a line at a time; an unfinished line (like an input() prompt) waits for its answer */
const sink=k=>({write:b=>{const s=(k==='out'?dOut:dErr).decode(b,{stream:true});if(k==='out'){ob+=s;const j=ob.lastIndexOf('\\n');if(j>=0){postMessage({t:'out',s:ob.slice(0,j)});ob=ob.slice(j+1);}}
  else{eb+=s;const j=eb.lastIndexOf('\\n');if(j>=0){postMessage({t:'err',s:eb.slice(0,j)});eb=eb.slice(j+1);}}return b.length;}});
const flush=()=>{if(ob){postMessage({t:'out',s:ob});ob='';}if(eb){postMessage({t:'err',s:eb});eb='';}};
self.onmessage=async e=>{const d=e.data;
  if(d.t==='init'){try{importScripts(d.base+'pyodide.js');py=await loadPyodide({indexURL:d.base});
      py.setStdout(sink('out'));py.setStderr(sink('err'));postMessage({t:'ready'});}
    catch(x){postMessage({t:'fail',s:String(x)})}return;}
  if(d.t==='run'){const lines=d.input.split('\\n');let i=0;
    py.setStdin({stdin:()=>{if(i<lines.length){const l=lines[i++];postMessage({t:'echo',p:ob,s:l});ob='';return l;}flush();return null;}});
    try{await py.loadPackagesFromImports(d.code);await py.runPythonAsync(d.code);flush();postMessage({t:'done'});}
    catch(x){flush();postMessage({t:'err',s:String(x.message||x).split('\\n').filter(l=>!/^\\s*File "\\/lib\\/python/.test(l)).join('\\n')});postMessage({t:'done',bad:1});}}};`;
function startPy() {
  if (pyReady) return pyReady;
  pyReady = new Promise((res, rej) => {
    py = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })));
    py.onmessage = e => { if (e.data.t === 'ready') res(); else if (e.data.t === 'fail') { pyReady = null; rej(new Error(e.data.s)); } else if (py.onout) py.onout(e.data); };
    py.onerror = e => { pyReady = null; rej(e); };
    py.postMessage({ t: 'init', base: new URL(PYB(), location.href).href });
  });
  return pyReady;
}
function pyApp(box) {
  box.innerHTML = `<div class="pc-tool"><button data-p="run" class="pc-run">▶ Run</button><button data-p="stop" disabled>■ Stop</button>
    <button data-p="new">New</button><button data-p="save">Download .py</button><span class="pc-hint" id="pState">Python starts the first time you press Run.</span></div>
    <div class="pc-split py"><textarea class="pc-code" spellcheck="false" aria-label="Python code"></textarea>
      <div class="pc-py"><label class="pc-in">Input <small>(one answer per line, for input())</small><textarea id="pIn" rows="3" spellcheck="false">Binara</textarea></label>
        <pre class="pc-term" id="pOut" aria-live="polite"></pre></div></div>`;
  const ta = box.querySelector('.pc-code'), outEl = box.querySelector('#pOut'), st = box.querySelector('#pState');
  ta.value = store.get('py', START_PY); tabs(ta);
  ta.addEventListener('input', () => store.set('py', ta.value));
  const write = (s, cls) => { const sp = document.createElement('span'); if (cls) sp.className = cls; sp.textContent = s + '\n'; outEl.appendChild(sp); outEl.scrollTop = outEl.scrollHeight; };
  const btn = k => box.querySelector(`[data-p="${k}"]`);
  const run = async () => {
    if (pyBusy) return; pyBusy = true; btn('run').disabled = true; btn('stop').disabled = false; outEl.textContent = '';
    try {
      if (!py) st.textContent = 'Starting Python (about 10 MB, only the first time)…';
      await startPy(); st.textContent = 'Running…';
      py.onout = d => { if (d.t === 'out') write(d.s); if (d.t === 'err') write(d.s, 'err'); if (d.t === 'echo') { const ln = document.createElement('span'), a = document.createElement('span'); ln.textContent = d.p || ''; a.className = 'echo'; a.textContent = d.s; ln.append(a, '\n'); outEl.appendChild(ln); outEl.scrollTop = outEl.scrollHeight; }
        if (d.t === 'done') { pyBusy = false; btn('run').disabled = false; btn('stop').disabled = true; st.textContent = d.bad ? 'Finished with an error.' : 'Finished.'; } };
      py.postMessage({ t: 'run', code: ta.value, input: box.querySelector('#pIn').value });
    } catch (e) { pyBusy = false; btn('run').disabled = false; btn('stop').disabled = true; st.textContent = 'Python could not start. Check your internet and try again.'; write(String(e.message || e), 'err'); }
  };
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  box.querySelector('.pc-tool').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return;
    if (b.dataset.p === 'run') run();
    if (b.dataset.p === 'stop' && py) { py.terminate(); py = null; pyReady = null; pyBusy = false; btn('run').disabled = false; btn('stop').disabled = true; write('■ Stopped.', 'err'); st.textContent = 'Stopped. Press Run to start again.'; }
    if (b.dataset.p === 'new' && confirm('Start a new program? (Download this one first if you want to keep it.)')) { ta.value = START_PY; store.set('py', ta.value); }
    if (b.dataset.p === 'save') download('my-program.py', ta.value); };
}

/* ---------------- Notepad ---------------- */
function noteApp(box) {
  box.innerHTML = `<div class="pc-tool"><button data-n="save">Download .txt</button><button data-n="clear">Clear</button><span class="pc-hint" id="nCount"></span></div><textarea class="pc-note" aria-label="Notepad"></textarea>`;
  const ta = box.querySelector('textarea'), count = () => (box.querySelector('#nCount').textContent = ta.value.trim().split(/\s+/).filter(Boolean).length + ' words');
  ta.value = store.get('note', ''); count();
  ta.addEventListener('input', () => { store.set('note', ta.value); count(); });
  box.querySelector('.pc-tool').onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return;
    if (b.dataset.n === 'save') download('notes.txt', ta.value);
    if (b.dataset.n === 'clear' && confirm('Clear the notepad?')) { ta.value = ''; store.set('note', ''); count(); } };
  ta.focus();
}

/* ---------------- Calculator (its own little parser — never runs typed code) ---------------- */
function calc(expr) {
  const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, ''); let i = 0;
  const num = () => { const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  const atom = () => { if (s[i] === '(') { i++; const v = add(); if (s[i++] !== ')') throw 0; return v; } if (s[i] === '-') { i++; return -atom(); } if (s[i] === '√') { i++; return Math.sqrt(atom()); } return num(); };
  const pow = () => { let v = atom(); if (s[i] === '^') { i++; v = Math.pow(v, pow()); } if (s[i] === '%') { i++; v = v / 100; } return v; };
  const mul = () => { let v = pow(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], r = pow(); v = o === '*' ? v * r : v / r; } return v; };
  const add = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; };
  const v = add(); if (i !== s.length || !isFinite(v)) throw 0; return +v.toPrecision(12);
}
function calcApp(box) {
  const keys = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '√', '^', '⌫', '%', 'ANS', '='];
  box.innerHTML = `<div class="pc-calc"><div class="pc-disp"><small id="cExpr"></small><b id="cOut">0</b></div><div class="pc-keys">${keys.map(k => `<button data-k="${k}" class="${k === '=' ? 'eq' : /[÷×\-+^%√()]/.test(k) ? 'op' : ''}">${k}</button>`).join('')}</div>
    <p class="pc-hint">Tip: type on the keyboard too. ^ is "to the power", √ is square root.</p></div>`;
  let e = '', ans = 0; const out = box.querySelector('#cOut'), ex = box.querySelector('#cExpr');
  const draw = () => { out.textContent = e || '0'; };
  const press = k => {
    if (k === 'C') e = ''; else if (k === '⌫') e = e.slice(0, -1); else if (k === 'ANS') e += ans;
    else if (k === '=') { try { ans = calc(e); ex.textContent = e + ' ='; e = String(ans); } catch (x) { ex.textContent = 'Check the sum'; } }
    else e += k; draw();
  };
  box.querySelector('.pc-keys').onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) press(b.dataset.k); };
  box.onkeydown = ev => { const m = { '*': '×', '/': '÷', Enter: '=', Backspace: '⌫', Escape: 'C' }[ev.key] || (/^[0-9.+\-()^%]$/.test(ev.key) ? ev.key : null); if (m) { ev.preventDefault(); press(m); } };
  box.tabIndex = 0; box.focus(); draw();
}

/* ---------------- Paint ---------------- */
function paintApp(box) {
  const cols = ['#111827', '#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
  box.innerHTML = `<div class="pc-tool">${cols.map((c, i) => `<button class="pc-col${i === 0 ? ' on' : ''}" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}
    <label class="pc-chk">Size <input type="range" id="pSize" min="2" max="30" value="6"></label><button data-t="eraser">Eraser</button><button data-t="clear">Clear</button><button data-t="save">Download .png</button></div>
    <canvas class="pc-canvas" aria-label="Drawing area"></canvas>`;
  const cv = box.querySelector('canvas'), cx = cv.getContext('2d');
  let col = cols[0], er = false, last = null;
  const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), img = cv.width ? cx.getImageData(0, 0, cv.width, cv.height) : null;
    cv.width = Math.max(10, r.width * d); cv.height = Math.max(10, r.height * d); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); if (img) cx.putImageData(img, 0, 0);
    else { const saved = store.get('paint', ''); if (saved) { const im = new Image(); im.onload = () => cx.drawImage(im, 0, 0); im.src = saved; } } };
  requestAnimationFrame(fit);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); last = pos(e); dot(last); };
  cv.onpointermove = e => { if (!last) return; const p = pos(e); cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = er ? '#fff' : col; cx.lineWidth = +box.querySelector('#pSize').value * (cv.width / cv.getBoundingClientRect().width);
    cx.beginPath(); cx.moveTo(...last); cx.lineTo(...p); cx.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { if (last) { last = null; try { store.set('paint', cv.toDataURL('image/png')); } catch (x) {} } };
  const dot = p => { cx.fillStyle = er ? '#fff' : col; cx.beginPath(); cx.arc(p[0], p[1], +box.querySelector('#pSize').value / 2 * (cv.width / cv.getBoundingClientRect().width), 0, 7); cx.fill(); };
  box.querySelector('.pc-tool').onclick = e => { const c = e.target.closest('[data-c]'), t = e.target.closest('[data-t]');
    if (c) { col = c.dataset.c; er = false; box.querySelectorAll('.pc-col').forEach(b => b.classList.toggle('on', b === c)); box.querySelector('[data-t="eraser"]').classList.remove('on'); }
    if (t && t.dataset.t === 'eraser') { er = !er; t.classList.toggle('on', er); }
    if (t && t.dataset.t === 'clear' && confirm('Clear the drawing?')) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); store.set('paint', ''); }
    if (t && t.dataset.t === 'save') { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'my-drawing.png'; a.click(); } };
}
