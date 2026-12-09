/* ============================================================
   EICT Virtual Academy — sir's desk.
   Open / start / end the class, who may come in, the seats,
   the chits, attendance, the tutes and the Zoom settings.
   Only sir's account can read or change any of this: the
   Realtime Database rules check the email on every request.
   ============================================================ */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tt; const toast = (t, k) => { const e = $('#toast'); e.textContent = t; e.className = 'toast on ' + (k || ''); clearTimeout(tt); tt = setTimeout(() => (e.className = 'toast ' + (k || '')), 3400); };
const OWNER = 'ushithasamudaya@gmail.com';
const ROOM = (new URLSearchParams(location.search).get('room') || 'main').replace(/[^a-z0-9-]/g, '') || 'main';
const DEFAULT_ZOOM = 'https://cuny.zoom.us/j/8651803410';
const show = id => ['#gate', '#no', '#app', '#boot'].forEach(s => ($(s).hidden = s !== id));
const fmtT = t => t ? new Date(t).toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' }) : '—';
const seatName = sid => { const m = /^r(\d)c(\d)$/.exec(sid || ''); return m ? `R${+m[1] + 1}·S${+m[2] + 1}` : '—'; };

let FB, auth, F, fs, R, db, U;
let SAN = {}, DISC = {}, CHATS = {}, chatOff = null, CHAT_SESS = '';
let STUD = {}, ST = {}, ALLOW = {}, BLOCK = {}, PLAYERS = {}, SEATS = {}, CHITS = {}, LOG = {}, ATT = {};
const ref = p => R.ref(db, `vc/${ROOM}/${p}`);
const TS = () => R.serverTimestamp();

/* The live database never says "no" when it can't be reached — it just waits.
   So every action gets 15 seconds, then a plain answer about what is wrong. */
let CONNECTED = false, DENIED = false;
const NO_DB = 'The live database is not answering. Has the Realtime Database been created (Firebase console → Realtime Database, Singapore)? See the red note at the top.';
const NO_RULES = 'The live database refused. Publish vclass/database.rules.json in Firebase console → Realtime Database → Rules.';
function why(e) { return /permission|denied/i.test((e && (e.code || e.message)) || '') ? NO_RULES : null; }
async function act(btn, fn, ok) {
  if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = 'Please wait…'; }
  let timer;
  try {
    const r = await Promise.race([fn(), new Promise((_, no) => { timer = setTimeout(() => no(Object.assign(new Error(NO_DB), { user: 1 })), 15000); })]);
    if (ok) toast(ok, 'ok'); return r;
  }
  catch (e) { console.error(e); const w = why(e); if (w) { DENIED = true; drawConn(); } toast(w || (e.user ? e.message : 'That did not work: ' + (e.code || e.message)), 'bad'); }
  finally { clearTimeout(timer); if (btn) { btn.disabled = false; btn.textContent = btn.dataset.t; } }
}
const stop = m => { const e = new Error(m); e.user = 1; throw e; };

async function boot() {
  const cfg = window.FIREBASE_CONFIG, G = 'https://www.gstatic.com/firebasejs/11.0.2/firebase-';
  const [A, Au, Fs, Db] = await Promise.all([import(G + 'app.js'), import(G + 'auth.js'), import(G + 'firestore.js'), import(G + 'database.js')]);
  const app = A.initializeApp(cfg);
  FB = Au; auth = Au.getAuth(app); F = Fs; fs = Fs.getFirestore(app); R = Db;
  db = Db.getDatabase(app, cfg.databaseURL || 'https://eict-60955-default-rtdb.asia-southeast1.firebasedatabase.app');
  const emu = window.VC_EMU;
  if (emu) { Au.connectAuthEmulator(auth, emu.auth, { disableWarnings: true }); Db.connectDatabaseEmulator(db, emu.db.host, emu.db.port); if (emu.fs) Fs.connectFirestoreEmulator(fs, emu.fs.host, emu.fs.port); }
  Au.onAuthStateChanged(auth, u => {
    U = u;
    if (!u) return show('#gate');
    if ((u.email || '').toLowerCase() !== OWNER) return show('#no');
    show('#app'); start();
  });
}
$('#gform').onsubmit = async e => { e.preventDefault(); $('#gerr').textContent = ''; try { await FB.signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value); } catch (x) { $('#gerr').textContent = 'Wrong email or password.'; } };
$('#so').onclick = $('#so2').onclick = () => FB.signOut(auth);

