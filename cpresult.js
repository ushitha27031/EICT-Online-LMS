/* ============================================================
   EICT — "Your checkpoint marks are out!" popup.

   On the class pages, the study plan and the checkpoint page: as soon
   as sir sends a student's checkpoint result (marks/{code}.cp), a
   window opens once with everything — total, %, place, badge, coins,
   MCQ / Structured / Essay, sir's note and the marked paper.

   It opens once per result. "Seen" is kept in journey/{code}.cpSeen
   (and this browser), so it does not open again on another device.
   If sir changes the marks or adds the marked paper, it opens again
   as "updated". After that the result stays on the checkpoint page
   (cp/) and in My Marks on the study plan.
   ============================================================ */
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
  const CP = window.EICT_CP_BASE != null ? window.EICT_CP_BASE : 'cp/index.html';   /* the checkpoint page, from this page */
  const LS = 'eict-cpseen-';
  let F = null, FB = null, ME = null, SEEN = {}, QUEUE = [], open = false, unsub = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sig = r => [r.absent ? 'x' : r.total, r.pct, r.sheet || '', r.note || ''].join('|');   /* what the student saw; the place may move by itself */
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LS + ME.code) || '{}') || {}; } catch (e) { return {}; } };
  const lsSet = v => { try { localStorage.setItem(LS + ME.code, JSON.stringify(v)); } catch (e) {} };

  function css() {
    const s = document.createElement('style'); s.id = 'ecr-css';
    s.textContent = `
.ecr-ov{position:fixed;inset:0;z-index:2147482500;background:rgba(3,6,14,.7);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(4px);animation:ecrF .25s ease}
.ecr{position:relative;width:min(520px,100%);max-height:calc(100vh - 28px);overflow:auto;background:linear-gradient(160deg,#1e1b4b,#0f172a 60%);color:#eef2ff;border:1px solid rgba(255,201,60,.45);border-radius:20px;padding:22px 20px 18px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 24px 70px rgba(0,0,0,.55);animation:ecrP .35s cubic-bezier(.2,1.4,.4,1)}
.ecr .x{position:absolute;top:8px;right:10px;background:none;border:0;color:#a5b4fc;font-size:28px;line-height:1;cursor:pointer}
.ecr .k{font:700 12px/1 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;color:#ffc93c}
.ecr h3{margin:6px 0 2px;font-size:21px;line-height:1.25}.ecr .m{color:#a5b4fc;font-size:13.5px}
.ecr .big{display:flex;align-items:flex-end;justify-content:center;gap:16px;margin:16px 0 6px;text-align:center}
.ecr .big b{display:block;font-size:44px;line-height:1;color:#fff}.ecr .big span{font-size:13px;color:#a5b4fc}
.ecr .big .pc b{color:#ffc93c}
.ecr .tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
.ecr .tiles div{background:rgba(255,255,255,.06);border:1px solid rgba(165,180,252,.2);border-radius:12px;padding:9px 6px;text-align:center}
.ecr .tiles b{display:block;font-size:19px}.ecr .tiles span{font-size:12px;color:#a5b4fc}
.ecr table{width:100%;border-collapse:collapse;margin:6px 0 4px;font-size:14px}
.ecr td{padding:6px 4px;border-top:1px solid rgba(165,180,252,.15)}.ecr td:last-child{text-align:right;white-space:nowrap;font-weight:600}
.ecr tr.f td{border-top:2px solid rgba(255,201,60,.5);color:#ffc93c}
.ecr .note{background:rgba(255,201,60,.1);border-left:3px solid #ffc93c;border-radius:8px;padding:9px 11px;margin:12px 0 4px;white-space:pre-line}
.ecr .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.ecr a.b,.ecr button.b{flex:1 1 auto;display:inline-flex;justify-content:center;align-items:center;gap:6px;padding:11px 14px;border-radius:12px;border:1px solid rgba(165,180,252,.35);background:#1e293b;color:#eef2ff;font:700 14.5px system-ui,sans-serif;text-decoration:none;cursor:pointer}
.ecr .b.p{background:linear-gradient(135deg,#f59e0b,#f97316);border-color:#f59e0b;color:#1c1003}
.ecr .medal{font-size:40px;line-height:1}
.ecr-fx{position:fixed;inset:0;pointer-events:none;z-index:2147482600;overflow:hidden}
.ecr-fx i{position:absolute;top:-12px;width:8px;height:12px;border-radius:2px;animation:ecrC 2.6s linear forwards}
@keyframes ecrF{from{opacity:0}}@keyframes ecrP{from{transform:scale(.85);opacity:0}}
@keyframes ecrC{to{transform:translateY(105vh) rotate(720deg)}}`;
    document.head.appendChild(s);
  }
  function confetti() {
    const fx = document.createElement('div'); fx.className = 'ecr-fx';
    const cl = ['#ffc93c', '#f97316', '#38e1ff', '#7cf29b', '#a78bfa', '#ff4d6d'];
    for (let i = 0; i < 60; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cl[i % cl.length]; p.style.animationDelay = Math.random() * .8 + 's'; p.style.animationDuration = 2 + Math.random() * 1.4 + 's'; fx.appendChild(p); }
    document.body.appendChild(fx); setTimeout(() => fx.remove(), 4200);
  }

  async function start() {
    FB = await window.FB_READY; if (!FB || !FB.auth || !FB.db) return;
    try { F = await import(SDK); } catch (e) { return; }
    const on = u => {
      if (unsub) { unsub(); unsub = null; } ME = null; QUEUE = [];
      if (!u) return;
      F.getDoc(F.doc(FB.db, 'students', u.uid)).then(async s => {
        const d = s.exists() ? s.data() : null; if (!d || !d.code) return;
        ME = { uid: u.uid, code: d.code, name: d.name || '' };
        SEEN = lsGet();
        try { const j = await F.getDoc(F.doc(FB.db, 'journey', ME.code)); if (j.exists() && j.data().cpSeen) SEEN = { ...SEEN, ...j.data().cpSeen }; } catch (e) {}
        /* live: the window opens even if the page was already open when sir sent the marks */
        unsub = F.onSnapshot(F.doc(FB.db, 'marks', ME.code), m => check(m.exists() ? m.data().cp || {} : {}), () => {});
      }).catch(() => {});
    };
    if (FB.auth.onAuthStateChanged) FB.auth.onAuthStateChanged(on);
  }

  function check(cp) {
    const fresh = Object.keys(cp).map(id => ({ id, ...cp[id] }))
      .filter(r => r && (r.total != null || r.absent) && SEEN[r.id] !== sig(r) && !QUEUE.some(q => q.id === r.id))
      .sort((a, b) => (a.n || 0) - (b.n || 0));
    QUEUE.push(...fresh.map(r => ({ ...r, again: !!SEEN[r.id] })));
    if (!open) next();
  }
  async function next() {
    const r = QUEUE.shift(); if (!r) { open = false; return; }
    open = true;
    let c = null; try { const d = await F.getDoc(F.doc(FB.db, 'cp', r.id)); if (d.exists()) c = d.data(); } catch (e) {}
    show(r, c);
  }
  async function seen(r) {
    SEEN[r.id] = sig(r); lsSet(SEEN);
    try { await F.setDoc(F.doc(FB.db, 'journey', ME.code), { uid: ME.uid, cpSeen: { [r.id]: sig(r) } }, { merge: true }); } catch (e) {}
  }

  function show(r, c) {
    if (!document.getElementById('ecr-css')) css();
    const name = 'Checkpoint ' + String(r.n || '?').padStart(2, '0') + (r.title || (c && c.title) ? ' — ' + esc(r.title || c.title) : '');
    const B = { gold: ['🥇', 'Gold badge'], silver: ['🥈', 'Silver badge'], bronze: ['🥉', 'Bronze badge'] }[r.badge];
    const half = x => Math.round(x * 5) / 10;
    let rows = '';
    if (!r.absent) {
      if (r.scheme === 'al' && r.st != null && r.parts) rows =
        `<tr><td>MCQ</td><td>${r.a} / ${r.parts.mcq}</td></tr><tr><td>Structured</td><td>${r.st} / ${r.parts.st}</td></tr>` +
        `<tr><td>Essay</td><td>${r.es} / ${r.parts.es}</td></tr><tr><td>(Structured + Essay) ÷ 2</td><td>${r.half} / ${half(r.parts.st + r.parts.es)}</td></tr>` +
        `<tr class="f"><td><b>Final = MCQ + (Structured + Essay) ÷ 2</b></td><td>${r.total} / ${r.max}</td></tr>`;
      else rows =
        `<tr><td>${esc((c && c.secA && c.secA.title) || 'Part A')}</td><td>${r.a}${c && c.secA && c.secA.marks ? ' / ' + c.secA.marks : ''}</td></tr>` +
        (r.b != null ? `<tr><td>${esc((c && c.secB && c.secB.title) || 'Part B')}</td><td>${r.b}${c && c.secB && c.secB.marks ? ' / ' + c.secB.marks : ''}</td></tr>` : '') +
        `<tr class="f"><td><b>Total</b></td><td>${r.total} / ${r.max}</td></tr>`;
    }
    const ov = document.createElement('div'); ov.className = 'ecr-ov';
    ov.innerHTML = `<div class="ecr" role="dialog" aria-modal="true" aria-label="Checkpoint marks">
      <button class="x" type="button" data-x aria-label="Close">×</button>
      <div class="k">${r.again ? '✏️ Your marks were updated' : '🎉 Your marks are out'}</div>
      <h3>${name}</h3><div class="m">${esc(ME.name)}</div>
      ${r.absent ? '<p style="margin:16px 0 4px">You were marked <b>absent</b> for this checkpoint. Talk to sir if this is wrong.</p>' : `
      <div class="big"><div><b>${r.total}<span style="font-size:20px;color:#a5b4fc">/${r.max}</span></b><span>Total</span></div>
        <div class="pc"><b>${r.pct}%</b><span>Score</span></div>${B || r.trophy ? `<div><div class="medal">${r.trophy === '1st' ? '🏆' : B ? B[0] : '🏆'}</div><span>${B ? B[1] : ''}${r.trophy ? (B ? '<br>' : '') + r.trophy + ' place' : ''}</span></div>` : ''}</div>
      <div class="tiles"><div><b>${r.rank ? '#' + r.rank : '—'}</b><span>place of ${r.of || '—'}${r.of > 1 ? ' so far' : ''}</span></div>
        <div><b>+${+r.coins || 0}</b><span>coins</span></div><div><b>${B ? B[0] : '—'}</b><span>badge</span></div></div>
      <table>${rows}</table>`}
      ${r.note ? `<div class="note"><b>Note from sir</b><br>${esc(r.note)}</div>` : ''}
      <div class="row">
        ${r.sheet ? `<a class="b p" href="${esc(r.sheet)}" target="_blank" rel="noopener" data-go>📝 Open my marked paper</a>` : ''}
        <a class="b" href="${esc(CP)}#${esc(r.id)}" data-go>📊 See it on the checkpoint page</a>
        <button class="b" type="button" data-x>Close</button></div>
      <p class="m" style="margin:12px 0 0">You can see this any time: <b>Checkpoint</b> page, and <b>My Marks</b> on your study plan.${r.rank ? ' Your place can move while sir marks the others.' : ''}</p></div>`;
    document.body.appendChild(ov);
    if (!r.absent && (B || r.trophy)) confetti();
    seen(r);
    const close = () => { ov.remove(); setTimeout(next, 250); };
    ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); else if (e.target.closest('[data-go]')) setTimeout(close, 50); });
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape' && ov.isConnected) { document.removeEventListener('keydown', k); close(); } });
  }

  window.EICT_CPRESULT = { check: cp => check(cp || {}) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
