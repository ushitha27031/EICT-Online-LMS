/* ============================================================
   EICT Virtual Academy — the Q&A Hall screen.
   Students sit in the half-circle and line up to ask: the first
   to raise a hand asks first (first come, first served). The
   question goes to the class server, which asks Claude to answer
   as sir would at the board; then every student sees sir write
   and draw it, and hears it in the voice THEY picked.
   Realtime Database, under qa/main:
     cfg      { server, open }           set by sir
     players  { uid: { n, lk, av, seat, asking, t } }
     seats    { seatId: { u, at } }
     queue    { uid: { n, q, lang, at } }   hands up, in order
     turn     { u, n, q, lang, at, phase }  whose question is on now
     stage    { u, n, q, lang, a, at }      the answer everyone watches
   ============================================================ */
import { createQAHall, SEAT_ORDER } from './qahall.js';
import { askSir, shortWhy } from './sirai.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k, d) { try { const v = localStorage.getItem('vc.qa.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('vc.qa.' + k, JSON.stringify(v)); } catch (e) {} } };
const STALE = 240000;                                           /* a turn nobody finishes is free again after 4 minutes */
const ERR = {
  notset: "Sir's AI isn't switched on yet. (Sir: add the Claude API key on the class server.)", off: 'Sir has switched the AI answers off for now.',
  rules: "The Q&A Hall needs sir to update the database rules. (Sir: publish the new Realtime Database rules.)",
  appcheck: "Sir's AI needs one more lock set up. (Sir: desk → Zoom → Q&A Hall → App Check site key.)",
  appcheck2: "Firebase did not accept this browser yet. Reload the page and ask again. (Sir: check the App Check set-up.)",
  model: "Sir's AI model is not available right now. (Sir: desk → Zoom → Q&A Hall → Gemini model.)",
  setup: "Sir's AI isn't switched on yet. (Sir: Firebase console → AI Logic → Get started → Gemini Developer API.)",
  limit: "You've asked your questions for today. Come back tomorrow!", student: 'Only EICT students can ask sir here.', busy: 'Sir is busy right now — try again in a minute.',
  refusal: "Sir can't answer that one. Try an ICT question!", long: 'That answer got too long — try a shorter question.', ai: 'Something went wrong. Try asking again.',
  empty: 'Type a question first.', signin: 'Please sign in again.', server: "Sir's class server isn't set up yet.", net: 'Could not reach sir. Check your internet.',
};
let Q = null;