/* ---------- tabs ---------- */
$$('[data-tab]').forEach(b => b.onclick = () => {
  $$('[data-tab]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  $$('[data-pane]').forEach(p => (p.hidden = p.dataset.pane !== b.dataset.tab));
  if (b.dataset.tab === 'att') drawAtt();
  if (b.dataset.tab === 'chat') { drawChatAll(); drawDisc(); }
});

let everConnected = false, waited = false;
/* the note under the header: is the live database there, and are its rules published? */
function drawConn() {
  const el = $('#conn'); if (!el) return;
  let msg = '';
  if (DENIED) msg = '<b>Rules not published.</b> Firebase console → Realtime Database → <b>Rules</b> → paste the whole <code>vclass/database.rules.json</code> → Publish. (These are separate from the Firestore rules.)';
  else if (!CONNECTED && waited) msg = everConnected ? '<b>Connection lost.</b> Check your internet — changes will be saved when it comes back.'
    : '<b>Cannot reach the live database.</b> Create it once: Firebase console → <b>Realtime Database</b> → Create database → location <b>Singapore (asia-southeast1)</b> → locked mode → Enable. Then publish the rules. If you created it in another location, its URL must be put in <code>firebase-config.js</code>.';
  el.innerHTML = msg; el.hidden = !msg;
}

let started = false;
async function start() {
  if (started) return; started = true;
  try {
    const s = await F.getDocs(F.collection(fs, 'students'));
    s.forEach(d => { const v = d.data(); STUD[d.id] = { name: v.name || '', code: v.code || '', batch: v.batch || '' }; });
  } catch (e) { toast('Could not load the student list: ' + (e.code || e.message), 'bad'); }
  drawBatches();
  R.onValue(R.ref(db, '.info/connected'), s => { CONNECTED = !!s.val(); if (CONNECTED) everConnected = true; drawConn(); });
  setTimeout(() => { waited = true; drawConn(); }, 8000);
  R.onValue(ref('state'), s => { DENIED = false; const was = ST.session; ST = s.val() || {}; drawState(); drawConn(); if (ST.session !== was) drawChatSess(); }, e => { if (why(e)) { DENIED = true; drawConn(); } });
  R.onValue(ref('allow'), s => { ALLOW = s.val() || {}; drawCount(); drawLive(); });
  R.onValue(ref('block'), s => { BLOCK = s.val() || {}; drawBlocked(); });
  R.onValue(ref('players'), s => { PLAYERS = s.val() || {}; drawLive(); });
  R.onValue(ref('seats'), s => { SEATS = s.val() || {}; drawLive(); });
  R.onValue(ref('chits'), s => { const v = s.val() || {}; newChits(v); CHITS = v; drawChits(); });
  R.onValue(ref('log'), s => { LOG = s.val() || {}; drawSessions(); });
  R.onValue(ref('att'), s => { ATT = s.val() || {}; drawSessions(); });
  watchQA();
  R.onValue(ref('sanctions'), s => { SAN = s.val() || {}; drawLive(); });
  R.onValue(ref('discipline'), s => { DISC = s.val() || {}; drawChatSess(); drawDisc(); });
}

/* =========================================================
   class
   ========================================================= */
function drawBatches() {
  const count = {}; Object.values(STUD).forEach(s => { if (s.batch) count[s.batch] = (count[s.batch] || 0) + 1; });
  const keep = new Set(ST.batches || []);
  $('#cBatches').innerHTML = Object.keys(count).sort().map(b => `<label><input type="checkbox" value="${esc(b)}" ${keep.has(b) ? 'checked' : ''}> ${esc(b)} <small class="muted">(${count[b]})</small></label>`).join('') || '<span class="muted small">No students found.</span>';
  $('#cBatches').onchange = drawCount;
}
function wanted() {
  const bs = new Set($$('#cBatches input:checked').map(i => i.value));
  const extra = new Set($('#cExtra').value.split(/[\s,]+/).map(x => x.trim().toUpperCase()).filter(Boolean));
  const out = {};
  for (const [uid, s] of Object.entries(STUD)) {
    if (BLOCK[uid]) continue;
    if (bs.has(s.batch) || extra.has(String(s.code).toUpperCase())) out[uid] = { n: s.name.slice(0, 60) || 'Student', c: s.code, b: s.batch };
  }
  return { list: out, batches: [...bs], extra: [...extra] };
}
function drawCount() { const w = wanted(); $('#cCount').textContent = `${Object.keys(w.list).length} students will be let in.` + (ST.open ? ` (${Object.keys(ALLOW).length} on the list now)` : ''); }
let formFilled = false;
function drawState() {
  $('#stOpen').textContent = ST.open ? 'open' : 'closed'; $('#stOpen').className = 'pill ' + (ST.open ? '' : 'dim'); $('#stOpen').style.background = ST.open ? '#0f766e' : '';
  $('#stLive').hidden = !ST.live;
  if (!formFilled) {
    formFilled = true;
    $('#cTitle').value = ST.title || ''; $('#cTopic').value = ST.topic || ''; $('#cExtra').value = (ST.extra || []).join(', ');
    const src = ST.boardSrc || 'youtube'; $$('[name="bsrc"]').forEach(r => (r.checked = r.value === src));
    $('#ytLink').value = ST.ytLink || '';
    $('#zUrl').value = ST.zoomUrl || DEFAULT_ZOOM; $('#zEmbed').checked = ST.embed !== false; $('#zServer').value = ST.server || '';
    drawBatches();
  }
  $('#bOpen').textContent = ST.open ? 'Update class list & title' : 'Open classroom';
  $('#bLive').hidden = !!ST.live; $('#bPause').hidden = !ST.live;
  $$('[name="cmode"]').forEach(r => (r.checked = r.value === (ST.mode || 'lecture')));
  $('#aText').placeholder = ST.announce && ST.announce.text ? 'Now showing: ' + ST.announce.text : 'e.g. Open your tute at page 12';
  drawTutes(); drawCount();
}
$('#bOpen').onclick = e => act(e.target, async () => {
  const w = wanted();
  if (!Object.keys(w.list).length) stop('Tick at least one batch (or add student numbers).');
  const up = { title: $('#cTitle').value.trim(), topic: $('#cTopic').value.trim(), batches: w.batches, extra: w.extra, open: true };
  if (!ST.open || !ST.session) { up.session = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Colombo' }).slice(0, 16).replace(/[ :]/g, '-'); up.openedAt = TS(); }
  if (!ST.zoomUrl) up.zoomUrl = DEFAULT_ZOOM;
  await R.set(ref('allow'), w.list);
  await R.update(ref('state'), up);
}, ST.open ? 'Updated.' : 'The classroom is open.');
$('#bLive').onclick = e => act(e.target, async () => {
  if (!ST.open) stop('Open the classroom first.');
  await R.update(ref('state'), { live: true, liveAt: TS() });
}, 'Lecture started — students can join it now.');
$('#bPause').onclick = e => act(e.target, () => R.update(ref('state'), { live: false }), 'Lecture paused.');
$('#bEnd').onclick = e => act(e.target, async () => {
  if (!confirm('End the class? Everyone is sent out of the room.')) return;
  const up = { 'state/open': false, 'state/live': false, 'state/attendCheck': null, players: null, seats: null, fx: null, asks: null };
  /* lent pens go back to their owners */
  const it = (await R.get(ref('items'))).val() || {};
  for (const id in it) if (it[id].h !== it[id].o) up['items/' + id + '/h'] = it[id].o;
  await R.update(ref(''), up);
}, 'Class ended. Attendance is saved.');
document.addEventListener('change', e => { if (e.target.name === 'cmode') act(null, () => R.update(ref('state'), { mode: e.target.value }), e.target.value === 'lab' ? 'Computer lab — students can open their PCs now.' : 'Back to the lecture room.'); });
$('#aSend').onclick = e => act(e.target, async () => { const t = $('#aText').value.trim(); if (!t) stop('Write the announcement first.'); await R.update(ref('state'), { announce: { text: t, at: TS() } }); $('#aText').value = ''; }, 'Sent to the class.');
$('#aClear').onclick = e => act(e.target, () => R.update(ref('state'), { announce: null }), 'Cleared.');
$('#bCheck').onclick = e => act(e.target, async () => { if (!ST.open) stop('Open the classroom first.'); await R.update(ref('state'), { attendCheck: { id: 'c' + Date.now(), at: TS() } }); }, 'Everyone has been asked.');
function drawBlocked() {
  const l = Object.entries(BLOCK);
  $('#blocked').innerHTML = l.length ? l.map(([uid, b]) => `<div class="row-end" style="margin:4px 0"><span>${esc((STUD[uid] || {}).name || b.n || uid)} <small class="muted">${esc((STUD[uid] || {}).code || '')}</small></span><button class="btn sm" data-unblock="${esc(uid)}">Let back in</button></div>`).join('') : 'Nobody.';
}

/* =========================================================
   students & seats
   ========================================================= */
const who = uid => (U && uid === U.uid ? { name: 'You (Sir)', code: '', batch: '' } : null) || STUD[uid] || ALLOW[uid] && { name: ALLOW[uid].n, code: ALLOW[uid].c, batch: ALLOW[uid].b } || { name: '?', code: '' };
function drawLive() {
  const ps = Object.entries(PLAYERS);
  $('#nIn').textContent = ps.length; $('#nSeat').textContent = ps.filter(([, p]) => p.seat).length;
  $('#nHand').textContent = ps.filter(([, p]) => p.hand).length; $('#nPhone').textContent = ps.filter(([, p]) => p.dev === 'm').length;
  const bySeat = {}; for (const [sid, s] of Object.entries(SEATS)) if (PLAYERS[s.u] && PLAYERS[s.u].seat === sid) bySeat[sid] = s.u;
  let h = '<div class="board">SMARTBOARD</div>';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const sid = `r${r}c${c}`, u = bySeat[sid];
    h += `<button class="s${u ? ' full' : ''}" ${u ? `data-free="${sid}"` : ''} title="${u ? 'Free this seat' : 'Empty'}"><span class="mono">${seatName(sid)}</span>${u ? `<b>${esc(who(u).name.split(' ')[0])}</b>${PLAYERS[u].hand ? '<span class="hand-on">Hand up</span>' : ''}` : '<span class="muted">—</span>'}</button>`;
  }
  $('#seatmap').innerHTML = h;
  $('#liveRows').innerHTML = ps.sort((a, b) => String(a[1].seat || 'z').localeCompare(String(b[1].seat || 'z'))).map(([uid, p]) => {
    const w = who(uid);
    return `<tr><td><b>${esc(w.name)}</b><br><small class="muted">${esc(w.code)} · shows as "${esc(p.n)}"</small>${p.hand ? '<br><span class="hand-on">Hand up</span>' : ''}</td><td>${seatName(p.seat)}</td><td>${{ m: 'Phone', t: 'Tablet', d: 'Computer' }[p.dev] || '—'}</td>
      <td><div class="btns" style="margin:0">${p.hand ? `<button class="btn sm" data-lower="${esc(uid)}">Lower hand</button>` : ''}${U && uid === U.uid ? '' : `<button class="btn sm" data-warn="${esc(uid)}">Warn</button><button class="btn sm" data-mute="${esc(uid)}">${(SAN[uid] || {}).mute > Date.now() ? 'Unmute chat' : 'Mute chat 10 min'}</button>${p.seat ? `<button class="btn sm" data-back="${esc(uid)}">Move to back</button>` : ''}<button class="btn sm danger" data-kick="${esc(uid)}">Remove</button>`}</div></td></tr>`;
  }).join('') || '<tr><td colspan="4" class="muted">Nobody in the room yet.</td></tr>';
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-free]');
  if (f) { const sid = f.dataset.free, u = SEATS[sid] && SEATS[sid].u; act(null, () => R.update(ref(''), { ['seats/' + sid]: null, ...(u && PLAYERS[u] ? { ['players/' + u + '/seat']: null, ['players/' + u + '/a']: 'idle' } : {}) }), 'Seat freed.'); }
  const k = e.target.closest('[data-kick]');
  if (k) {
    const uid = k.dataset.kick, w = who(uid);
    if (!confirm(`Remove ${w.name} from this class? They cannot come back in until you let them.`)) return;
    const p = PLAYERS[uid] || {};
    act(null, async () => { await R.update(ref(''), { ['allow/' + uid]: null, ['players/' + uid]: null, ...(p.seat ? { ['seats/' + p.seat]: null } : {}), ['block/' + uid]: { n: w.name || '', at: TS() } }); await logDisc(uid, 'Removed from the class'); }, 'Removed.');
  }
  const wn = e.target.closest('[data-warn]');
  if (wn) { const uid = wn.dataset.warn, w = who(uid); const t = prompt(`Warning for ${w.name} — they see this on their screen:`, 'Please follow the class rules and focus on the lesson.'); if (t === null) return;
    act(wn, async () => { await R.update(ref('sanctions/' + uid), { warn: { t: t.trim().slice(0, 200) || 'Please follow the class rules.', at: TS() } }); await logDisc(uid, 'Warning', t.trim()); }, 'Warning sent.'); }
  const mu = e.target.closest('[data-mute]');
  if (mu) { const uid = mu.dataset.mute, on = !((SAN[uid] || {}).mute > Date.now());
    act(mu, async () => { await R.update(ref('sanctions/' + uid), { mute: on ? Date.now() + 10 * 60000 : 0 }); await logDisc(uid, on ? 'Chat muted for 10 minutes' : 'Chat unmuted'); }, on ? 'Muted for 10 minutes.' : 'Unmuted.'); }
  const bk = e.target.closest('[data-back]');
  if (bk) { const uid = bk.dataset.back, p = PLAYERS[uid] || {};
    const back = [4, 3, 2].flatMap(r => [0, 5, 1, 4, 2, 3].map(c => `r${r}c${c}`)).find(sid => !(SEATS[sid] && PLAYERS[SEATS[sid].u] && PLAYERS[SEATS[sid].u].seat === sid));
    if (!back) return toast('No free chair at the back.');
    const m = /^r(\d)c(\d)$/.exec(back), X = [-4.65, -3.55, -0.55, 0.55, 3.55, 4.65][+m[2]], Z = [-4.3, -2.7, -1.1, 0.5, 2.1][+m[1]] + 0.56;
    act(bk, async () => { await R.update(ref(''), { ...(p.seat ? { ['seats/' + p.seat]: null } : {}), ['seats/' + back]: { u: uid, at: TS() }, ['players/' + uid + '/seat']: back, ['players/' + uid + '/x']: X, ['players/' + uid + '/z']: Z, ['players/' + uid + '/a']: 'sit' });
      await logDisc(uid, 'Moved to the back', seatName(back)); }, 'Moved to ' + seatName(back) + '.'); }
  const l = e.target.closest('[data-lower]'); if (l) act(null, () => R.update(ref('players/' + l.dataset.lower), { hand: false }));
  const ub = e.target.closest('[data-unblock]'); if (ub) act(null, () => R.remove(ref('block/' + ub.dataset.unblock)), 'They can come in after you press "Update class list".');
});

