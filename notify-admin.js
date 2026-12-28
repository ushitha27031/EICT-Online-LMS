/* ============================================================
   EICT — sir's side of the student notifications (ntfy).

   • marks:     when a mark is saved, the student's private topic
                gets "Week 05 — Logic gates: 78%".
   • notices:   an announcement to chosen groups — English / Sinhala
                medium × Live, Private (one to one) or All — now or at
                a set time (up to 3 days ahead), also kept on the
                students' notice board (Firestore "notices").
   • reminders: before each class, to that class's group. Scheduled on ntfy up to
                ~2½ days ahead every time this dashboard is open, so
                opening Admin once every couple of days keeps them going.

   Each group has its own "Class news" topic: alertTopics/AL-27.live,
   AL-27.solo, AL-27.rec, AL-27.other (no class type chosen yet).
   A student adds only their own group's topic. "All" sends to every
   group of that batch, plus the old one-per-batch topic (alertTopics/
   AL-27) so students who added that before still get it.

   Messages go straight from this browser to ntfy.sh — no server.
   Settings: Firestore site/notify. Log: alertLog.
   ============================================================ */
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
  const NTFY = () => (window.EICT_NTFY_SERVER || 'https://ntfy.sh').replace(/\/$/, '');
  const BATCHES = [
    { id: 'AL-27', name: '2027 A/L · English medium', page: 'Class.html', plan: 'Journey.html' },
    { id: 'AL-27-SI', name: '2027 A/L · Sinhala medium', page: '2027Sinhala.html', plan: 'JourneySin.html' },
    { id: 'AL-28', name: '2028 A/L', page: 'Class2.html', plan: 'Class2.html' }];
  const B = id => BATCHES.find(b => b.id === id) || { id, name: id, page: 'Class.html', plan: 'Class.html' };
  /* the students' class type (students/{uid}.track) → their news group */
  const GROUPS = [{ id: 'live', name: 'Live class' }, { id: 'solo', name: 'Private (one to one)' }, { id: 'rec', name: 'Recorded class' }, { id: 'other', name: 'Class type not chosen yet' }];
  const grpOf = track => (['live', 'solo', 'rec'].includes(track) ? track : 'other');
  const MEDIUM = { 'AL-27': 'English Medium', 'AL-27-SI': 'Sinhala Medium', 'AL-28': '2028 A/L' };
  const PICKS = [{ g: 'live', name: 'Live' }, { g: 'solo', name: 'Private' }, { g: 'all', name: 'All (Live + Private)' }];
  /* "AL-27.solo" → "English Medium Private" */
  let NAMES = {};                                             /* uid → "Name (code)", for one-by-one sends */
  const aud = key => { if (/^u:/.test(key)) return NAMES[key.slice(2)] || 'a student'; const [b, g] = String(key).split('.'); const p = PICKS.find(x => x.g === g); return (MEDIUM[b] || B(b).name) + ' ' + (p ? p.name : g === 'rec' ? 'Recorded' : g); };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const SL = 330 * 60000;                                    /* Sri Lanka is UTC+5:30, all year */
  const AHEAD = 60 * 3600000;                                /* schedule reminders up to 60 hours ahead */
  let F = null, FB = null, CFG = null, TOPICS = {}, scheduled = false;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const site = p => location.origin + location.pathname.replace(/[^/]*$/, '') + p;
  const newTopic = () => { const a = new Uint8Array(20), abc = 'abcdefghijklmnopqrstuvwxyz0123456789'; crypto.getRandomValues(a); return 'eict-' + Array.from(a, x => abc[x % 36]).join(''); };
  const hm = t => { const m = /^(\d{1,2})[.:](\d{2})\s*(AM|PM)?$/i.exec(String(t).trim()); if (!m) return '18:00'; let h = +m[1]; if (m[3]) { h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0); } return String(h).padStart(2, '0') + ':' + m[2]; };
  const nice = hhmm => { const [h, m] = hhmm.split(':').map(Number); return ((h % 12) || 12) + '.' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
  const slDate = ms => { const d = new Date(ms + SL); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() }; };
  const slTime = (y, m, d, hhmm) => { const [h, mi] = hhmm.split(':').map(Number); return Date.UTC(y, m, d, h, mi) - SL; };
  const fmt = ms => new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Colombo' });

  function defaults() {
    const S = window.EICT_SCHEDULE || {}, cls = [];
    const add = (batch, x, label) => x && cls.push({ batch, day: Math.max(0, DAYS.indexOf(x.day)), time: hm(x.time), label });
    if (S['2027']) { add('AL-27', S['2027'].en, 'English medium'); add('AL-27-SI', S['2027'].si, 'Sinhala medium'); }
    if (S['2028']) { add('AL-28', S['2028'].si, 'Sinhala medium'); add('AL-28', S['2028'].en, 'English medium'); }
    return { marks: { on: true, show: true }, remind: { on: false, before: [60, 10], classes: cls } };
  }

  async function ready() {
    if (F && FB) return true;
    FB = await window.FB_READY; if (!FB || !FB.auth || !FB.auth.currentUser) return false;
    F = F || await import(SDK); return true;
  }
  async function cfg(fresh) {
    if (CFG && !fresh) return CFG;
    const d = defaults();
    try { const s = await F.getDoc(F.doc(FB.db, 'site', 'notify')); const v = s.exists() ? s.data() : {};
      CFG = { marks: { ...d.marks, ...(v.marks || {}) }, remind: { ...d.remind, ...(v.remind || {}) } };
    } catch (e) { CFG = d; }
    return CFG;
  }
  /* each batch's class-news topic; made the first time it is needed */
  async function topic(batch) {          /* batch = a group key like "AL-27.live" (or "_sir") */
    if (TOPICS[batch]) return TOPICS[batch];
    const r = F.doc(FB.db, 'alertTopics', batch), s = await F.getDoc(r);
    if (s.exists() && s.data().topic) return (TOPICS[batch] = s.data().topic);
    const t = newTopic(); await F.setDoc(r, { topic: t, batch, at: F.serverTimestamp() }); return (TOPICS[batch] = t);
  }

  /* one message to ntfy. JSON as plain text: no extra browser permission check.
     If the browser cannot read ntfy's reply we count it as sent (unconfirmed)
     rather than send it twice. */
  /* the old one-per-batch topic, only if it was ever made (students may still have it) */
  async function oldTopic(b) {
    if (('old:' + b) in TOPICS) return TOPICS['old:' + b];
    let t = null; try { const s = await F.getDoc(F.doc(FB.db, 'alertTopics', b)); if (s.exists() && s.data().topic) t = s.data().topic; } catch (e) {}
    return (TOPICS['old:' + b] = t);
  }
  /* chosen groups → the topics to send to. "AL-27.all" = every group of AL-27 + the old topic. */
  function norm(keys) {
    const all = new Set(keys.filter(k => k.endsWith('.all')).map(k => k.split('.')[0]));
    return [...new Set(keys.filter(k => k.endsWith('.all') || !all.has(k.split('.')[0])))];
  }
  async function targets(keys) {
    const out = [], seen = new Set();
    const add = (t, batch) => { if (t && !seen.has(t)) { seen.add(t); out.push({ topic: t, batch }); } };
    for (const k of norm(keys)) {
      const [b, g] = k.split('.');
      if (g === 'all') { for (const x of GROUPS) add(await topic(b + '.' + x.id), b); add(await oldTopic(b), b); }
      else add(await topic(b + '.' + g), b);
    }
    return out;
  }

  async function publish(m) {
    const body = {};
    for (const k of ['topic', 'title', 'message', 'tags', 'priority', 'click', 'delay']) if (m[k] != null && m[k] !== '') body[k] = m[k];
    try {
      const r = await fetch(NTFY() + '/', { method: 'POST', body: JSON.stringify(body) });
      if (r.ok) { const j = await r.json().catch(() => ({})); return { ok: true, id: j.id || '' }; }
      return { ok: false, why: 'ntfy said ' + r.status + ' ' + (await r.text().catch(() => '')).slice(0, 140) };
    } catch (e) { return { ok: true, unconfirmed: true }; }
  }
  async function log(id, rec) { try { const r = id ? F.doc(FB.db, 'alertLog', id) : F.doc(F.collection(FB.db, 'alertLog')); await F.setDoc(r, { ...rec, sentAt: F.serverTimestamp() }); } catch (e) {} }

  async function direct(action,fields){
    const push=await import('/app/push.js');
    if(!push.api)return;
    await push.send(FB.auth.currentUser,action,fields);
  }
  async function directMark(code,week){
    const matches=await F.getDocs(F.query(F.collection(FB.db,'students'),F.where('code','==',code)));
    if(matches.docs.length===1)await direct('mark',{uid:matches.docs[0].id,week:+week});
  }
  /* ---------- marks ---------- */
  async function mark(code, week, val, title) {
    try {
      if (!(await ready())) return { ok: false, why: 'not signed in' };
      const c = await cfg(); if (!c.marks.on) return { ok: false, why: 'off' };
      directMark(code,week).catch(()=>console.warn('App alert unavailable'));
      const q = await F.getDocs(F.query(F.collection(FB.db, 'alerts'), F.where('code', '==', code)));
      if (q.empty) return { ok: false, why: 'no topic' };
      const a = q.docs[0].data(), wk = 'Week ' + String(+week + 1).padStart(2, '0') + (title ? ' — ' + title : '');
      const r = await publish({ topic: a.topic, title: 'EICT 📝 ' + (c.marks.show ? 'Your mark: ' + val + '%' : 'Your paper is marked'),
        message: wk + (c.marks.show ? '\n' + val + '%' + (val >= 75 ? ' — great work! 🎉' : val >= 50 ? ' — keep going 💪' : ' — let\'s fix it together') : '\nTap to see your mark.'),
        tags: ['memo'], click: site(B(a.batch).plan) });
      log(null, { kind: 'mark', code, week: +week, ok: r.ok, why: r.why || '' });
      return r;
    } catch (e) { return { ok: false, why: e.message }; }
  }

  /* a mark sent by mistake: tell the student on the same topic */
  async function undo(code, week, title) {
    try {
      if (!(await ready())) return { ok: false, why: 'not signed in' };
      const c = await cfg(); if (!c.marks.on) return { ok: false, why: 'marks notifications are off' };
      const q = await F.getDocs(F.query(F.collection(FB.db, 'alerts'), F.where('code', '==', code)));
      if (q.empty) return { ok: false, why: 'the student has no marks notifications' };
      const a = q.docs[0].data(), wk = 'Week ' + String(+week + 1).padStart(2, '0') + (title ? ' — ' + title : '');
      const r = await publish({ topic: a.topic, title: 'EICT 📝 Sorry — ignore that mark',
        message: wk + '\nThat mark was sent by mistake. Sir will send the right one soon.', tags: ['leftwards_arrow_with_hook'], click: site(B(a.batch).plan) });
      log(null, { kind: 'mark-undo', code, week: +week, ok: r.ok, why: r.why || '' });
      return r;
    } catch (e) { return { ok: false, why: e.message }; }
  }

  /* a birthday wish to the student's own phone topic */
  async function birthday(code, name) {
    try {
      if (!(await ready())) return { ok: false, why: 'not signed in' };
      const q = await F.getDocs(F.query(F.collection(FB.db, 'alerts'), F.where('code', '==', code)));
      if (q.empty) return { ok: false, why: 'no topic' };
      const a = q.docs[0].data(), first = String(name || '').trim().split(/\s+/)[0];
      const r = await publish({ topic: a.topic, title: 'EICT 🎂 Happy birthday' + (first ? ', ' + first : '') + '!',
        message: 'Wishing you a wonderful year full of happiness, good health and great results. 🎉💐\n— Sir and everyone at EICT',
        tags: ['birthday'], click: site(B(a.batch).page) });
      log(null, { kind: 'birthday', code, ok: r.ok, why: r.why || '' });
      return r;
    } catch (e) { return { ok: false, why: e.message }; }
  }

  /* ---------- class reminders ---------- */
  async function schedule(force) {
    if (scheduled && !force) return []; scheduled = true;
    if (!(await ready())) return [];
    const c = await cfg(force); if (!c.remind.on) return [];
    const now = Date.now(), done = [];
    for (const k of c.remind.classes || []) {
      for (let i = 0; i <= 3; i++) {
        const day = slDate(now + i * 86400000); if (day.wd !== +k.day) continue;
        const at = slTime(day.y, day.m, day.d, k.time);
        for (const mins of c.remind.before || []) {
          const t = at - mins * 60000; if (t < now + 60000 || t > now + AHEAD) continue;
          const to = k.to || 'live';
          const id = ['rem', k.batch, day.y, day.m + 1, day.d, k.time.replace(':', ''), mins].join('_') + (to === 'live' ? '' : '_' + to);
          try { if ((await F.getDoc(F.doc(FB.db, 'alertLog', id))).exists()) continue; } catch (e) { continue; }
          const soon = mins >= 60 ? (mins % 60 ? mins + ' minutes' : (mins / 60) + (mins === 60 ? ' hour' : ' hours')) : mins + ' minutes';
          let r = { ok: false };
          for (const tg of await targets([k.batch + '.' + to])) {
            const one = await publish({ topic: tg.topic, title: 'EICT ⏰ Class in ' + soon,
              message: B(k.batch).name + (k.label ? ' (' + k.label + ')' : '') + '\n' + (slDate(t).d === day.d ? 'Today' : 'Tomorrow') + ' at ' + nice(k.time) + '. Tap to open the class page.',
              tags: ['alarm_clock'], priority: mins <= 15 ? 4 : 3, click: site(B(k.batch).page), delay: String(Math.round(t / 1000)) });
            if (one.ok) r = one;
          }
          if (r.ok) { await log(id, { kind: 'reminder', batch: k.batch, to, at: t, mins, ok: true, unconfirmed: !!r.unconfirmed }); done.push({ batch: k.batch, to, at: t, mins }); }
        }
      }
    }
    return done;
  }

  /* ---------- the Notifications screen in Admin ---------- */
  async function render(box) {
    if (!box) return;
    if (!(await ready())) { box.innerHTML = '<div class="card"><p class="hint">Sign in first.</p></div>'; return; }
    box.innerHTML = '<div class="card"><p class="hint">Loading…</p></div>';
    const c = await cfg(true);
    const [al, lg, st] = await Promise.all([
      F.getDocs(F.collection(FB.db, 'alerts')).catch(() => null),
      F.getDocs(F.query(F.collection(FB.db, 'alertLog'), F.orderBy('sentAt', 'desc'), F.limit(25))).catch(() => null),
      F.getDocs(F.collection(FB.db, 'students')).catch(() => null)]);
    const cnt = {}; if (st) st.forEach(d => { const v = d.data(); if (!v.batch) return; const k = v.batch + '.' + grpOf(v.track); cnt[k] = (cnt[k] || 0) + 1; });
    /* every student, for choosing one by one; a phone topic if they turned on their own notifications */
    const PH = {}; if (al) al.forEach(d => { const v = d.data(); if (v.topic) PH[d.id] = v.topic; });
    const GN = { live: 'Live', solo: 'Private', rec: 'Recorded', other: 'no class type' };
    const STUDS = []; NAMES = {};
    if (st) st.forEach(d => { const v = d.data(); if (!v.batch && !v.code) return;
      STUDS.push({ uid: d.id, name: v.name || '(no name)', code: v.code || '', batch: v.batch || '', grp: grpOf(v.track), topic: PH[d.id] || '' });
      NAMES[d.id] = (v.name || 'Student') + (v.code ? ' (' + v.code + ')' : ''); });
    STUDS.sort((x, y) => (x.batch || '~').localeCompare(y.batch || '~') || x.name.localeCompare(y.name));
    const stuRows = () => { let last = null; return STUDS.map(x => { const h = x.batch !== last ? (last = x.batch, `<div class="nt-uh" style="font-weight:700;margin:8px 4px 2px">${esc(MEDIUM[x.batch] || B(x.batch).name || 'No batch')}</div>`) : '';
      return h + `<label class="nt-ur" data-q="${esc((x.name + ' ' + x.code).toLowerCase())}" style="display:flex;gap:8px;align-items:center;padding:5px 6px;border-radius:8px;font-weight:400;cursor:pointer">
        <input type="checkbox" class="nt-u" value="${esc(x.uid)}" style="width:auto"> <span style="flex:1">${esc(x.name)} <span class="hint">· ${esc(x.code || 'no number')} · ${esc(GN[x.grp])}</span></span>
        <span class="hint" title="${x.topic ? 'Gets it on the phone' : 'Has not turned on phone notifications — sees it in 🔔 Alerts on the site'}">${x.topic ? '📱 phone' : '🌐 site only'}</span></label>`; }).join(''); };
    const n = k => cnt[k] || 0, plural = x => x + ' student' + (x === 1 ? '' : 's');
    const nPick = (b, g) => g === 'all' ? GROUPS.reduce((s, x) => s + n(b + '.' + x.id), 0) : n(b + '.' + g);
    const subs = {}; if (al) al.forEach(d => { const v = d.data(); (subs[v.batch] = subs[v.batch] || []).push(v); });
    const logs = []; if (lg) lg.forEach(d => logs.push(d.data()));
    for (const k of ['_sir', ...BATCHES.flatMap(b => GROUPS.map(g => b.id + '.' + g.id))]) { try { await topic(k); } catch (e) {} }
    const dayOpts = d => DAYS.map((n, i) => `<option value="${i}" ${+d === i ? 'selected' : ''}>${n}</option>`).join('');
    const bOpts = id => BATCHES.map(b => `<option value="${b.id}" ${b.id === id ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    const clsRow = (k, i) => `<div class="item nt-cls" data-i="${i}" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px">
        <select class="k-b" style="width:auto">${bOpts(k.batch)}</select><select class="k-d" style="width:auto">${dayOpts(k.day)}</select>
        <select class="k-to" style="width:auto" title="Who gets this reminder">${PICKS.map(p => `<option value="${p.g}" ${(k.to || 'live') === p.g ? 'selected' : ''}>${p.g === 'all' ? 'All students' : p.name + ' students'}</option>`).join('')}</select>
        <input class="k-t" type="time" value="${esc(k.time)}" style="width:auto"><input class="k-l" placeholder="label (optional)" value="${esc(k.label || '')}" style="flex:1;min-width:140px">
        <button class="del k-x" type="button">Remove</button></div>`;
    box.innerHTML = `
    <div class="card"><h2>🔔 Notifications to students</h2>
      <p class="hint">Open <a href="/teacher/">EICT Teacher</a> to enable your alerts. Students can enable notifications directly in <a href="/app/">EICT Online</a>. No extra app is required. Save the reminder settings here to sync the weekly schedule.</p>
      <p class="hint">For legacy ntfy users only, the two topics are
        their own <b>My marks</b> topic and the <b>Class news</b> topic of their group (medium + Live / Private). Everything here goes to those phones.</p>
      <div class="item" style="padding:10px 14px"><b>Your own preview topic</b> — add <code>${esc(TOPICS._sir || '…')}</code> in the ntfy app on your phone.
        <b>Preview on my phone first</b> sends there only; no student sees it.</div>
      ${BATCHES.map(b => `<div class="item" style="padding:10px 14px"><b>${esc(b.name)}</b> — ${(subs[b.id] || []).length} student${(subs[b.id] || []).length === 1 ? '' : 's'} with marks notifications on
        ${GROUPS.map(g => `<span class="hint nt-grp" data-k="${b.id}.${g.id}" style="display:block;margin-top:4px">${esc(g.name)} · ${plural(n(b.id + '.' + g.id))} — Class news topic: <code>${esc(TOPICS[b.id + '.' + g.id] || '…')}</code></span>`).join('')}</div>`).join('')}
      <p class="hint">Add a group's topic in your own ntfy app to see exactly what those students see. A student's group follows <b>Move to…</b> on the Students screen.</p>
    </div>

    <div class="card"><h2>📢 Send an announcement</h2>
      <div class="fld"><label>To</label><div id="ntTo" style="display:flex;flex-direction:column;gap:8px">${BATCHES.map(b => `<div class="nt-to" data-b="${b.id}" style="display:flex;gap:14px;flex-wrap:wrap;align-items:center">
          <b style="min-width:150px">${esc(MEDIUM[b.id] || b.name)}</b>${PICKS.map(p => `<label style="display:inline-flex;gap:6px;align-items:center;font-weight:400"><input type="checkbox" value="${b.id}.${p.g}" data-g="${p.g}" style="width:auto"> ${esc(p.name)} <span class="hint">(${nPick(b.id, p.g)})</span></label>`).join('')}</div>`).join('')}</div>
        <p class="hint" style="margin:4px 0 0">Private = one to one students. <b>All</b> also reaches recorded-class students and anyone who has not chosen a class type yet.</p></div>
      <div class="fld"><label>…and/or choose students one by one</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px"><input id="ntQ" placeholder="Search by name or student number" style="flex:1;min-width:200px">
          <button class="b b3" type="button" id="ntUClear">Clear</button><span id="ntUN" class="hint" style="margin:0">None chosen</span></div>
        <div id="ntU" style="max-height:300px;overflow:auto;border:1px solid var(--hair,#ddd);border-radius:10px;padding:4px 6px">${stuRows() || '<p class="hint">No students yet.</p>'}</div>
        <p class="hint" style="margin:4px 0 0">A student you choose gets it on their own phone topic (📱, the one they made with <b>Turn on my notifications</b> in 🔔 Alerts) and in 🔔 Alerts on the site. 🌐 = not on the phone yet: they see it on the site only.</p></div>
      <div class="fld"><label>Quick start</label><div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="b b2 nt-tpl" type="button" data-t="live">🔴 Class starting now</button>
        <button class="b b2 nt-tpl" type="button" data-t="cancel">❌ Class cancelled</button>
        <button class="b b2 nt-tpl" type="button" data-t="rec">▶ New recording</button>
        <button class="b b2 nt-tpl" type="button" data-t="paper">📄 Paper reminder</button>
        <button class="b b2 nt-tpl" type="button" data-t="marks">✦ Marks are out</button></div></div>
      <div class="fld"><label>Title</label><input id="ntTitle" maxlength="80" placeholder="e.g. Extra class on Sunday"></div>
      <div class="fld"><label>Message (English or Sinhala)</label><textarea id="ntMsg" rows="4" maxlength="1000" placeholder="What do the students need to know?"></textarea></div>
      <div class="fld"><label>Link when they tap it (optional)</label><input id="ntLink" placeholder="Leave empty to open each batch's class page"></div>
      <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center">
        <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="ntHigh" style="width:auto"> Important (louder)</label>
        <label style="display:inline-flex;gap:6px;align-items:center"><input type="checkbox" id="ntBoard" checked style="width:auto"> Also put it on the notice board</label>
        <label style="display:inline-flex;gap:6px;align-items:center">Send at <input type="datetime-local" id="ntAt" style="width:auto"></label></div>
      <p class="hint">Leave <b>Send at</b> empty to send now. A set time can be up to 3 days ahead.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="b b1" id="ntSend" type="button">Send</button><button class="b b2" id="ntSelf" type="button">Preview on my phone first</button></div>
      <div id="ntSendMsg" style="font-size:14px;margin-top:10px"></div>
    </div>

    <div class="card"><h2>📝 Marks</h2>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="nmOn" ${c.marks.on ? 'checked' : ''} style="width:auto"> Tell the student when I give a mark (Weekly marks and the answer-sheet list)</label>
      <label style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="nmShow" ${c.marks.show ? 'checked' : ''} style="width:auto"> Show the mark itself in the notification (off: "your paper is marked — tap to see")</label>
      <p class="hint">Only students who turned on <b>My marks</b> get these. Their name is never in the message.</p>
    </div>

    <div class="card"><h2>⏰ Reminders before class</h2>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="nrOn" ${c.remind.on ? 'checked' : ''} style="width:auto"> Send a reminder before every class</label>
      <div class="fld" style="margin-top:10px"><label>How long before</label><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input id="nrB1" type="number" min="0" max="1440" value="${(c.remind.before || [])[0] ?? 60}" style="width:90px"> minutes and
        <input id="nrB2" type="number" min="0" max="1440" value="${(c.remind.before || [])[1] ?? 10}" style="width:90px"> minutes <span class="hint">(0 = not used)</span></div></div>
      <div id="nrList">${(c.remind.classes || []).map(clsRow).join('')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="b b2" id="nrAdd" type="button">+ Add a class day</button><button class="b b1" id="nmSave" type="button">Save notification settings</button></div>
      <p class="hint">EICT app reminders use Sri Lanka time and run automatically after sync. For legacy devices, ntfy holds a message for at most 3 days, so reminders are booked about 2½ days ahead each time Admin is open —
        open Admin at least every two days. A reminder already booked cannot be called back: if a class is cancelled, send <b>❌ Class cancelled</b>.</p>
      <div id="nrMsg" style="font-size:14px"></div>
    </div>

    <div class="card"><h2>Sent lately</h2>${logs.length ? logs.map(x => `<div class="item" style="padding:8px 12px;font-size:14px">
        <b>${esc(x.kind)}</b> · ${esc(x.kind === 'mark' || x.kind === 'mark-undo' ? x.code + ' week ' + (x.week + 1) : x.kind === 'reminder' ? aud(x.batch + '.' + (x.to || 'live')) + ' · goes out ' + fmt(x.at) + ' (' + x.mins + ' min before class)' : (x.title || '') + ' → ' + (x.to ? x.to.map(aud) : (x.batches || [])).join(', '))}
        ${x.ok === false ? `<span style="color:var(--signal)"> — not sent: ${esc(x.why || '')}</span>` : ''}
        <span class="hint"> · ${x.sentAt && x.sentAt.toDate ? esc(x.sentAt.toDate().toLocaleString('en-GB')) : ''}</span></div>`).join('') : '<p class="hint">Nothing sent yet.</p>'}</div>`;

    const $ = s => box.querySelector(s);
    const TPL = {
      live: ['🔴 Class is starting now', 'Join now — tap to open the class page.', true],
      cancel: ['❌ Today\'s class is cancelled', 'Sorry, today\'s class will not be held. The new date will be announced soon.', true],
      rec: ['▶ New recording is up', 'The recording of the last class is ready on the class page.', false],
      paper: ['📄 Paper reminder', 'Please upload this week\'s paper before the deadline.', false],
      marks: ['✦ Marks are out', 'This week\'s marks are on your study plan. Tap to see.', false] };
    box.querySelectorAll('.nt-tpl').forEach(b => b.onclick = () => { const t = TPL[b.dataset.t]; $('#ntTitle').value = t[0]; $('#ntMsg').value = t[1]; $('#ntHigh').checked = t[2]; });
    /* ticking All for a medium covers its Live and Private */
    const syncTo = () => box.querySelectorAll('.nt-to').forEach(r => { const all = r.querySelector('[data-g="all"]').checked;
      r.querySelectorAll('[data-g="live"],[data-g="solo"]').forEach(x => { x.disabled = all; if (all) x.checked = true; }); });
    $('#ntTo').onchange = e => { const x = e.target; if (x.dataset.g === 'all' && !x.checked) x.closest('.nt-to').querySelectorAll('[data-g]').forEach(y => (y.checked = false)); syncTo(); };
    /* one by one: search, count, clear */
    const uPicked = () => [...box.querySelectorAll('#ntU .nt-u:checked')].map(x => x.value);
    const uCount = () => { const n = uPicked().length; $('#ntUN').textContent = n ? n + ' student' + (n > 1 ? 's' : '') + ' chosen' : 'None chosen'; };
    $('#ntU').onchange = uCount;
    $('#ntQ').oninput = () => { const q = $('#ntQ').value.trim().toLowerCase();
      box.querySelectorAll('#ntU .nt-ur').forEach(r => { r.style.display = !q || r.dataset.q.includes(q) ? '' : 'none'; }); };
    $('#ntUClear').onclick = () => { box.querySelectorAll('#ntU .nt-u').forEach(x => (x.checked = false)); uCount(); };
    const say = (el, t, bad) => { $(el).innerHTML = `<b style="color:${bad ? 'var(--signal)' : 'var(--live)'}">${t}</b>`; };

    async function send(selfOnly) {
      const to = norm([...box.querySelectorAll('#ntTo input:checked')].map(x => x.value)), ids = uPicked();
      const who = [...to.map(aud), ...(ids.length > 6 ? ids.slice(0, 5).map(u => NAMES[u]).concat(['and ' + (ids.length - 5) + ' more']) : ids.map(u => NAMES[u]))].join(', ');
      const title = $('#ntTitle').value.trim(), msg = $('#ntMsg').value.trim(), link = $('#ntLink').value.trim();
      if (!title || !msg) return say('#ntSendMsg', 'Write a title and a message.', true);
      if (!selfOnly && !to.length && !ids.length) return say('#ntSendMsg', 'Tick a group (Live, Private or All) or choose students.', true);
      let delay = '', at = $('#ntAt').value;
      if (at && !selfOnly) { const t = slTime(+at.slice(0, 4), +at.slice(5, 7) - 1, +at.slice(8, 10), at.slice(11, 16));
        if (t < Date.now() + 30000) return say('#ntSendMsg', 'That time has already passed.', true);
        if (t > Date.now() + 3 * 86400000 - 60000) return say('#ntSendMsg', 'ntfy can hold a message for at most 3 days. Pick an earlier time.', true);
        delay = String(Math.round(t / 1000)); at = t; } else at = 0;
      if (!selfOnly && !confirm(`Send "${title}" to ${who}${at ? ' at ' + fmt(at) : ' now'}?`)) return;
      const btn = selfOnly ? $('#ntSelf') : $('#ntSend'); btn.disabled = true;
      try {
        let pushWarning='';
        if(!selfOnly)try{ await direct('notice',{to:[...to,...ids.map(u=>'u:'+u)],title,message:msg,at}); }
        catch{ pushWarning=' EICT app delivery failed. Check teacher email verification and connection.'; }
        const tgs = selfOnly ? [{ topic: await topic('_sir'), batch: (to[0] || 'AL-27').split('.')[0] }] : await targets(to);
        const noPhone = [];
        if (!selfOnly) for (const u of ids) { const x = STUDS.find(y => y.uid === u); if (!x) continue;
          if (x.topic) { if (!tgs.some(t => t.topic === x.topic)) tgs.push({ topic: x.topic, batch: x.batch || 'AL-27' }); } else noPhone.push(x.name); }
        const res = [];
        for (const t of tgs) res.push(await publish({ topic: t.topic, title: 'EICT · ' + title, message: msg, tags: ['loudspeaker'],
          priority: $('#ntHigh').checked ? 5 : 3, click: link || site(B(t.batch).page), delay }));
        const bad = res.filter(r => !r.ok);
        if (selfOnly) { say('#ntSendMsg', bad.length ? 'Not sent: ' + esc(bad[0].why) : 'Preview sent to your own topic. Students did not get it.', bad.length); return; }
        /* "to" picks the groups; "batches" (for pages from before groups) lists only the batches sent to All */
        const all = [...to, ...ids.map(u => 'u:' + u)];
        /* chosen students always get the notice-board copy: it is how those without the phone app see it */
        if (!bad.length && ($('#ntBoard').checked || ids.length)) await F.addDoc(F.collection(FB.db, 'notices'), { title, msg, link: link || '', to: $('#ntBoard').checked ? all : ids.map(u => 'u:' + u), batches: $('#ntBoard').checked ? to.filter(k => k.endsWith('.all')).map(k => k.split('.')[0]) : [], at: at ? new Date(at) : F.serverTimestamp(), by: 'sir' });
        await log(null, { kind: 'notice', title, to: all, batches: [...new Set(to.map(k => k.split('.')[0]))], at: at || null, ok: !bad.length, why: bad.length ? bad[0].why : '' });
        if (bad.length) say('#ntSendMsg', 'Some did not go: ' + esc(bad[0].why), true);
        else { say('#ntSendMsg', (at ? 'Booked for ' + fmt(at) : 'Sent') + ' ✓ to ' + esc(who) + '.' + (noPhone.length ? ' <span style="font-weight:400">(' + esc(noPhone.join(', ')) + ': no legacy ntfy topic, EICT push is separate)</span>' : ''));
          $('#ntTitle').value = ''; $('#ntMsg').value = ''; $('#ntAt').value = ''; }
        if(pushWarning)$('#ntSendMsg').append(document.createTextNode(pushWarning));
      } catch (e) { say('#ntSendMsg', 'Could not send: ' + esc(e.code || e.message), true); }
      finally { btn.disabled = false; }
    }
    $('#ntSend').onclick = () => send(false);
    $('#ntSelf').onclick = () => send(true);            /* only to sir's own preview topic */
    $('#nrAdd').onclick = () => { $('#nrList').insertAdjacentHTML('beforeend', clsRow({ batch: 'AL-27', to: 'live', day: 6, time: '18:00', label: '' }, Date.now())); };
    $('#nrList').onclick = e => { const x = e.target.closest('.k-x'); if (x) x.closest('.nt-cls').remove(); };
    $('#nmSave').onclick = async () => {
      const classes = [...box.querySelectorAll('.nt-cls')].map(r => ({ batch: r.querySelector('.k-b').value, to: r.querySelector('.k-to').value, day: +r.querySelector('.k-d').value, time: r.querySelector('.k-t').value || '18:00', label: r.querySelector('.k-l').value.trim() }));
      const before = [+$('#nrB1').value || 0, +$('#nrB2').value || 0].filter(x => x > 0 && x <= 1440);
      const v = { marks: { on: $('#nmOn').checked, show: $('#nmShow').checked }, remind: { on: $('#nrOn').checked, before, classes } };
      try { await F.setDoc(F.doc(FB.db, 'site', 'notify'), { ...v, updated: F.serverTimestamp() }); CFG = v;
        let sync=' App schedule synced.';
        try{await direct('schedule',v.remind)}catch{sync=' App sync failed. Verify your teacher email, then save again.'}
        const d = await schedule(true);
        say('#nrMsg', 'Saved.' + sync + (v.remind.on ? (d.length ? ' Booked: ' + d.map(x => esc(aud(x.batch + '.' + x.to)) + ' ' + esc(fmt(x.at))).join(', ') : ' No new reminders in the next 2½ days (already booked, or no class).') : ''));
      } catch (e) { say('#nrMsg', 'Could not save: ' + esc(e.code || e.message), true); }
    };
  }

  window.FB_READY.then(f=>{if(f?.auth)import('/app/push.js').then(m=>m.watchAccount(f.auth))});
  window.EICT_NOTIFY = { mark, undo, birthday, schedule, render, publish };
  /* book the coming reminders once sir is signed in */
  (async () => { const fb = await window.FB_READY; if (fb && fb.auth) fb.auth.onAuthStateChanged(u => { if (u) setTimeout(() => schedule().catch(() => {}), 4000); }); })();
})();

import('/app/updates.js').catch(()=>{});
