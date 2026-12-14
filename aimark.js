/* ============================================================
   EICT — AI marking (Claude), shared by Admin → Weekly marks and
   the Checkpoint Manager.

   1. Sir saves a marking scheme for a paper (text and/or files).
   2. "🤖 Mark with AI" sends the student's answer sheet (their Drive
      link, or a paper sir uploaded) and the scheme to the Drive-upload
      Apps Script, which asks Claude (Message Batches, half price).
   3. Claude's marks come back as a suggestion in aimark/{id}. Sir
      checks them, changes anything, and presses Send — only then
      does the student see a mark.

   The Claude key lives only in the Apps Script. This file never sees it.
   ============================================================ */
(function () {
  let X = null, URL_ = null;          /* X: {db, auth, doc, getDoc, setDoc, getDocs, collection, serverTimestamp} */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const D = (...p) => X.doc(X.db, ...p);
  const PRICE = { 'claude-opus-5-5': [2, 10, 0.1], 'claude-sonnet-5-5': [1, 5, 0.05] };   /* batch $ per million tokens: in, out, cache read */
  const MODELS = [['claude-opus-5-5', 'Claude Opus 5.5 — best marking (≈ $0.05–0.15 a paper)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 — cheaper (≈ $0.03–0.08 a paper)']];

  const ERR = {
    owner: 'Only sir can use AI marking. Sign in again.',
    nokey: 'The Claude key is not in the Apps Script yet. Add ANTHROPIC_API_KEY in its Script Properties (see the setup steps).',
    badkey: 'Claude did not accept the key. Make a new key at console.anthropic.com and put it in the Apps Script\'s Script Properties.',
    busy: 'Claude is busy. Try again in a minute.',
    noscheme: 'Add the marking scheme for this paper first (weekly papers: Study plan → the week → 📝 Marking scheme; checkpoints: 🤖 Marking scheme).',
    nocredit: 'Your Claude account has no credits left, so Claude did not mark it. Add credits at console.anthropic.com → Billing, or mark this paper yourself.',
    nopaper: 'There is no answer sheet to mark.',
    access: 'Claude could not open this paper — the student\'s link is not shared with you, or it was deleted. Upload the paper yourself (📎 Upload paper).',
    link: 'This is not a link Claude can open. Upload the paper yourself (📎 Upload paper).',
    type: 'This file is not a PDF or a photo. Upload a PDF or photos of the paper (📎 Upload paper).',
    big: 'The file is over 30 MB. Upload a smaller PDF (📎 Upload paper).',
    refusal: 'Claude would not mark this paper. Mark it yourself.',
    long: 'The answer was too long for Claude. Try again, or mark it yourself.',
    expired: 'Claude took too long (24 hours). Press Mark with AI again.',
    signin: 'The Apps Script at your Drive-upload URL is still the OLD code, so it did not understand this. In Apps Script: check the new code is pasted and saved, then Deploy → Manage deployments → ✏ → Version: New version → Deploy. Open that Web app URL in a browser: it must show "v":2. It must also be the same URL as in Checkpoint Manager → Drive upload.',
    action: 'The Apps Script is an old version. Paste the new code and deploy a new version (see the setup steps).',
    kind: 'The Apps Script is an old version. Paste the new code and deploy a new version.',
    nourl: 'Set up the Drive upload Apps Script first (Checkpoint Manager → Drive upload).'
  };
  const why = (e, x) => (ERR[e] || 'Something went wrong (' + e + ').') + (x && x.label && e === 'access' ? ' [' + x.label + ']' : '');

  function init(x) { X = x; }
  async function url() {
    if (URL_) return URL_;
    try { const s = await X.getDoc(D('cp', '_settings')); URL_ = (s.exists() && s.data().uploadUrl) || ''; } catch (e) { URL_ = ''; }
    return URL_;
  }
  async function call(body) {
    const u = await url(); if (!u) return { ok: false, error: 'nourl' };
    const token = await X.auth.currentUser.getIdToken();
    try {
      const r = await fetch(u, { method: 'POST', body: JSON.stringify({ token, ...body }) });   /* plain text: no extra CORS check */
      return await r.json();
    } catch (e) { return { ok: false, error: 'net', detail: e.message }; }
  }
  ERR.net = 'Could not reach the Apps Script. Check your internet and try again.';

  /* photos → one PDF (if jsPDF is on the page); a PDF stays as it is */
  async function oneFile(files, name) {
    files = [...files]; if (!files.length) throw new Error('Choose a file.');
    if (files.length === 1) return files[0];
    if (!window.jspdf) await new Promise(ok => { const sc = document.createElement('script'); sc.src = window.EICT_JSPDF_URL || 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });
    if (!window.jspdf) return files[0];
    if (files.some(f => f.type === 'application/pdf')) return files.find(f => f.type === 'application/pdf');
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    for (let i = 0; i < files.length; i++) {
      const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(files[i]); });
      const k = Math.min(1, 2000 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      if (i) doc.addPage();
      const W = 210, H = 297, M = 6, s = Math.min((W - 2 * M) / cv.width, (H - 2 * M) / cv.height);
      doc.addImage(cv.toDataURL('image/jpeg', .85), 'JPEG', (W - cv.width * s) / 2, (H - cv.height * s) / 2, cv.width * s, cv.height * s, undefined, 'FAST');
    }
    return new File([doc.output('blob')], (name || 'paper') + '.pdf', { type: 'application/pdf' });
  }
  async function upload(kind, meta, files) {
    const f = await oneFile(files, meta.code || 'paper');
    if (f.size > 20 * 1048576) return { ok: false, error: 'big' };
    const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
    return call({ action: 'upload', kind, mime: f.type || 'application/pdf', data, ...meta });
  }

  /* ---------- marking schemes: aiScheme/{key} = {label, text, files:[{url,name}]} ---------- */
  async function scheme(key) { try { const s = await X.getDoc(D('aiScheme', key)); return s.exists() ? s.data() : null; } catch (e) { return null; } }
  async function saveScheme(key, v) { await X.setDoc(D('aiScheme', key), { ...v, updated: X.serverTimestamp() }, { merge: true }); }
  async function settings() { return (await scheme('_settings')) || {}; }

  /* ---------- one paper: start, then poll ---------- */
  async function start(id, job) {
    const set = await settings(), sc = job.scheme !== undefined ? job.scheme : await scheme(job.schemeKey);
    if (!sc || !(sc.text || (sc.files || []).length)) return save(id, { status: 'error', error: 'noscheme' });
    await save(id, { status: 'sending', error: '', result: null, at: X.serverTimestamp() });
    const r = await call({ action: 'mark', id, model: job.model || set.model, scheme: { text: sc.text || '', files: (sc.files || []).map(f => f.url) }, paper: job.paper || '', mcq: job.mcq || null, pages: job.pages || null,
      note: [set.note, sc.note].filter(Boolean).join('\n'), papers: job.papers, parts: job.parts, label: job.label, student: job.student, lang: job.lang });
    if (!r.ok) return save(id, { status: 'error', error: r.error || 'ai', detail: r.detail || '', label: r.label || '', link: r.url || '' });
    return save(id, { status: 'working', batch: r.batch, model: r.model, parts: job.parts, sentAt: Date.now() });
  }
  async function save(id, v) { const rec = { ...v, ref: id }; try { await X.setDoc(D('aimark', id), rec, { merge: true }); } catch (e) {} return rec; }
  async function get(id) { try { const s = await X.getDoc(D('aimark', id)); return s.exists() ? s.data() : null; } catch (e) { return null; } }
  async function poll(id, rec) {
    rec = rec || await get(id); if (!rec || rec.status !== 'working') return rec;
    const r = await call({ action: 'result', batch: rec.batch });
    if (!r.ok) return r.error === 'net' ? rec : save(id, { status: 'error', error: r.error || 'ai', detail: r.detail || '' });
    if (r.status !== 'done') return rec;
    const res = r.result || {}, cost = costOf(r.usage, rec.model);
    if (res.readable === false) return save(id, { status: 'error', error: 'unreadable', detail: res.problem || '', result: res, cost });
    return save(id, { status: 'ready', result: res, usage: r.usage || null, cost, doneAt: Date.now() });
  }
  ERR.unreadable = 'Claude says this is not a readable answer sheet. Open it and check, or upload the right file (📎 Upload paper).';
  function costOf(u, model) {
    if (!u) return 0; const p = PRICE[model] || PRICE['claude-opus-5-5'];
    return Math.round(((u.input_tokens || 0) * p[0] + (u.cache_creation_input_tokens || 0) * p[0] * 1.25 + (u.cache_read_input_tokens || 0) * p[2] + (u.output_tokens || 0) * p[1]) / 1e4) / 100;
  }
  /* what Claude says for each part, clamped to the maximums */
  function totals(rec) {
    const o = {}; ((rec && rec.result && rec.result.parts) || []).forEach(p => { const m = (rec.parts || []).find(x => x.key === p.key); const max = m ? m.max : p.max;
      o[p.key] = Math.max(0, Math.min(max, Math.round((+p.got || 0) * 2) / 2)); });
    return o;
  }
  async function monthCost() {
    try { const q = await X.getDocs(X.collection(X.db, 'aimark')); let c = 0, n = 0; const since = Date.now() - 30 * 864e5;
      q.forEach(d => { const v = d.data(); if ((v.doneAt || v.sentAt || 0) > since && v.cost) { c += v.cost; n++; } }); return { c: Math.round(c * 100) / 100, n }; }
    catch (e) { return { c: 0, n: 0 }; }
  }

  /* ---------- the review panel sir checks before sending ---------- */
  function css() {
    if (document.getElementById('aim-css')) return;
    const s = document.createElement('style'); s.id = 'aim-css';
    s.textContent = `
.aim{margin:10px 0 4px;padding:12px 14px;border-radius:12px;border:1px solid rgba(124,92,255,.45);background:rgba(124,92,255,.08);font-size:14px;line-height:1.5}
.aim b.t{display:block;margin-bottom:4px}.aim .bad{color:#e5484d}.aim .dim{opacity:.75;font-size:13px}
.aim table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13.5px}.aim td,.aim th{padding:4px 6px;border-top:1px solid rgba(127,127,127,.25);text-align:left;vertical-align:top}
.aim td.n{white-space:nowrap;text-align:right;font-weight:600}.aim .dbt{margin-top:6px;padding:8px 10px;border-radius:8px;background:rgba(255,193,7,.14);border-left:3px solid #f5a524}
.aim .spin{display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:aimS .8s linear infinite;vertical-align:-2px;margin-right:6px}
.aim-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
@keyframes aimS{to{transform:rotate(360deg)}}`;
    document.head.appendChild(s);
  }
  const ago = t => { const m = Math.round((Date.now() - (+t || Date.now())) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
  function panel(rec, labels) {
    css(); labels = labels || {};
    if (!rec) return '';
    if (rec.status === 'sending') return '<div class="aim"><span class="spin"></span>Sending the paper to Claude…</div>';
    if (rec.status === 'working') return `<div class="aim"><span class="spin"></span><b>Claude is marking this paper</b> <span class="dim">(sent ${ago(rec.sentAt)} — usually a few minutes; this page checks by itself)</span></div>`;
    if (rec.status === 'error') return `<div class="aim"><b class="t bad">🤖 ${esc(why(rec.error, rec))}</b>${rec.detail ? `<div class="dim">${esc(String(rec.detail).slice(0, 240))}</div>` : ''}${rec.link ? `<div class="dim">Link: <a href="${esc(rec.link)}" target="_blank" rel="noopener">${esc(rec.link.slice(0, 80))}</a></div>` : ''}</div>`;
    if (rec.status === 'approved') return `<div class="aim"><b class="t">🤖 Marked with AI · sent after your check</b></div>`;
    if (rec.status !== 'ready') return '';
    const r = rec.result || {}, t = totals(rec), parts = rec.parts || [];
    const ic = v => v === 'right' ? '<b style="color:#16a34a">✓</b>' : v === 'wrong' ? '<b style="color:#dc2626">✗</b>' : v === 'partial' ? '<b style="color:#d97706">◐</b>' : '';
    const qs = (r.questions || []).map(q => `<tr><td>${ic(q.verdict)} ${esc(labels[q.part] || (parts.find(p => p.key === q.part) || {}).label || q.part)} · <b>${esc(q.q)}</b></td><td>${q.answer ? '<span class="dim">Answer:</span> ' + esc(q.answer) + '<br>' : ''}${esc(q.why)}</td><td class="n">${+q.got} / ${+q.max}</td></tr>`).join('');
    return `<div class="aim"><b class="t">🤖 Claude's marks — a suggestion. Check them; the boxes below are filled in. Change anything, then Send.</b>
      <div>${(r.questions || []).length ? `<b style="color:#16a34a">✓ ${(r.questions || []).filter(q => q.verdict === 'right').length}</b> · <b style="color:#dc2626">✗ ${(r.questions || []).filter(q => q.verdict === 'wrong').length}</b> · <b style="color:#d97706">◐ ${(r.questions || []).filter(q => q.verdict === 'partial').length}</b> &nbsp; ` : ''}${parts.map(p => `${esc(p.label)}: <b>${t[p.key] != null ? t[p.key] : '—'} / ${p.max}</b>`).join(' · ')}${r.name_on_paper ? ` <span class="dim">· name on paper: ${esc(r.name_on_paper)}</span>` : ''}</div>
      ${qs ? `<details${(r.questions || []).length <= 12 ? ' open' : ''}><summary>Question by question (${(r.questions || []).length})</summary><table><tr><th>Question</th><th>Why</th><th>Marks</th></tr>${qs}</table></details>` : ''}
      ${r.doubts ? `<div class="dbt"><b>⚠ Please check:</b> ${esc(r.doubts)}</div>` : ''}
      <div class="dim" style="margin-top:6px">${esc(rec.model || '')}${rec.cost ? ' · ≈ $' + rec.cost.toFixed(2) : ''} · marked ${ago(rec.doneAt)}</div></div>`;
  }

  /* "Test the connection": the Apps Script, the key, and whether Claude accepts the key (that check is free) */
  function pingText(j) {
    if (!j || !j.ok) return why((j && j.error) || 'net');
    if (!j.ai) return 'Connected, but the Claude key is missing in the Apps Script (Script Properties → ANTHROPIC_API_KEY).';
    if (j.keyOk === false) return ERR.badkey;
    if (j.keyOk === true) return '✓ Connected, and Claude accepted the key. (Credits are not checked here: with none left, marking says so.)';
    return '✓ Connected. Claude key found. (Deploy the newest Apps Script to also check the key.)';
  }

  /* ---------- papers marked the moment a student sends them (the Apps Script keeps the list) ---------- */
  async function jobs() { const r = await call({ action: 'jobs' }); return r.ok ? r.jobs || {} : {}; }
  async function jobDone(ids) { if (ids.length) await call({ action: 'jobdone', ids }); }
  async function sync(o) { return call({ action: 'sync', ...o }); }

  /* ---------- the marked PDF: the student's pages with ✓ / ✗ and marks, then the marking report ---------- */
  const B64 = d => { const b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const load = src => new Promise(ok => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = ok; document.head.appendChild(sc); });
  async function pdfLib() {
    if (window.PDFLib) return window.PDFLib;
    for (const u of [window.EICT_PDFLIB_URL, 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js', 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js'].filter(Boolean)) {
      await load(u); if (window.PDFLib) return window.PDFLib; }
    throw new Error('Could not load the PDF maker. Check the internet and try again.');
  }
  const ascii = t => String(t == null ? '' : t).replace(/[^\x20-\x7E]/g, '').slice(0, 24);
  /* an image the PDF can hold (webp/gif → jpeg through a canvas) */
  async function imgBytes(mime, data) {
    if (mime === 'image/png' || mime === 'image/jpeg') return { png: mime === 'image/png', bytes: B64(data) };
    const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = no; x.src = 'data:' + mime + ';base64,' + data; });
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0);
    return { png: false, bytes: B64(cv.toDataURL('image/jpeg', .9).split(',')[1]) };
  }
  /* report pages drawn on a canvas, so Sinhala text prints right */
  function reportPages(rec, meta) {
    const W = 1240, H = 1754, M = 90, r = rec.result || {}, t = totals(rec), parts = rec.parts || [];
    const F = "'Noto Sans Sinhala','Iskoola Pota','Nirmala UI',system-ui,sans-serif";
    const pages = []; let cv, g, y;
    const page = () => { cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'top'; y = M; pages.push(cv); };
    const lines = (txt, font, maxW) => { g.font = font; const out = []; String(txt || '').split('\n').forEach(par => { let ln = ''; par.split(/\s+/).forEach(w => { const tr = ln ? ln + ' ' + w : w; if (g.measureText(tr).width > maxW && ln) { out.push(ln); ln = w; } else ln = tr; }); out.push(ln); }); return out; };
    const text = (txt, font, color, x, lh, maxW) => { const ls = lines(txt, font, maxW); ls.forEach(l => { if (y + lh > H - M) { page(); } g.font = font; g.fillStyle = color; g.fillText(l, x, y); y += lh; }); };
    page();
    text('Marking — ' + (meta.label || ''), 'bold 40px ' + F, '#111827', M, 52, W - 2 * M);
    text((meta.student || '') + (meta.date ? '  ·  ' + meta.date : ''), '28px ' + F, '#4b5563', M, 40, W - 2 * M); y += 10;
    text(meta.final != null ? 'Mark: ' + meta.final + ' / ' + (meta.max || 100) : parts.map(p => p.label + ': ' + (t[p.key] != null ? t[p.key] : '—') + ' / ' + p.max).join('    '), 'bold 44px ' + F, '#b91c1c', M, 60, W - 2 * M); y += 16;
    (r.questions || []).forEach(q => {
      if (y + 120 > H - M) page();
      const col = q.verdict === 'right' ? '#16a34a' : q.verdict === 'wrong' ? '#dc2626' : '#d97706', icon = q.verdict === 'right' ? '✓' : q.verdict === 'wrong' ? '✗' : '◐';
      g.strokeStyle = '#e5e7eb'; g.lineWidth = 2; g.beginPath(); g.moveTo(M, y); g.lineTo(W - M, y); g.stroke(); y += 14;
      g.font = 'bold 34px ' + F; g.fillStyle = col; g.fillText(icon, M, y);
      g.fillStyle = '#111827'; g.fillText('Q' + q.q, M + 50, y);
      const mk = (+q.got) + ' / ' + (+q.max); g.fillStyle = col; g.fillText(mk, W - M - g.measureText(mk).width, y); y += 46;
      if (q.verdict !== 'right' && q.answer) text('Correct answer: ' + q.answer, '28px ' + F, '#065f46', M + 50, 38, W - 2 * M - 50);
      if (q.why) text(q.why, '27px ' + F, '#374151', M + 50, 37, W - 2 * M - 50);
      y += 8;
    });
    if (r.feedback) { y += 20; text('Note', 'bold 32px ' + F, '#111827', M, 44, W - 2 * M); text(r.feedback, '28px ' + F, '#374151', M, 39, W - 2 * M); }
    return pages;
  }
  /* ---------- the student's pages as pictures: what Claude sees is exactly what the marks are drawn on ---------- */
  async function pdfjs() {
    if (window.pdfjsLib) return window.pdfjsLib;
    const base = window.EICT_PDFJS_BASE || 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
    await load(base + 'pdf.min.js');
    if (!window.pdfjsLib) throw new Error('Could not load the PDF reader. Check the internet and try again.');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    return window.pdfjsLib;
  }
  /* every page of the files, drawn on canvases W pixels wide (rotation and crop as any PDF viewer shows them) */
  async function pagesOf(files, W) {
    const out = [];
    for (const f of files || []) {
      if (out.length >= 20) break;
      if (f.mime === 'application/pdf') {
        const lib = await pdfjs(), doc = await lib.getDocument({ data: B64(f.data) }).promise;
        for (let p = 1; p <= doc.numPages && out.length < 20; p++) {
          const pg = await doc.getPage(p), v1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: W / v1.width });
          const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
          const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
          await pg.render({ canvasContext: g, viewport: vp }).promise; out.push(cv);
        }
      } else {
        const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = no; x.src = 'data:' + f.mime + ';base64,' + f.data; });
        const k = Math.min(1, W / im.naturalWidth), cv = document.createElement('canvas');
        cv.width = Math.round(im.naturalWidth * k); cv.height = Math.round(im.naturalHeight * k);
        const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); out.push(cv);
      }
    }
    return out;
  }
  /* a copy with a red coordinate grid: Claude reads positions off it (percent of width / height) */
  function withGrid(src) {
    const cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height;
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, fs = Math.max(12, Math.round(W / 70));
    g.drawImage(src, 0, 0);
    for (let i = 5; i < 100; i += 5) {
      const major = i % 10 === 0; g.strokeStyle = major ? 'rgba(220,0,0,.38)' : 'rgba(220,0,0,.14)'; g.lineWidth = major ? 1.4 : 1;
      g.beginPath(); g.moveTo(W * i / 100, 0); g.lineTo(W * i / 100, H); g.moveTo(0, H * i / 100); g.lineTo(W, H * i / 100); g.stroke();
      if (!major) continue;
      g.font = 'bold ' + fs + 'px Arial,sans-serif'; g.textBaseline = 'top';
      const lab = (t, x, y) => { const w = g.measureText(t).width + 6; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(x, y, w, fs + 4); g.fillStyle = '#c00000'; g.fillText(t, x + 3, y + 2); };
      lab(String(i), W * i / 100 - fs * .6, 1); lab(String(i), W * i / 100 - fs * .6, H - fs - 5);         /* x along the top and bottom */
      lab(String(i), 1, H * i / 100 - fs / 2); lab(String(i), W - fs * 1.6 - 6, H * i / 100 - fs / 2);    /* y down both sides */
    }
    return cv;
  }
  const jpeg = (cv, q) => cv.toDataURL('image/jpeg', q || .78).split(',')[1];
  /* the pages to send to Claude: [{data, w, h}] — gridded JPEGs */
  async function gridPages(files) { return (await pagesOf(files, 1200)).map(cv => ({ data: jpeg(withGrid(cv), .74), w: cv.width, h: cv.height })); }
  async function sendPages(url) { const r = await call({ action: 'file', url }); if (!r.ok) throw new Error(why(r.error || 'ai')); return gridPages(r.files || []); }

  /* ---------- teacher-style marking: red ticks, crosses with the right answer, circled scores, notes ---------- */
  const RED = '#d91c1c', FONT = "'Noto Sans Sinhala','Iskoola Pota','Nirmala UI','Helvetica Neue',Arial,sans-serif", PX = 3;   /* canvas pixels per PDF point */
  /* any text as a picture, so Sinhala prints right: {png, w, h} in points */
  function txtPic(text, o) {
    o = o || {}; const size = (o.size || 7.5) * PX, pad = (o.pad == null ? 4 : o.pad) * PX, maxW = (o.width || 200) * PX, lh = size * 1.28;
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), font = (o.bold ? 'bold ' : '') + size + 'px ' + FONT;
    g.font = font; const lines = [];
    String(text || '').split('\n').forEach(par => { let ln = ''; String(par).split(/ +/).forEach(w => { const t = ln ? ln + ' ' + w : w; if (g.measureText(t).width > maxW - 2 * pad && ln) { lines.push(ln); ln = w; } else ln = t; }); lines.push(ln); });
    const tw = o.fit ? Math.min(maxW, Math.max(...lines.map(l => g.measureText(l).width)) + 2 * pad) : maxW;
    cv.width = Math.ceil(tw + (o.ellipse ? size : 0)); cv.height = Math.ceil(lines.length * lh + 2 * pad + (o.ellipse ? size * .5 : 0));
    g.font = font; g.textBaseline = 'top';
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, cv.width, cv.height); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 1.2 * PX / 2; g.strokeRect(1, 1, cv.width - 2, cv.height - 2); }
    if (o.ellipse) { g.strokeStyle = o.color || RED; g.lineWidth = 1.3 * PX / 1.5; g.beginPath(); g.ellipse(cv.width / 2, cv.height / 2, cv.width / 2 - 2, cv.height / 2 - 2, 0, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = o.color || RED;
    lines.forEach((l, i) => { const lw = g.measureText(l).width, x = o.ellipse || o.center ? (cv.width - lw) / 2 : pad; g.fillText(l, x, pad + (o.ellipse ? size * .25 : 0) + i * lh); });
    return { png: B64(cv.toDataURL('image/png').split(',')[1]), w: cv.width / PX, h: cv.height / PX };
  }
  async function putPic(out, pg, pic, x, yTop) { const img = await out.embedPng(pic.png); pg.drawImage(img, { x, y: yTop - pic.h, width: pic.w, height: pic.h }); return pic; }
  function tick(pg, x, y, s, c) { pg.drawLine({ start: { x: x - s * .45, y: y + s * .05 }, end: { x: x - s * .1, y: y - s * .4 }, thickness: s * .14, color: c, lineCap: 1 });
    pg.drawLine({ start: { x: x - s * .1, y: y - s * .4 }, end: { x: x + s * .55, y: y + s * .55 }, thickness: s * .14, color: c, lineCap: 1 }); }
  function cross(pg, x, y, s, c) { pg.drawLine({ start: { x: x - s * .4, y: y + s * .4 }, end: { x: x + s * .4, y: y - s * .4 }, thickness: s * .13, color: c, lineCap: 1 });
    pg.drawLine({ start: { x: x - s * .4, y: y - s * .4 }, end: { x: x + s * .4, y: y + s * .4 }, thickness: s * .13, color: c, lineCap: 1 }); }
  const frac = v => Math.max(0, Math.min(1, +v || 0));
  async function teacherMarks(P, out, areas, rec, meta) {
    const { rgb } = P, red = rgb(.85, .11, .11), r = rec.result || {}, n = out.getPageCount(), t = totals(rec), parts = rec.parts || [];
    const at = (pi, fx, fy) => { const a = areas[pi]; return { x: a.x + frac(fx) * a.w, y: a.y + a.h * (1 - frac(fy)), a }; };
    for (const m of r.marks || []) {
      if (!(m.page >= 1 && m.page <= n)) continue;
      const pi = m.page - 1, pg = out.getPage(pi), p = at(pi, m.x, m.y), s = p.a.w * .03;
      if (m.kind === 'tick') tick(pg, p.x, p.y, s, red);
      else if (m.kind === 'cross') { cross(pg, p.x, p.y, s, red); if (m.text) await putPic(out, pg, txtPic(m.text, { size: 8.5, bold: true, fit: true, width: 150, pad: 1 }), p.x + s * .7, p.y + s * .45); }
      else if (m.kind === 'score') { const pic = txtPic(m.text, { size: 10.5, bold: true, fit: true, ellipse: true, width: 80, pad: 2 }); await putPic(out, pg, pic, Math.min(p.x, p.a.x + p.a.w - pic.w - 2), p.y + pic.h / 2); }
      else if (m.kind === 'note') { const w = Math.max(.25, Math.min(.95, +m.w || .8)) * p.a.w, x = Math.min(p.x, p.a.x + p.a.w - w - 2);
        await putPic(out, pg, txtPic(m.text, { size: 7.2, width: w, bg: 'rgba(255,255,255,.86)', border: RED, pad: 3 }), x, p.y); }
    }
    /* the band across the top of page 1 */
    const fin = meta.final != null ? meta.final : parts.reduce((a, p) => a + (+t[p.key] || 0), 0);
    const head = parts.length > 1 ? 'MARKS -  ' + parts.map(p => p.label + ': ' + (t[p.key] != null ? t[p.key] : '-') + ' / ' + p.max).join('  |  ') + '  |  TOTAL: ' + fin + ' / ' + (meta.max || 100)
      : 'MARK: ' + fin + ' / ' + (meta.max || 100);
    { const a = areas[0], pg = out.getPage(0); await putPic(out, pg, txtPic(head, { size: 8.5, bold: true, width: a.w * .9, bg: 'rgba(255,255,255,.92)', border: RED, pad: 3 }), a.x + a.w * .05, a.y + a.h - 4); }
    /* the mark summary, with the MCQ answers ticked */
    const mq = (r.questions || []).filter(q => !(q.page >= 1) && /^\d+$/.test(String(q.q).trim())).sort((a, b) => +a.q - +b.q);
    let sum = (r.summary && r.summary.text) || '';
    if (mq.length) sum += '\n\nPART A - MCQ (answered on the website)\n' + mq.map((q, i) => 'Q' + q.q + ':\u00a0(' + ((meta.mcq || [])[+q.q - 1] || '-') + ')\u00a0' + (q.verdict === 'right' ? '✓' : '✗') + ((i + 1) % 5 ? '\u2003\u2003' : '\n')).join('');
    if (sum.trim()) {
      const sp = r.summary || {}, onPage = sp.page >= 1 && sp.page <= n;
      if (onPage) { const p = at(sp.page - 1, sp.x, sp.y), w = Math.max(.4, Math.min(.95, +sp.w || .85)) * p.a.w;
        await putPic(out, out.getPage(sp.page - 1), txtPic(sum, { size: 7.8, bold: true, width: w, bg: 'rgba(255,255,255,.9)', border: RED, pad: 4 }), Math.min(p.x, p.a.x + p.a.w - w - 2), p.y); }
      else { const pg = out.addPage([595.28, 841.89]); await putPic(out, pg, txtPic(sum, { size: 11, bold: true, width: 515, border: RED, pad: 8 }), 40, 800); }
    }
  }
  async function buildMarked(rec, files, meta) {
    meta = meta || {};
    if (((rec.result || {}).marks || []).length) {          /* teacher-style: everything on the student's own pages */
      /* the pages exactly as Claude saw them (rotation and crop included), so every mark lands where Claude put it */
      const P = await pdfLib(), out = await P.PDFDocument.create(), areas = [];
      for (const cv of await pagesOf(files, 1500)) {
        const img = await out.embedJpg(B64(jpeg(cv, .86))), w = 595.28, h = w * cv.height / cv.width, pg = out.addPage([w, h]);
        pg.drawImage(img, { x: 0, y: 0, width: w, height: h }); areas.push({ x: 0, y: 0, w, h });
      }
      await teacherMarks(P, out, areas, rec, meta);
      return new Blob([await out.save()], { type: 'application/pdf' });
    }
    return buildPlain(rec, files, meta);
  }
  /* papers marked before v5.20 (no "marks" list): margin boxes + a report page */
  async function buildPlain(rec, files, meta) {
    const P = await pdfLib(), { PDFDocument, rgb, StandardFonts } = P;
    const out = await PDFDocument.create(), font = await out.embedFont(StandardFonts.HelveticaBold);
    for (const f of files) {
      if (f.mime === 'application/pdf') { const d = await PDFDocument.load(B64(f.data), { ignoreEncryption: true }); (await out.copyPages(d, d.getPageIndices())).forEach(pg => out.addPage(pg)); }
      else { const im = await imgBytes(f.mime, f.data), img = im.png ? await out.embedPng(im.bytes) : await out.embedJpg(im.bytes);
        const pg = out.addPage([595.28, 841.89]), k = Math.min(575 / img.width, 822 / img.height);
        pg.drawImage(img, { x: (595.28 - img.width * k) / 2, y: (841.89 - img.height * k) / 2, width: img.width * k, height: img.height * k }); }
    }
    const n = out.getPageCount(), red = rgb(.86, .15, .15), green = rgb(.09, .64, .29), amber = rgb(.85, .47, .02);
    ((rec.result || {}).questions || []).forEach(q => {
      const pi = Math.min(n, Math.max(1, +q.page || 1)) - 1, pg = out.getPage(pi), { width: w, height: h } = pg.getSize();
      const yy = Math.max(40, Math.min(h - 30, h * (1 - Math.max(0, Math.min(1, +q.y || 0))) - 14)), x = w - 92, c = q.verdict === 'right' ? green : q.verdict === 'wrong' ? red : amber;
      pg.drawRectangle({ x: x - 6, y: yy - 8, width: 92, height: 34, color: rgb(1, 1, 1), opacity: .78, borderColor: c, borderWidth: 1 });
      if (q.verdict === 'wrong') { pg.drawLine({ start: { x, y: yy - 2 }, end: { x: x + 18, y: yy + 20 }, thickness: 3, color: c }); pg.drawLine({ start: { x, y: yy + 20 }, end: { x: x + 18, y: yy - 2 }, thickness: 3, color: c }); }
      else { pg.drawLine({ start: { x, y: yy + 9 }, end: { x: x + 7, y: yy }, thickness: 3, color: c }); pg.drawLine({ start: { x: x + 7, y: yy }, end: { x: x + 20, y: yy + 22 }, thickness: 3, color: c });
        if (q.verdict === 'partial') pg.drawLine({ start: { x: x + 2, y: yy + 18 }, end: { x: x + 18, y: yy + 4 }, thickness: 2, color: c }); }
      pg.drawText(ascii('Q' + q.q), { x: x + 24, y: yy + 12, size: 8, font, color: rgb(.2, .2, .2) });
      pg.drawText(ascii((+q.got) + '/' + (+q.max)), { x: x + 24, y: yy, size: 11, font, color: c });
    });
    const t = totals(rec), first = out.getPage(0), fs = first.getSize();
    first.drawText(ascii(meta.final != null ? meta.final + '/' + (meta.max || 100) : (rec.parts || []).map(p => (t[p.key] != null ? t[p.key] : '-') + '/' + p.max).join('  ')), { x: fs.width - 150, y: fs.height - 40, size: 22, font, color: red });
    for (const cv of reportPages(rec, meta)) { const img = await out.embedPng(B64(cv.toDataURL('image/png').split(',')[1])); const pg = out.addPage([595.28, 841.89]); pg.drawImage(img, { x: 0, y: 0, width: 595.28, height: 841.89 }); }
    return new Blob([await out.save()], { type: 'application/pdf' });
  }
  async function marked(rec, url, meta) {
    const r = await call({ action: 'file', url });
    if (!r.ok) throw new Error(why(r.error || 'ai'));
    return buildMarked(rec, r.files || [], meta);
  }
  async function uploadBlob(kind, meta, blob, name) { return upload(kind, meta, [new File([blob], (name || 'marked') + '.pdf', { type: 'application/pdf' })]); }

  window.EICT_AIM = { gridPages, sendPages, pagesOf, jobs, jobDone, sync, marked, buildMarked, uploadBlob, pingText, init, url, call, upload, scheme, saveScheme, settings, start, poll, get, save, totals, panel, why, monthCost, MODELS, css, esc };
})();