/* =========================================================
   chits
   ========================================================= */
let CF = 'open', seenChits = null;
const flat = v => { const o = []; for (const uid in v) for (const id in v[uid]) o.push({ uid, id, ...v[uid][id] }); return o.sort((a, b) => (b.at || 0) - (a.at || 0)); };
function newChits(v) {
  const ids = new Set(flat(v).map(c => c.uid + '/' + c.id));
  if (seenChits) { const fresh = [...ids].filter(i => !seenChits.has(i)); if (fresh.length) alertNew(fresh.length, flat(v).find(c => fresh.includes(c.uid + '/' + c.id))); }
  seenChits = ids;
}
function alertNew(n, c) {
  toast(`New chit from ${who(c.uid).name}`, 'ok');
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.5); o.start(); o.stop(a.currentTime + 0.5); } catch (e) {}
  try { if (Notification.permission === 'granted' && document.hidden) new Notification('New chit', { body: `${who(c.uid).name}: ${String(c.q).slice(0, 100)}` }); } catch (e) {}
}
$('#notifyBtn').onclick = async () => { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Alerts on.' : 'Alerts are blocked in this browser.'); } catch (e) { toast('This browser has no alerts.'); } };
$$('[data-cf]').forEach(b => b.onclick = () => { CF = b.dataset.cf; $$('[data-cf]').forEach(x => x.setAttribute('aria-selected', String(x === b))); drawChits(); });
const OPENED = new Set();
function openChit(k) { OPENED.add(k); R.update(ref('chits/' + k), { seen: true, sAt: TS() }).catch(e => toast('Could not open: ' + (e.code || e.message), 'bad')); }
document.addEventListener('keydown', e => { const o = e.target.closest && e.target.closest('[data-open]'); if (o && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openChit(o.dataset.open); } });
function drawChits() {
  const all = flat(CHITS), open = all.filter(c => !c.done);
  $('#chitBadge').hidden = !open.length; $('#chitBadge').textContent = open.length;
  document.title = (open.length ? `(${open.length}) ` : '') + 'Virtual Class Desk';
  const l = CF === 'open' ? open : CF === 'done' ? all.filter(c => c.done) : all;
  $('#inbox').innerHTML = l.length ? l.map(c => {
    const w = who(c.uid), key = esc(c.uid) + '/' + esc(c.id);
    if (!c.seen && !c.done) return `<div class="chit sealed" data-open="${key}" role="button" tabindex="0" aria-label="Open the chit from ${esc(w.name)}">
      <div class="env"><span class="seal">EICT</span></div><div><b>${esc(w.name)}</b> <span class="muted">${esc(w.code)} · ${seatName(c.seat)} · ${fmtT(c.at)}</span><br><span class="small muted">A sealed chit — tap to open</span></div></div>`;
    return `<div class="chit${c.rej ? ' rejected' : c.done ? ' answered' : ' new'}${OPENED.has(c.uid + '/' + c.id) ? ' unfold' : ''}"><div class="who"><span><b>${esc(w.name)}</b> ${esc(w.code)} · ${seatName(c.seat)}</span><span>${fmtT(c.at)}</span></div>
      ${c.rej ? `<p class="small" style="color:#ff8a98;margin:0">Set aside${c.rr ? ': ' + esc(c.rr) : ''}</p>` : ''}
      <p class="q">${esc(c.q)}</p>
      ${c.reply ? `<p class="a"><b>Your reply:</b> ${esc(c.reply)}</p>` : ''}
      <textarea data-reply-box="${esc(c.uid)}/${esc(c.id)}" maxlength="1000" placeholder="Reply — only ${esc(w.name.split(' ')[0] || 'they')} will see it">${c.reply ? esc(c.reply) : ''}</textarea>
      <div class="btns" style="margin:0"><button class="btn sm primary" data-reply="${esc(c.uid)}/${esc(c.id)}">${c.reply ? 'Update reply' : 'Send reply'}</button>${c.done ? '' : `<button class="btn sm" data-done="${esc(c.uid)}/${esc(c.id)}">Mark answered (in class)</button><button class="btn sm danger" data-rej="${esc(c.uid)}/${esc(c.id)}">Decline</button>`}</div></div>`;
  }).join('') : '<p class="muted">Nothing here.</p>';
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-reply]');
  if (r) { const k = r.dataset.reply, t = $(`[data-reply-box="${CSS.escape(k)}"]`).value.trim(); if (!t) return toast('Write the reply first.'); act(r, () => R.update(ref('chits/' + k), { reply: t, rAt: TS(), done: true }), 'Reply sent.'); }
  const d = e.target.closest('[data-done]'); if (d) act(d, () => R.update(ref('chits/' + d.dataset.done), { done: true }));
  const o = e.target.closest('[data-open]'); if (o) openChit(o.dataset.open);
  const x = e.target.closest('[data-rej]');
  if (x) { const why = prompt('Decline this chit? The student sees it was set aside. Reason (optional):', 'Not about the lesson'); if (why === null) return;
    act(x, () => R.update(ref('chits/' + x.dataset.rej), { rej: true, rr: why.trim().slice(0, 200), done: true, sAt: TS() }), 'Declined.'); }
});

