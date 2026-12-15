/* ============================================================
   EICT — birthday wishes for students.

   EICT_BDAY.check({ profile, save }) runs when a student opens their
   class page. On their birthday — or the first day they come in after
   it, up to 45 days late — it shows a "Happy birthday" card, lets
   flowers fall down the page and, if the browser allows, a system
   notification. save(year) remembers that this year's wish was seen
   (students/{uid}.bdaySeen), so it shows once a year on every device.
   On the birthday itself a few flowers still fall on later visits.
   ============================================================ */
(function () {
  const WINDOW_DAYS = 45;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* is today the birthday, or within WINDOW_DAYS after it? 29 Feb counts as 28 Feb in other years */
  function when(b, now) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b || '')) return null;
    const mm = +b.slice(5, 7) - 1, dd = +b.slice(8, 10), born = +b.slice(0, 4);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (const y of [now.getFullYear(), now.getFullYear() - 1]) {
      let d = new Date(y, mm, dd); if (d.getMonth() !== mm) d = new Date(y, mm + 1, 0);
      const late = Math.round((today - d) / 864e5);
      if (late >= 0 && late <= WINDOW_DAYS) { const age = y - born; return { year: y, late, age: age > 8 && age < 60 ? age : 0 }; }
    }
    return null;
  }

  /* flowers falling down the page */
  function flowers(ms, many) {
    if (document.getElementById('bdayFlowers')) return;
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = document.createElement('canvas'); c.id = 'bdayFlowers';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000';
    document.body.appendChild(c);
    const x = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; };
    size(); addEventListener('resize', size);
    const kinds = ['🌸', '🌼', '🌺', '🌷', '💮', '🎉', '🎈', '✨'];
    const n = calm ? 14 : many ? 70 : 26, P = [];
    const spawn = top => ({ k: kinds[Math.random() * kinds.length | 0], x: Math.random() * innerWidth, y: top ? -40 - Math.random() * innerHeight : Math.random() * -60,
      s: 18 + Math.random() * 18, vy: (calm ? 0.4 : 0.9) + Math.random() * 1.3, vx: (Math.random() - .5) * .6, r: Math.random() * 6.3, vr: (Math.random() - .5) * .05, w: Math.random() * 6.3 });
    for (let i = 0; i < n; i++) P.push(spawn(true));
    const t0 = performance.now();
    (function frame(t) {
      const left = ms - (t - t0);
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight);
      x.globalAlpha = Math.max(0, Math.min(1, left / 1500));
      for (const p of P) {
        p.y += p.vy; p.w += .03; p.x += p.vx + Math.sin(p.w) * .6; p.r += p.vr;
        if (p.y > innerHeight + 40 && left > 2500) Object.assign(p, spawn(false));
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.font = p.s + 'px serif'; x.textAlign = 'center'; x.fillText(p.k, 0, 0); x.restore();
      }
      if (left > 0) requestAnimationFrame(frame); else { removeEventListener('resize', size); c.remove(); }
    })(t0);
  }

  function card(name, w) {
    if (document.getElementById('bdayCard')) return;
    const first = String(name || '').trim().split(/\s+/)[0] || 'friend';
    const o = document.createElement('div'); o.id = 'bdayCard';
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'bdayT');
    o.style.cssText = 'position:fixed;inset:0;z-index:2147482999;display:grid;place-items:center;padding:20px;background:rgba(6,10,22,.62);backdrop-filter:blur(4px)';
    o.innerHTML = `<div style="width:min(420px,100%);border-radius:22px;padding:28px 24px 22px;text-align:center;
        background:linear-gradient(160deg,#fff7fb,#fff2e6);color:#2a1630;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);
        font-family:'IBM Plex Sans',system-ui,sans-serif;animation:bdayPop .5s cubic-bezier(.2,1.4,.4,1)">
      <div style="font-size:64px;line-height:1">🎂</div>
      <h2 id="bdayT" style="font-family:'Chakra Petch',system-ui,sans-serif;font-size:26px;margin:12px 0 6px;color:#c2185b">
        Happy birthday, ${esc(first)}!</h2>
      <p style="margin:0 0 6px;font-size:16px;line-height:1.55">${w.late ? 'A little late, but from the heart — ' : ''}wishing you a wonderful year${w.age ? ' as you turn <b>' + w.age + '</b>' : ''},
        full of happiness, good health and great results. 🌸</p>
      <p style="margin:0 0 18px;font-size:14px;color:#7a4b6a">— Sir and everyone at EICT 💐</p>
      <button type="button" id="bdayOk" style="font:inherit;font-weight:600;font-size:16px;border:0;border-radius:12px;padding:13px 22px;
        background:#c2185b;color:#fff;cursor:pointer;width:100%">Thank you, sir! 🎉</button></div>`;
    const st = document.createElement('style');
    st.textContent = '@keyframes bdayPop{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}';
    o.appendChild(st);
    document.body.appendChild(o);
    const close = () => { o.remove(); removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    o.querySelector('#bdayOk').onclick = close;
    o.addEventListener('click', e => { if (e.target === o) close(); });
    addEventListener('keydown', key);
    setTimeout(() => { const b = o.querySelector('#bdayOk'); if (b) b.focus(); }, 60);
  }

  function notify(name) {
    try {
      if ('Notification' in window && Notification.permission === 'granted')
        new Notification('🎂 Happy birthday' + (name ? ', ' + String(name).split(' ')[0] : '') + '!',
          { body: 'Wishing you a wonderful year — from sir and everyone at EICT.', icon: 'icon-192.png', tag: 'eict-bday' });
    } catch (e) {}
  }

  async function check(o) {
    try {
      const p = (o && o.profile) || {}, w = when(p.birthday, new Date());
      if (!w) return false;
      let seen = +p.bdaySeen === w.year;
      try { if (localStorage.getItem('eict.bday') === String(w.year) + ':' + (p.code || '')) seen = true; } catch (e) {}
      if (seen) { if (w.late === 0) flowers(7000, false); return false; }
      card(p.name, w); flowers(12000, true); notify(p.name);
      try { localStorage.setItem('eict.bday', String(w.year) + ':' + (p.code || '')); } catch (e) {}
      if (o.save) { try { await o.save(w.year); p.bdaySeen = w.year; } catch (e) {} }
      return true;
    } catch (e) { return false; }
  }

  window.EICT_BDAY = { check, when, flowers };
})();