export async function openQA(ctx) {
  if (Q) return Q.api;
  const { net, user } = ctx, uid = user.uid, R = net.R, DB = net.db;
  const ref = p => R.ref(DB, 'qa/main/' + p);
  const el = document.createElement('section'); el.id = 'qa'; el.className = 'qa campus';
  el.innerHTML = `<div class="c-stage qa-stage"></div>
    <header class="c-top"><button class="btn sm ghost qa-back" type="button">←<span class="lbl"> Campus</span></button><b class="c-room"><span>🎤</span> Q&amp;A Hall</b>
      <span class="c-tr"><button class="btn sm qa-view" type="button">📋<span class="lbl"> Board</span></button><button class="btn sm qa-vset" type="button" aria-haspopup="dialog">🔊<span class="lbl"> Voice</span></button></span></header>
    <div class="qa-cap" aria-live="polite" hidden></div>
    <div class="qa-dock">
      <div class="qa-line"><span class="qa-now">Loading…</span><button class="qa-qbtn" type="button" aria-expanded="false">Queue <b>0</b></button></div>
      <ol class="qa-queue" hidden></ol>
      <form class="qa-ask"><textarea maxlength="500" rows="2" placeholder="Type your ICT question… or tap 🎤 and say it"></textarea>
        <div class="qa-row"><button class="btn sm qa-mic" type="button" title="Ask by talking">🎤</button>
          <select class="qa-lang" aria-label="Answer language"><option value="en">English</option><option value="si">සිංහල</option></select>
          <button class="btn primary qa-go" type="submit">✋ Ask sir</button></div></form>
    </div>
    <aside class="c-drawer qa-voice" aria-hidden="true"><div class="dr-head"><b>Sir's voice</b><button class="dr-x" type="button" aria-label="Close">✕</button></div>
      <div class="c-body"><p class="muted">Pick the voice you like. Only you hear it this way — every student chooses their own.</p>
        <label class="qa-chk"><input type="checkbox" class="qa-speak"> Read sir's answers aloud</label>
        <label>Voice<select class="qa-vsel"></select></label>
        <label>Speed <span class="qa-ratev"></span><input type="range" class="qa-rate" min="0.7" max="1.4" step="0.05"></label>
        <button class="btn qa-test" type="button">▶ Hear it</button>
        <p class="tiny muted qa-vnote"></p></div></aside>
    <div class="toast qa-toast" role="status"></div>`;
  document.body.appendChild(el); document.body.classList.add('campus-on');
  const $ = s => el.querySelector(s);
  const toast = (t, ms = 4200) => { const x = $('.qa-toast'); x.textContent = t; x.className = 'toast qa-toast on'; clearTimeout(x._t); x._t = setTimeout(() => (x.className = 'toast qa-toast'), ms); };
  const S = { cfg: {}, players: {}, seats: {}, queue: [], turn: null, stage: null, mySeat: null, played: 0, presenting: false, asking: false, offset: 0 };
  Q = { el, S };
  const now = () => Date.now() + S.offset;
  const offs = [];
  const on = (p, cb) => { const f = R.onValue(ref(p), s => cb(s.val()), () => cb(null)); offs.push(f); };
  offs.push(R.onValue(R.ref(DB, '.info/serverTimeOffset'), s => (S.offset = +s.val() || 0)));

  /* ---------- the 3D hall ---------- */
  const hall = await createQAHall($('.qa-stage'), { quality: ctx.quality, onSeat: sid => moveSeat(sid) });
  hall.idle();

  /* ---------- my place: in the hall, on a seat ---------- */
  const me = { n: ctx.name || 'Student', av: ctx.av || 'b1', ...(ctx.lk ? { lk: ctx.lk } : {}), seat: '', asking: false, t: R.serverTimestamp() };
  await R.set(ref('players/' + uid), me);
  R.onDisconnect(ref('players/' + uid)).remove();
  R.onDisconnect(ref('queue/' + uid)).remove();
  async function claim(sid) {
    const r = await R.runTransaction(ref('seats/' + sid), cur => (cur && cur.u !== uid && S.players[cur.u] ? undefined : { u: uid, at: now() }), { applyLocally: false }).catch(() => null);
    return !!(r && r.committed);
  }
  async function takeSeat(sid) {
    const old = S.mySeat;
    if (!(await claim(sid))) return false;
    S.mySeat = sid; hall.setMine(sid);
    R.onDisconnect(ref('seats/' + sid)).remove();
    await R.update(ref('players/' + uid), { seat: sid });
    if (old && old !== sid) { R.onDisconnect(ref('seats/' + old)).cancel(); R.remove(ref('seats/' + old)).catch(() => {}); }
    return true;
  }
  async function moveSeat(sid) {
    if (sid === S.mySeat) return;
    const s = S.seats[sid]; if (s && s.u !== uid && S.players[s.u]) { toast('That seat is taken.'); return; }
    if (!(await takeSeat(sid))) toast('That seat was just taken.');
  }
  /* ---------- everyone in the hall ---------- */
  on('players', v => {
    S.players = v || {};
    for (const [id, p] of Object.entries(S.players)) if (p && p.seat) hall.upsert(id, p, id === uid);
    for (const id of [...hall.people.keys()]) if (!S.players[id] || !S.players[id].seat) hall.remove(id);
    $('.c-room').innerHTML = `<span>🎤</span> Q&amp;A Hall <small>${Object.keys(S.players).length} here</small>`;
  });
  on('seats', v => { S.seats = v || {}; });
  await new Promise(r => setTimeout(r, 400));
  for (const sid of SEAT_ORDER) { const s = S.seats[sid]; if (s && s.u !== uid && S.players[s.u]) continue; if (await takeSeat(sid)) break; }

  on('cfg', v => { S.cfg = v || {}; drawLine(); });

  /* ---------- hands up: first come, first served ---------- */
  on('queue', v => {
    S.queue = Object.entries(v || {}).map(([u, x]) => ({ u, ...x })).sort((a, b) => (a.at || 0) - (b.at || 0) || a.u.localeCompare(b.u));
    drawQueue(); maybeClaim();
  });
  on('turn', v => {
    S.turn = v;
    if (v && v.phase === 'thinking' && !S.presenting) hall.question(v.n || 'A student', v.q || '');
    if (!v && !S.presenting) hall.idle(null, S.queue.length ? 'Next: ' + S.queue[0].n : null);
    drawQueue(); maybeClaim();
  });
  on('stage', v => {
    if (!v || !v.at || v.at === S.played) return;
    S.played = v.at; let a = null; try { a = JSON.parse(v.a); } catch (e) {}
    if (!a) return;
    if (now() - v.at < 25000) present(v, a); else if (!S.presenting) hall.showAll(a, v.n, v.q);
  });
  function drawQueue() {
    const L = S.queue, mine = L.findIndex(x => x.u === uid);
    $('.qa-qbtn b').textContent = L.length;
    $('.qa-queue').innerHTML = L.map((x, i) => `<li class="${x.u === uid ? 'me' : ''}"><b>${esc(x.n)}</b>${x.u === uid ? ' (you)' : ''}<small>${esc(String(x.q || '').slice(0, 80))}</small></li>`).join('') || '<li class="muted">Nobody is waiting. Ask away!</li>';
    S.asking = mine >= 0 || !!(S.turn && S.turn.u === uid);
    $('.qa-go').textContent = mine >= 0 ? `✋ You're number ${mine + 1}` : S.turn && S.turn.u === uid ? '🤔 Sir is answering you' : '✋ Ask sir';
    $('.qa-go').disabled = S.asking;
    R.update(ref('players/' + uid), { asking: S.asking }).catch(() => {});
    drawLine();
  }
  function drawLine() {
    const t = S.turn, open = S.cfg.open !== false;
    $('.qa-now').innerHTML = !open ? 'Sir has closed the Q&amp;A hall for now.' : t ? `🎤 <b>${esc(t.n)}</b> ${t.u === uid ? '(you)' : ''} is asking` : S.queue.length ? `Next: <b>${esc(S.queue[0].n)}</b>` : 'Ask sir anything about ICT';
  }
  $('.qa-qbtn').onclick = () => { const q = $('.qa-queue'); q.hidden = !q.hidden; $('.qa-qbtn').setAttribute('aria-expanded', String(!q.hidden)); };

  /* asking: join the line */
  $('.qa-lang').value = store.get('lang', 'en');
  $('.qa-lang').onchange = () => { store.set('lang', $('.qa-lang').value); fillVoices(); };
  $('.qa-ask').onsubmit = async e => {
    e.preventDefault();
    if (S.cfg.open === false) return toast('Sir has closed the Q&A hall for now.');
    if (S.cfg.engine === 'server' && !S.cfg.server) return toast(ERR.server);
    const q = $('.qa-ask textarea').value.replace(/\s+/g, ' ').trim();
    if (q.length < 3) { $('.qa-ask textarea').focus(); return toast(ERR.empty); }
    try { await R.set(ref('queue/' + uid), { n: me.n, q: q.slice(0, 500), lang: $('.qa-lang').value, at: now() }); $('.qa-ask textarea').value = ''; toast('Your hand is up! Sir answers in order.'); }
    catch (x) { toast(ERR.net); }
  };

  /* my turn: take it, ask the class server, put the answer on the stage */
  let claiming = false;
  async function maybeClaim() {
    if (claiming || !S.queue.length || S.queue[0].u !== uid) return;
    const t = S.turn; if (t && t.u !== uid && now() - (t.at || 0) < STALE) return;
    if (t && t.u === uid) return;
    claiming = true;
    const mine = S.queue[0];
    try {
      const r = await R.runTransaction(ref('turn'), cur => (cur && cur.u !== uid && now() - (cur.at || 0) < STALE ? undefined : { u: uid, n: me.n, q: mine.q, lang: mine.lang || 'en', at: now(), phase: 'thinking' }), { applyLocally: false });
      if (!r.committed) { claiming = false; return; }
      R.onDisconnect(ref('turn')).remove();
      await R.remove(ref('queue/' + uid));
      const gem = S.cfg.engine !== 'server';
      /* the free engine counts questions here (the class server counts its own) */
      /* the daily count needs the newest database rules; without them sir still answers */
      if (gem) { let n = 0; try { n = (await R.get(ref(`count/${uid}/${dayKey()}`))).val() || 0; } catch (e) { console.warn('Q&A count:', e.code || e.message); }
        if (n >= limit()) { toast(ERR.limit, 6000); await release(); claiming = false; return; } }
      const ans = await askSir(S.cfg, { question: mine.q, lang: mine.lang || 'en', token: await user.getIdToken() });
      if (!ans.ok) { if (ans.detail) console.warn('AI sir:', ans.error, ans.detail);
        const d = shortWhy(ans.detail);
        toast((ERR[ans.error] || ERR.ai) + (d ? ' (' + d + ')' : ''), 12000);                           /* the reason too, so sir can tell what to fix */
        try { await R.push(ref('log'), { u: uid, n: me.n, q: mine.q.slice(0, 500), t: ('⚠ ' + (ans.error || 'error') + ': ' + d).slice(0, 80), lang: mine.lang || 'en', at: now() }); } catch (e) {}
        await release(); claiming = false; return; }
      if (gem) { try { await R.runTransaction(ref(`count/${uid}/${dayKey()}`), n => (n || 0) + 1); } catch (e) {}
        const left = limit() - ((await R.get(ref(`count/${uid}/${dayKey()}`))).val() || 0); ans.left = left; }
      try { await R.push(ref('log'), { u: uid, n: me.n, q: mine.q.slice(0, 500), t: String(ans.answer.title || '').slice(0, 80), lang: mine.lang || 'en', at: now() }); } catch (e) {}
      await R.set(ref('stage'), { u: uid, n: me.n, q: mine.q, lang: mine.lang || 'en', a: JSON.stringify(ans.answer).slice(0, 30000), at: now() });
      await R.update(ref('turn'), { phase: 'answer' });
      if (ans.left != null && ans.left < 4) toast(`You can ask ${ans.left} more question${ans.left === 1 ? '' : 's'} today.`);
      /* the turn ends when my screen finishes the answer (see present), or after 4 minutes */
      setTimeout(() => { if (S.turn && S.turn.u === uid) release(); }, STALE);
    } catch (x) { console.warn('Q&A turn:', x && (x.code || x.message)); toast(/permission/i.test(String(x && (x.code || x.message))) ? ERR.rules : ERR.net); await release(); }
    claiming = false;
  }
  async function release() { try { await R.onDisconnect(ref('turn')).cancel(); await R.remove(ref('turn')); } catch (e) {} }
  const limit = () => Math.max(1, +S.cfg.limit || 20);
  const dayKey = () => new Date(now() + 5.5 * 3600e3).toISOString().slice(0, 10).replace(/-/g, '');   /* Sri Lanka day */

  /* ---------- the answer: sir writes, draws and talks ---------- */
  let showId = 0;
  async function present(v, a) {
    const id = ++showId; S.presenting = true;
    const steps = (a.steps || []).slice(0, 6), lang = v.lang || 'en';
    caption(`${v.n} asked: ${v.q}`);
    await hall.wait(600);
    for (let i = 0; i < steps.length && id === showId; i++) {
      const st = steps[i];
      caption(st.say); hall.talk(true);
      await Promise.all([say(st.say, lang), hall.step(st, { title: a.title, q: i === 0 ? v.n + ': ' + v.q : undefined, fresh: i === 0 })]);
      hall.talk(false);
    }
    if (id === showId && a.funny && (a.funny.say || (a.funny.write || []).length)) {
      caption('😄 ' + a.funny.say); hall.talk(true);
      await Promise.all([say(a.funny.say, lang), hall.step(a.funny, { funny: true, title: lang === 'si' ? 'විනෝදජනක උදාහරණයක්' : 'A funny example' })]);
      hall.talk(false);
    }
    if (id === showId && a.recap) { hall.recap(a.recap); caption('★ ' + a.recap); await say((lang === 'si' ? 'මතක තියාගන්න. ' : 'Remember: ') + a.recap, lang); }
    if (id !== showId) return;
    await hall.wait(1500); caption(''); S.presenting = false;
    if (v.u === uid) release();
    if (!S.turn) hall.idle(null, S.queue.length ? 'Next: ' + S.queue[0].n : null);
  }
  function caption(t) { const c = $('.qa-cap'); c.hidden = !t; c.textContent = t || ''; capPlace(); }
  /* the caption sits just above the dock, however tall the dock is on this screen */
  function capPlace() { const d = $('.qa-dock'); if (d) el.style.setProperty('--dockH', d.offsetHeight + 'px'); }
  if (window.ResizeObserver) new ResizeObserver(capPlace).observe($('.qa-dock'));

  /* ---------- sir's voice: each student picks their own ---------- */
  const synth = window.speechSynthesis;
  const V = { speak: store.get('speak', true), rate: store.get('rate', 1), voice: store.get('voice', '') };
  function voicesFor(lang) { const all = synth ? synth.getVoices() : []; const pre = lang === 'si' ? 'si' : 'en'; return all.filter(v => (v.lang || '').toLowerCase().startsWith(pre)); }
  function fillVoices() {
    const lang = $('.qa-lang').value, L = voicesFor(lang);
    $('.qa-vsel').innerHTML = L.map(v => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join('') || '<option value="">No voice for this language on this device</option>';
    if (L.some(v => v.voiceURI === V.voice)) $('.qa-vsel').value = V.voice;
    $('.qa-vnote').textContent = !synth ? 'This browser cannot speak — sir\'s words appear as captions.' : !L.length ? (lang === 'si' ? 'This device has no Sinhala voice. Sir\'s words appear as captions (Chrome on Android often has one).' : 'No English voice found.') : '';
  }
  if (synth) { fillVoices(); synth.addEventListener && synth.addEventListener('voiceschanged', fillVoices); }
  $('.qa-speak').checked = V.speak; $('.qa-rate').value = V.rate; $('.qa-ratev').textContent = V.rate + '×';
  $('.qa-speak').onchange = () => { V.speak = $('.qa-speak').checked; store.set('speak', V.speak); if (!V.speak && synth) synth.cancel(); };
  $('.qa-rate').oninput = () => { V.rate = +$('.qa-rate').value; store.set('rate', V.rate); $('.qa-ratev').textContent = V.rate + '×'; };
  $('.qa-vsel').onchange = () => { V.voice = $('.qa-vsel').value; store.set('voice', V.voice); };
  $('.qa-test').onclick = () => say($('.qa-lang').value === 'si' ? 'ආයුබෝවන්! මම ඔබේ ICT සර්.' : 'Hello! I am your ICT sir. Ask me anything.', $('.qa-lang').value);
  $('.qa-vset').onclick = () => { fillVoices(); const d = $('.qa-voice'); d.classList.add('on'); d.setAttribute('aria-hidden', 'false'); };
  $('.qa-voice .dr-x').onclick = () => { const d = $('.qa-voice'); d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); };
  /* speak, and resolve when done — or after a reading-time estimate when there is no voice */
  function say(text, lang) {
    text = String(text || '').trim(); if (!text) return Promise.resolve();
    const read = Math.min(20000, 1200 + text.split(/\s+/).length * 330 / V.rate);
    const L = voicesFor(lang);
    if (!V.speak || !synth || !L.length) return new Promise(r => setTimeout(r, read));
    return new Promise(res => {
      const u = new SpeechSynthesisUtterance(text); u.voice = L.find(v => v.voiceURI === V.voice) || L[0]; u.lang = u.voice.lang; u.rate = V.rate;
      let done = false; const fin = () => { if (!done) { done = true; clearTimeout(t); res(); } };
      const t = setTimeout(fin, read * 1.6 + 4000);            /* some browsers never say they finished */
      u.onend = fin; u.onerror = fin; synth.speak(u);
    });
  }

  /* ---------- asking by talking ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  if (!SR) $('.qa-mic').hidden = true;
  $('.qa-mic').onclick = () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = $('.qa-lang').value === 'si' ? 'si-LK' : 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1;
    const base = $('.qa-ask textarea').value.trim();
    rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; $('.qa-ask textarea').value = (base ? base + ' ' : '') + t; };
    rec.onerror = e => { if (e.error === 'not-allowed') toast('Allow the microphone to ask by talking.'); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Could not hear that. Try again or type it.'); };
    rec.onend = () => { rec = null; $('.qa-mic').classList.remove('on'); $('.qa-mic').textContent = '🎤'; };
    try { rec.start(); $('.qa-mic').classList.add('on'); $('.qa-mic').textContent = '⏺ Listening…'; } catch (e) { rec = null; }
  };

  /* ---------- view + leaving ---------- */
  $('.qa-view').onclick = () => { hall.setView(hall.view === 'board' ? 'seat' : 'board'); $('.qa-view').innerHTML = hall.view === 'board' ? '💺<span class="lbl"> My seat</span>' : '📋<span class="lbl"> Board</span>'; };
  if (ctx.quality === 'low') { hall.setView('board'); $('.qa-view').innerHTML = '💺<span class="lbl"> My seat</span>'; }
  async function close() {
    showId++; if (synth) synth.cancel(); if (rec) rec.stop();
    try { if (S.turn && S.turn.u === uid) await release(); await R.remove(ref('queue/' + uid)); if (S.mySeat) await R.remove(ref('seats/' + S.mySeat)); await R.remove(ref('players/' + uid)); } catch (e) {}
    try { await R.onDisconnect(ref('players/' + uid)).cancel(); await R.onDisconnect(ref('queue/' + uid)).cancel(); } catch (e) {}
    offs.forEach(f => { try { f(); } catch (e) {} });
    hall.dispose(); el.remove(); document.body.classList.remove('campus-on'); Q = null; ctx.onBack && ctx.onBack();
  }
  $('.qa-back').onclick = () => close();
  const api = { close, get state() { return S; }, hall };
  Q.api = api;
  return api;
}
export const qaOpen = () => !!Q;