/* =========================================================
   chat & discipline
   ========================================================= */
async function logDisc(uid, what, note) {
  const w = who(uid);
  await R.push(ref('discipline/' + (ST.session || 'none')), { u: uid, n: w.name || '', c: w.code || '', what, note: (note || '').slice(0, 200), at: TS() });
}
function drawChatSess() {
  const keys = new Set([...Object.keys(DISC), ...(ST.session ? [ST.session] : [])]);
  const cur = $('#chatSess').value || ST.session || [...keys].sort().pop() || '';
  $('#chatSess').innerHTML = [...keys].sort().reverse().map(x => `<option value="${esc(x)}">${esc(x.replace(/^(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d)$/, '$1 $2:$3'))}${x === ST.session ? ' (now)' : ''}</option>`).join('') || '<option value="">No classes yet</option>';
  if (keys.has(cur)) $('#chatSess').value = cur;
  watchChat($('#chatSess').value);
}
$('#chatSess').onchange = () => { watchChat($('#chatSess').value); drawDisc(); };
function watchChat(sess) {
  if (sess === CHAT_SESS) return; CHAT_SESS = sess;
  if (chatOff) chatOff(); CHATS = {};
  if (!sess) { drawChatAll(); return; }
  chatOff = R.onValue(ref('chat/' + sess), s => { const before = Object.keys(CHATS).length; CHATS = s.val() || {}; drawChatAll(Object.keys(CHATS).length > before); });
}
let chatSeenDesk = 0;
function drawChatAll(grew) {
  const l = Object.entries(CHATS).sort((a, b) => (a[1].at || 0) - (b[1].at || 0));
  $('#chatCount').textContent = l.length ? l.length + ' messages' : '';
  $('#chatAll').innerHTML = l.map(([id, m]) => { const w = m.sir ? { name: 'Sir', code: '' } : who(m.u);
    return `<div class="dmsg${m.sir ? ' sir' : ''}"><b>${esc(w.name)} <small>${esc(w.code)}${m.n && !m.sir && m.n !== w.name ? ' · as "' + esc(m.n) + '"' : ''}</small></b>
      <div class="acts"><small>${fmtT(m.at)}</small>${m.sir ? '' : `<button data-cmute="${esc(m.u)}" title="Mute this student's chat for 10 minutes">Mute</button>`}<button data-cdel="${esc(id)}" title="Delete this message">✕</button></div><span>${esc(m.t)}</span></div>`; }).join('') || '<p class="muted small">No messages in this class.</p>';
  const box = $('#chatAll'); box.scrollTop = box.scrollHeight;
  const onTab = !$('[data-pane="chat"]').hidden, newest = Math.max(0, ...l.map(([, m]) => m.at || 0));
  if (onTab) chatSeenDesk = newest;
  const unread = l.filter(([, m]) => (m.at || 0) > chatSeenDesk && !m.sir).length;
  $('#chatBadge').hidden = !unread; $('#chatBadge').textContent = unread > 9 ? '9+' : unread;
}
function drawDisc() {
  const l = Object.values(DISC[$('#chatSess').value] || {}).sort((a, b) => (b.at || 0) - (a.at || 0));
  $('#discList').innerHTML = l.length ? l.map(d => `<div class="disc"><b>${esc(d.n || '?')}</b> <span class="muted">${esc(d.c || '')} · ${fmtT(d.at)}</span><br>${esc(d.what)}${d.note ? ' — <i>' + esc(d.note) + '</i>' : ''}</div>`).join('') : '<p class="muted">Nothing recorded.</p>';
}
document.addEventListener('click', e => {
  const d = e.target.closest('[data-cdel]'); if (d && confirm('Delete this message for everyone?')) act(null, () => R.remove(ref(`chat/${CHAT_SESS}/${d.dataset.cdel}`)), 'Deleted.');
  const m = e.target.closest('[data-cmute]');
  if (m) { const uid = m.dataset.cmute; act(null, async () => { await R.update(ref('sanctions/' + uid), { mute: Date.now() + 10 * 60000 }); await logDisc(uid, 'Chat muted for 10 minutes', 'from the chat'); }, 'Muted for 10 minutes.'); }
});
$('#sirSend').onclick = e => act(e.target, async () => { const t = $('#sirSay').value.trim(); if (!t) stop('Write the message first.'); if (!ST.session) stop('Open the classroom first.');
  await R.push(ref('chat/' + ST.session), { u: U.uid, n: 'Sir', sir: true, t: t.slice(0, 300), at: TS() }); $('#sirSay').value = ''; });
