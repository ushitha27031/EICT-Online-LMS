/* ============================================================
   EICT — notifications for students, through the free ntfy app.

   A 🔔 button next to "Sign out" opens a small window where the
   student turns notifications on:
     • My marks — a private topic only this student knows. Sir's
       dashboard sends "your paper is marked" here.
     • Class news — one topic per group: the batch (English /
       Sinhala medium) and the class type (Live, Private one to one,
       Recorded). Sir's announcements and class reminders for that
       group come here.
   The topic names live in Firestore (never in this file), so only
   the student, and students of that group, can see them.

   The same window shows sir's latest notices (the official copy),
   so a student without the app still sees them here.
   ============================================================ */
(function () {
  const SDK = 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
  const NTFY = (window.EICT_NTFY_SERVER || 'https://ntfy.sh').replace(/\/$/, '');
  const HOST = NTFY.replace(/^https?:\/\//, '');
  const BATCH_NAMES = { 'AL-27': '2027 A/L · English medium', 'AL-27-SI': '2027 A/L · Sinhala medium', 'AL-28': '2028 A/L' };
  const PLAY = 'https://play.google.com/store/apps/details?id=io.heckel.ntfy';
  const APPSTORE = 'https://apps.apple.com/app/ntfy/id1625396347';
  const GROUP_NAMES = { live: 'Live class', solo: 'Private (one to one)', rec: 'Recorded class', other: '' };
  const grpOf = track => (['live', 'solo', 'rec'].includes(track) ? track : 'other');
  let F = null, FB = null, ME = null, ST = { mine: null, batch: null, old: null, notices: [] }, btn = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const newTopic = () => { const a = new Uint8Array(20), abc = 'abcdefghijklmnopqrstuvwxyz0123456789'; crypto.getRandomValues(a); return 'eict-' + Array.from(a, x => abc[x % 36]).join(''); };
  const when = t => { const d = t && t.toDate ? t.toDate() : new Date(t); return isNaN(d) ? '' : d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); };

  function css() {
    const s = document.createElement('style'); s.id = 'eal-css';
    s.textContent = `
.eal-btn{position:relative}.eal-btn .eal-dot{position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#ef4444;box-shadow:0 0 0 2px rgba(0,0,0,.35)}
.eal-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(3,6,14,.62);display:flex;align-items:flex-end;justify-content:center;padding:12px;backdrop-filter:blur(3px)}
@media (min-width:640px){.eal-ov{align-items:center}}
.eal{width:min(560px,100%);max-height:calc(100vh - 24px);overflow:auto;background:#0f1628;color:#e9eef9;border:1px solid rgba(150,170,220,.28);border-radius:18px;padding:18px 18px 16px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.5)}
.eal h3{margin:0 0 4px;font-size:19px}.eal p{margin:6px 0}.eal small,.eal .m{color:#9fb0cf}
.eal .x{float:right;background:none;border:0;color:#9fb0cf;font-size:26px;line-height:1;cursor:pointer;margin:-6px -6px 0 0}
.eal .st{margin:14px 0 0;padding:12px;border:1px solid rgba(150,170,220,.2);border-radius:14px;background:rgba(255,255,255,.03)}
.eal .st>b{display:block;margin-bottom:6px}.eal .n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#2563eb;color:#fff;font-size:12.5px;margin-right:6px}
.eal .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}
.eal a.b,.eal button.b{display:inline-flex;align-items:center;gap:6px;padding:9px 13px;border-radius:11px;border:1px solid rgba(150,170,220,.3);background:#18223b;color:#e9eef9;font:600 14px system-ui,sans-serif;text-decoration:none;cursor:pointer}
.eal .b.p{background:#2563eb;border-color:#2563eb;color:#fff}.eal .b:disabled{opacity:.55;cursor:default}
.eal code{font:13px ui-monospace,monospace;background:#0a0f1c;border:1px solid rgba(150,170,220,.2);padding:3px 7px;border-radius:7px;word-break:break-all;user-select:all}
.eal .tp{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:12px;background:#0b1222;margin-top:8px}
.eal .ok{color:#4ade80}.eal .bad{color:#f87171}
.eal .nt{border-top:1px solid rgba(150,170,220,.16);padding:9px 0}.eal .nt:first-of-type{border-top:0}.eal .nt b{display:block}
.eal .nt span{white-space:pre-wrap}`;
    document.head.appendChild(s);
  }

  async function start() {
    FB = await window.FB_READY; if (!FB || !FB.auth) return;
    try { F = await import(SDK); } catch (e) { return; }
    FB.auth.onAuthStateChanged(async u => {
      if (!u) { if (btn) btn.remove(); btn = null; ME = null; return; }
      try {
        const s = await F.getDoc(F.doc(FB.db, 'students', u.uid));
        const d = s.exists() ? s.data() : null;
        if (!d || !d.code || !d.batch) return;                       /* not a student of a batch yet */
        ME = { uid: u.uid, code: d.code, batch: d.batch, grp: grpOf(d.track), name: d.name || '' };
      } catch (e) { return; }
      await load(); mount();
    });
  }

  async function load() {
    const [a, b, n, o] = await Promise.allSettled([
      F.getDoc(F.doc(FB.db, 'alerts', ME.uid)),
      F.getDoc(F.doc(FB.db, 'alertTopics', ME.batch + '.' + ME.grp)),   /* my group's topic, e.g. AL-27.live */
      F.getDocs(F.query(F.collection(FB.db, 'notices'), F.orderBy('at', 'desc'), F.limit(40))),     /* one-field order: no index to build */
      F.getDoc(F.doc(FB.db, 'alertTopics', ME.batch))                    /* the old one-per-batch topic, if any */
    ]);
    const mine = v => v.to ? v.to.includes(ME.batch + '.all') || v.to.includes(ME.batch + '.' + ME.grp) || v.to.includes('u:' + ME.uid) : (v.batches || []).includes(ME.batch);
    ST.mine = a.status === 'fulfilled' && a.value.exists() ? a.value.data() : null;
    ST.batch = b.status === 'fulfilled' && b.value.exists() ? b.value.data().topic : null;
    ST.old = o.status === 'fulfilled' && o.value.exists() ? o.value.data().topic : null;
    ST.notices = []; if (n.status === 'fulfilled') n.value.forEach(x => { const v = x.data(); const t = v.at && v.at.toMillis ? v.at.toMillis() : 0; if (mine(v) && t <= Date.now() + 60000 && ST.notices.length < 8) ST.notices.push(v); });
  }

  function mount() {
    if (btn) { dot(); return; }
    const out = document.getElementById('outBtn'); if (!out || !out.parentNode) return;
    if (!document.getElementById('eal-css')) css();
    btn = document.createElement('button'); btn.type = 'button';
    btn.className = out.className + ' eal-btn'; btn.id = 'ealBtn';
    btn.innerHTML = '🔔 <span>Alerts</span>'; btn.title = 'Get notifications on your phone';
    btn.onclick = open; out.parentNode.insertBefore(btn, out); dot();
  }
  function dot() { if (!btn) return; const has = btn.querySelector('.eal-dot'); if (!ST.mine && !has) btn.insertAdjacentHTML('beforeend', '<i class="eal-dot"></i>'); if (ST.mine && has) has.remove(); }

  function topicBox(topic, label, sub) {
    return `<div class="tp"><b>${label}</b><small>${sub}</small><code>${esc(topic)}</code>
      <div class="row"><a class="b p" href="ntfy://${HOST}/${esc(topic)}">Open in the ntfy app</a>
      <button class="b" type="button" data-copy="${esc(topic)}">Copy the name</button>
      <a class="b" href="${NTFY}/${esc(topic)}" target="_blank" rel="noopener">Open in the browser</a></div></div>`;
  }

  function open() {
    const old = document.querySelector('.eal-ov'); if (old) old.remove();
    const bn = (BATCH_NAMES[ME.batch] || ME.batch) + (GROUP_NAMES[ME.grp] ? ' · ' + GROUP_NAMES[ME.grp] : '');
    const ov = document.createElement('div'); ov.className = 'eal-ov';
    ov.innerHTML = `<div class="eal" role="dialog" aria-modal="true" aria-label="Notifications">
      <button class="x" type="button" data-x aria-label="Close">×</button>
      <h3>🔔 Notifications on your phone</h3>
      <p class="m">Open EICT Student and enable notifications for marks, reminders and notices.</p>
      <a class="b p" href="/app/">Manage EICT notifications</a>
      <details><summary>Legacy ntfy settings (optional)</summary>
      <div class="st"><b><span class="n">1</span>Install ntfy (free)</b>
        <div class="row"><a class="b" href="${PLAY}" target="_blank" rel="noopener">▶ Android — Google Play</a>
        <a class="b" href="${APPSTORE}" target="_blank" rel="noopener"> iPhone — App Store</a></div></div>
      <div class="st"><b><span class="n">2</span>Add your two topics</b>
        <small>Tap <b>Open in the ntfy app</b> → <b>Subscribe</b>. If nothing opens: copy the name, open ntfy, tap <b>+</b>, paste it, tap <b>Subscribe</b>.</small>
        <div class="eal-mine"></div>
        ${ST.batch ? topicBox(ST.batch, '📢 Class news — ' + esc(bn), 'Sir\'s announcements and class reminders for your group.')
                   : '<div class="tp"><b>📢 Class news</b><small>Sir has not switched on class news for your group yet. Check again later.</small></div>'}
        ${ST.batch && ST.old && ST.old !== ST.batch ? `<small style="display:block;margin-top:8px">Added an older Class news topic before (<code>${esc(ST.old)}</code>)? Unsubscribe it in ntfy and keep the one above — otherwise some messages come twice.</small>` : ''}
        <small style="display:block;margin-top:6px">If sir moves you to another class type, open this window again: your Class news topic changes.</small>
      </div>
      <div class="st"><b><span class="n">3</span>Check it works</b>
        <div class="row"><button class="b" type="button" data-test ${ST.mine ? '' : 'disabled'}>Send me a test</button><span class="eal-msg m"></span></div></div>
      </details><div class="st"><b>📌 Latest from sir</b>
        ${ST.notices.length ? ST.notices.map(x => `<div class="nt"><b>${esc(x.title)}</b><span>${esc(x.msg)}</span>
            ${x.link ? `<div><a href="${esc(x.link)}" style="color:#93c5fd">Open</a></div>` : ''}<small>${when(x.at)}</small></div>`).join('')
          : '<small>No notices yet.</small>'}</div>
      <p><small>Keep your topic names to yourself — anyone who has the name can read those messages.</small></p></div>`;
    document.body.appendChild(ov);
    const $ = s => ov.querySelector(s);
    const msg = (t, k) => { $('.eal-msg').className = 'eal-msg ' + (k || 'm'); $('.eal-msg').textContent = t; };
    function drawMine() {
      $('.eal-mine').innerHTML = ST.mine
        ? topicBox(ST.mine.topic, '📝 Just for me — only you', 'Your marks, and messages sir sends only to you.') +
          '<div class="row"><button class="b" type="button" data-off>Stop my marks notifications</button></div>'
        : `<div class="tp"><b>📝 Just for me — only you</b><small>A private topic just for you: your marks, and messages sir sends only to you.</small>
            <div class="row"><button class="b p" type="button" data-on>Turn on my notifications</button></div></div>`;
      $('[data-test]').disabled = !ST.mine;
    }
    drawMine();
    ov.addEventListener('click', async e => {
      const t = e.target;
      if (t === ov || t.closest('[data-x]')) { ov.remove(); return; }
      const c = t.closest('[data-copy]');
      if (c) { try { await navigator.clipboard.writeText(c.dataset.copy); c.textContent = 'Copied ✓'; } catch (er) { c.textContent = 'Select the name above'; } setTimeout(() => (c.textContent = 'Copy the name'), 1800); return; }
      if (t.closest('[data-on]')) {
        t.disabled = true;
        const rec = { uid: ME.uid, code: ME.code, batch: ME.batch, topic: newTopic(), at: F.serverTimestamp() };
        try { await F.setDoc(F.doc(FB.db, 'alerts', ME.uid), rec); ST.mine = rec; drawMine(); dot(); msg('Done. Now add it in the ntfy app.', 'ok'); }
        catch (er) { t.disabled = false; msg('Could not turn it on: ' + (er.code || er.message), 'bad'); }
        return;
      }
      if (t.closest('[data-off]')) {
        if (!confirm('Stop getting your marks on the phone?')) return;
        try { await F.deleteDoc(F.doc(FB.db, 'alerts', ME.uid)); ST.mine = null; drawMine(); dot(); msg('Stopped. You can turn it on again any time.'); }
        catch (er) { msg('Could not stop it: ' + (er.code || er.message), 'bad'); }
        return;
      }
      if (t.closest('[data-test]') && ST.mine) {
        t.disabled = true; msg('Sending…');
        const body = JSON.stringify({ topic: ST.mine.topic, title: 'EICT ✅ It works!', message: 'You will get your marks here, ' + (ME.name.split(' ')[0] || 'student') + '.', tags: ['tada'] });
        try { const r = await fetch(NTFY + '/', { method: 'POST', body }); msg(r.ok ? 'Sent. It should pop up on your phone in a few seconds.' : 'ntfy did not take it (' + r.status + '). Try again in a minute.', r.ok ? 'ok' : 'bad'); }
        catch (er) { msg('Sent. If nothing pops up, check the topic in the app.', 'ok'); }
        setTimeout(() => (t.disabled = false), 4000);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

import('/app/updates.js').catch(()=>{});