$('#sirSay').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#sirSend').click(); } });

/* =========================================================
   attendance
   ========================================================= */
function drawSessions() {
  const s = [...new Set([...Object.keys(LOG), ...Object.keys(ATT)])].sort().reverse();
  const cur = $('#attSess').value;
  $('#attSess').innerHTML = s.map(x => `<option value="${esc(x)}">${esc(x.replace(/^(\d{4}-\d\d-\d\d)-(\d\d)-(\d\d)$/, '$1 $2:$3'))}${x === ST.session ? ' (now)' : ''}</option>`).join('') || '<option value="">No classes yet</option>';
  if (cur && s.includes(cur)) $('#attSess').value = cur;
  if (!$('[data-pane="att"]').hidden) drawAtt();
}
$('#attSess').onchange = drawAtt;
function attRows() {
  const sess = $('#attSess').value, lg = LOG[sess] || {}, at = ATT[sess] || {}, now = Date.now();
  return [...new Set([...Object.keys(lg), ...Object.keys(at)])].map(uid => {
    const ivs = Object.values(lg[uid] || {});
    const first = Math.min(...ivs.map(i => i.in || Infinity)), last = Math.max(...ivs.map(i => i.out || (ST.session === sess && PLAYERS[uid] ? now : i.in || 0)));
    const mins = Math.round(ivs.reduce((t, i) => t + Math.max(0, (i.out || (ST.session === sess && PLAYERS[uid] ? now : i.in)) - i.in), 0) / 60000);
    const w = who(uid);
    return { uid, code: w.code, name: w.name, batch: w.batch || '', first: isFinite(first) ? first : 0, last: last > 0 ? last : 0, mins, here: Object.keys(at[uid] || {}).length };
  }).sort((a, b) => String(a.code).localeCompare(String(b.code)));
}
function drawAtt() {
  const rows = attRows();
  $('#attRows').innerHTML = rows.map(r => `<tr><td class="mono">${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.batch)}</td><td>${fmtT(r.first)}</td><td>${fmtT(r.last)}</td><td>${r.mins}</td><td>${r.here ? '<span class="ok">✓ ' + r.here + '</span>' : '<span class="muted">—</span>'}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No one yet.</td></tr>';
}
$('#attCsv').onclick = () => {
  const rows = attRows(), q = v => `"${String(v).replace(/"/g, '""')}"`;
  const csv = ['Student number,Name,Batch,First in,Last out,Minutes,I\'m here taps', ...rows.map(r => [r.code, r.name, r.batch, fmtT(r.first), fmtT(r.last), r.mins, r.here].map(q).join(','))].join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = `EICT attendance ${$('#attSess').value || 'class'}.csv`; a.click();
};

/* =========================================================
   lesson materials
   ========================================================= */
function drawTutes() {
  const l = Object.entries(ST.tutes || {}).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  $('#tuteRows').innerHTML = l.length ? l.map(([id, t]) => `<div class="tute-row"><img src="${esc(t.cover || 'assets/logic-gate-cover.png')}" alt=""><div><b>${esc(t.title)}</b><br><small class="muted">${t.file ? 'In your Drive' : t.url ? 'Web address' : 'Cover only'}${ST.deskTute === id ? ' · <span class="ok">On the desk</span>' : ''}</small></div>
    ${ST.deskTute === id ? '' : `<button class="btn sm" data-desk="${esc(id)}">Put on desk</button>`}<button class="btn sm danger" data-rmtute="${esc(id)}">Remove</button></div>`).join('')
    : '<p class="small muted">None yet. Until you add one, students see the Logic Gates cover with "PDF not online yet".</p>';
}
const b64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
$('#tAdd').onclick = e => act(e.target, async () => {
  const title = $('#tTitle').value.trim(), f = $('#tFile').files[0], url = $('#tUrl').value.trim(), cover = $('#tCover').value.trim() || 'assets/logic-gate-cover.png';
  if (!title) stop('Give the tute a title.');
  if (!f && !url) stop('Choose a PDF file, or paste a PDF address.');
  const t = { title, cover, order: Object.keys(ST.tutes || {}).length + 1 };
  if (f) {
    if (!ST.server) stop('Set the class server URL in the Zoom tab first — tutes are kept in your Drive through it.');
    if (f.size > 40 * 1048576) stop('That PDF is over 40 MB. Compress it first.');
    $('#tMsg').textContent = 'Uploading to your Drive…';
    const r = await (await fetch(ST.server, { method: 'POST', body: JSON.stringify({ action: 'upload', token: await U.getIdToken(), name: title, data: await b64(f) }) })).json();
    if (!r.ok) stop('The class server said: ' + r.error);
    t.file = r.id;
  } else t.url = url;
  const id = R.push(ref('state/tutes')).key;
  await R.update(ref('state'), { ['tutes/' + id]: t, ...(ST.deskTute ? {} : { deskTute: id }) });
  $('#tTitle').value = $('#tUrl').value = ''; $('#tFile').value = ''; $('#tMsg').textContent = '';
}, 'Tute added — students can open it now.');
document.addEventListener('click', e => {
  const d = e.target.closest('[data-desk]'); if (d) act(d, () => R.update(ref('state'), { deskTute: d.dataset.desk }), 'Now on every desk.');
  const r = e.target.closest('[data-rmtute]'); if (r && confirm('Remove this tute from the class? (The file stays in your Drive.)')) act(r, () => R.update(ref('state'), { ['tutes/' + r.dataset.rmtute]: null, ...(ST.deskTute === r.dataset.rmtute ? { deskTute: null } : {}) }), 'Removed.');
});

/* =========================================================
   zoom
   ========================================================= */
$('#zSave').onclick = e => act(e.target, async () => {
  const url = $('#zUrl').value.trim(), server = $('#zServer').value.trim();
  if (url && !/^https:\/\/([a-z0-9-]+\.)*zoom\.us\//i.test(url)) stop('That does not look like a Zoom link.');
  if (server && !/^https:\/\/script\.google(usercontent)?\.com\//.test(server)) stop('The class server URL should start with https://script.google.com/');
  await R.update(ref('state'), { zoomUrl: url || null, server: server || null, embed: $('#zEmbed').checked });
  await R.update(R.ref(db, 'qa/main/cfg'), { server: server || null });       /* the Q&A Hall reaches the same server */
}, 'Saved.');
/* the Q&A Hall */
let QACFG = {};
const QA_HOW = { gemini: 'Free. Turn it on once: <b>Firebase console → your project → AI Logic → Get started → Gemini Developer API</b> (no card needed). On the free plan Google may use the questions to improve its AI; only the question goes, never a name.',
  server: 'Needs <b>ANTHROPIC_API_KEY</b> in the class server\'s Script properties and the server URL saved above. Questions are also saved in the Google Sheet "EICT Q&amp;A log".' };
function qaHow() { $('#qaHow').innerHTML = QA_HOW[$('#qaEngine').value] || ''; }
function watchQA() {
  R.onValue(R.ref(db, 'qa/main/cfg'), s => { QACFG = s.val() || {}; $('#qaOpen').checked = QACFG.open !== false;
    if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#qaLimit,#qaModel,#qaEngine,#qaAppCheck,#qaAcType,#qaFree,#qaPrice')) return;
    $('#qaCredits').checked = !!QACFG.credits; $('#qaFree').value = QACFG.free == null ? 3 : QACFG.free; $('#qaPrice').value = QACFG.price || ''; drawCredits();
    $('#qaEngine').value = QACFG.engine === 'server' ? 'server' : 'gemini'; $('#qaLimit').value = QACFG.limit || 20; $('#qaModel').value = QACFG.model || ''; $('#qaAppCheck').value = QACFG.appcheck || ''; $('#qaAcType').value = QACFG.appcheckType === 'v3' ? 'v3' : 'enterprise'; qaHow(); }, () => {});
  R.onValue(R.ref(db, 'qa/main/paid'), s => { QAPAID = s.val() || {}; drawCredits(); }, () => {});
  R.onValue(R.ref(db, 'qa/main/used'), s => { QAUSED = s.val() || {}; drawCredits(); }, () => {});
  R.onValue(R.query(R.ref(db, 'qa/main/log'), R.limitToLast(30)), s => { const L = []; s.forEach(c => { L.unshift(c.val()); });
    $('#qaLog').innerHTML = L.length ? L.map(x => `<div style="padding:4px 0;border-top:1px solid var(--wire)"><b>${esc(x.n)}</b>: ${esc(x.q)}${x.t ? ` <span class="muted">→ ${esc(x.t)}</span>` : ''} <span class="muted">· ${new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></div>`).join('') : '<p class="muted">No questions yet.</p>'; }, () => {});
}
$('#qaEngine').onchange = qaHow;
/* question credits: sir adds them when a student pays */
let QAPAID = {}, QAUSED = {};
function drawCredits() {
  const box = $('#qaCredList'); if (!box) return;
  const free = QACFG.free == null ? 3 : +QACFG.free || 0, q = ($('#qaCredQ').value || '').trim().toLowerCase();
  const ids = Object.keys(STUD).filter(u => STUD[u].code && (q ? (STUD[u].name + ' ' + STUD[u].code).toLowerCase().includes(q) : (QAPAID[u] || QAUSED[u])));
  ids.sort((a, b) => STUD[a].name.localeCompare(STUD[b].name));
  box.innerHTML = ids.slice(0, 40).map(u => { const p = +QAPAID[u] || 0, used = +QAUSED[u] || 0, left = Math.max(0, free + p - used);
    return `<div class="qa-crow" data-u="${u}" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--wire)">
      <b style="flex:1;min-width:150px">${esc(STUD[u].name)} <span class="muted">${esc(STUD[u].code)}</span></b>
      <span>used ${used} · <b>${left} left</b> <span class="muted">(${free} free + ${p} paid)</span></span>
      <button class="btn sm ghost" data-add="5">+5</button><button class="btn sm ghost" data-add="10">+10</button><button class="btn sm ghost" data-add="?">+ …</button></div>`; }).join('')
    || `<p class="muted">${q ? 'No student found.' : 'Type a name to add credits. Students with credits are listed here.'}</p>`;
}
$('#qaCredQ').oninput = drawCredits;
$('#qaCredList').onclick = e => { const b = e.target.closest('[data-add]'); if (!b) return; const u = b.closest('[data-u]').dataset.u;
  let n = b.dataset.add === '?' ? +prompt('How many credits to add for ' + STUD[u].name + '? (a minus number takes them away)', '5') : +b.dataset.add;
  if (!n || !isFinite(n)) return;
  act(b, () => R.runTransaction(R.ref(db, 'qa/main/paid/' + u), v => Math.max(0, (+v || 0) + Math.round(n))), (n > 0 ? '+' + Math.round(n) : Math.round(n)) + ' credits for ' + STUD[u].name); };
$('#qaCredSave').onclick = e => act(e.target, () => R.update(R.ref(db, 'qa/main/cfg'), { credits: $('#qaCredits').checked,
  free: Math.max(0, Math.min(100, Math.round(+$('#qaFree').value || 0))), price: $('#qaPrice').value.trim() || null }), 'Credit settings saved.');
$('#qaSave').onclick = e => act(e.target, () => R.update(R.ref(db, 'qa/main/cfg'), { engine: $('#qaEngine').value, limit: Math.max(1, Math.min(200, Math.round(+$('#qaLimit').value || 20))),
  model: $('#qaModel').value.trim() || null, appcheck: $('#qaAppCheck').value.trim() || null, appcheckType: $('#qaAcType').value, server: QACFG.server || ST.server || null }), 'Q&A settings saved.');
$('#qaOpen').onchange = e => act(null, () => R.update(R.ref(db, 'qa/main/cfg'), { open: e.target.checked, server: QACFG.server || ST.server || null }), e.target.checked ? 'The Q&A Hall is open.' : 'The Q&A Hall is closed.');
$('#qaTest').onclick = e => act(e.target, async () => {
  $('#qaMsg').textContent = 'Asking… (this can take up to a minute)';
  const eng = $('#qaEngine').value;
  const r = eng === 'server' ? await post('qa', { question: $('#qaTestQ').value, lang: 'en' })
    : await (await import('./sirai.js')).askGemini({ question: $('#qaTestQ').value, lang: 'en', model: $('#qaModel').value.trim(), appCheck: $('#qaAppCheck').value.trim(), appCheckType: $('#qaAcType').value });
  const SAY = { notset: 'No ANTHROPIC_API_KEY on the class server yet.', setup: 'Gemini is not switched on yet: Firebase console → AI Logic → Get started → Gemini Developer API.',
    busy: "Google's free Gemini is busy right now (or today's free limit is used up). Everything is set up — try again in a few minutes.",
    model: 'None of the Gemini models answered. Type the model Google suggests (see the brackets) in "Gemini model", Save, reload and test.',
    appcheck: 'Firebase wants App Check: paste the Fraud Defense site key (see "Where to find the site key"), Save, then reload this page and test again.',
    appcheck2: 'App Check did not accept this page: check the site key is the one registered in Firebase → App Check → eict-site, its domains include this site, and "Kind of key" matches. Then reload and test.', net: "Could not load Google's AI module. Check the internet and reload this page.",
    refusal: 'Gemini would not answer that question. Try an ICT question.', long: 'The answer came back cut short. Try again.', server: 'No class server URL saved yet.', ai: 'Gemini gave an error.' };
  if (!r.ok) { $('#qaMsg').innerHTML = `<span class="bad">✗ ${esc(SAY[r.error] || r.error)}${r.detail ? ' <span class="muted">(' + esc(String(r.detail).slice(0, 200)) + ')</span>' : ''}</span>`; return; }
  const a = r.answer || {};
  $('#qaMsg').innerHTML = `<span class="ok">✓ ${esc(a.title || '')}</span>${r.model ? ` <span class="muted">(${esc(r.model)})</span>` : ''} — ${(a.steps || []).length} steps on the board, then a funny example: <i>${esc((a.funny || {}).say || '')}</i>`;
}, 'The AI sir answered.');
/* a YouTube link → the video id (or a channel's "whatever is live now") */
function parseYT(t) {
  t = String(t || '').trim(); let m;
  if ((m = /(?:youtu\.be\/|[?&]v=|\/live\/|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/.exec(t))) return { v: m[1] };
  if ((m = /(UC[A-Za-z0-9_-]{22})/.exec(t))) return { ch: m[1] };
  if (/^[A-Za-z0-9_-]{11}$/.test(t)) return { v: t };
  return null;
}
$('#bSrcSave').onclick = e => act(e.target, async () => {
  const src = ($$('[name="bsrc"]').find(r => r.checked) || {}).value || 'youtube';
  const link = $('#ytLink').value.trim(), yt = link ? parseYT(link) : null;
  if (src === 'youtube' && !yt) stop('Paste the YouTube live link (youtube.com/live/…, youtu.be/… or a watch link).');
  await R.update(ref('state'), { boardSrc: src, ytLink: link || null, yt: yt || null });
  $('#bSrcMsg').innerHTML = src === 'youtube' ? `<span class="ok">✓ Board shows YouTube ${yt.v ? 'video ' + esc(yt.v) : 'channel live'}</span>` : '<span class="ok">✓ Board shows Zoom</span>';
}, 'Board saved.');
async function post(action, extra) {
  if (!ST.server) stop('Save the class server URL first.');
  const r = await fetch(ST.server, { method: 'POST', body: JSON.stringify({ action, token: await U.getIdToken(), room: ROOM, ...(extra || {}) }) });
  return r.json();
}
$('#zTest').onclick = e => act(e.target, async () => {
  const s = await post('status'); if (!s.ok) stop('The server answered: ' + s.error);
  $('#zMsg').innerHTML = `<span class="${s.sdk ? 'ok' : 'bad'}">${s.sdk ? '✓' : '✗'} Zoom SDK keys</span> · <span class="${s.meeting ? 'ok' : 'bad'}">${s.meeting ? '✓ Meeting ' + esc(s.meeting) : '✗ No meeting number'}</span> · <span class="${s.hasPasscode ? 'ok' : 'muted'}">${s.hasPasscode ? '✓ passcode' : 'no passcode'}</span>${s.oauth ? ` · <span class="${s.obf ? 'ok' : 'bad'}">${s.obf ? '✓ Zoom connected' : '✗ Zoom not connected yet'}</span>` : ''}`;
  $('#zObf').hidden = !s.oauth;
}, 'The class server is working.');
$('#zMeet').onclick = e => act(e.target, async () => {
  const r = await post('meeting', { number: $('#zNum').value, passcode: $('#zPass').value });
  if (!r.ok) stop(r.error === 'number' ? 'A Zoom meeting number has 9 to 12 digits.' : 'The server answered: ' + r.error);
  $('#zPass').value = ''; $('#zMsg2').textContent = 'Saved on the server.';
}, 'Meeting saved on the server.');
$('#zConnect').onclick = e => act(e.target, async () => { const r = await post('zoomconnect'); if (!r.ok) stop(r.error); window.open(r.url, '_blank', 'noopener'); });

boot().catch(e => { $('#boot').innerHTML = '<p class="err">Cannot reach the class database: ' + esc(e.message) + '</p>'; });
