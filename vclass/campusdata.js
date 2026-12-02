/* ============================================================
   EICT Virtual Academy — the campus's data.
   Everything here is READ from what the rest of the site already
   keeps; the campus writes nothing, so no new database rules:
     students/{uid}        my name, number and class (my own only)
     site/roadmap(Sin)     the weekly study plan
     journey/{code}        my ticks, Power-Ups, coins spent
     marks/{code}          weekly marks (everyone's — the Hall of Fame)
     questWeeks/…          the Weekly MCQ islands
     cp/…                  checkpoint papers and my sitting
   ============================================================ */
const G = 'https://www.gstatic.com/firebasejs/11.0.2/firebase-';
let F = null, db = null;
export async function initData(app) {
  if (db) return;
  F = await import(G + 'firestore.js');
  db = F.getFirestore(app);
  const e = window.VC_EMU;
  if (e && e.fs) { try { F.connectFirestoreEmulator(db, e.fs.host, e.fs.port); } catch (x) {} }
}
const ms = v => (v && v.toMillis ? v.toMillis() : v && v.seconds != null ? v.seconds * 1e3 : +new Date(v) || 0);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FAR = Date.UTC(2099, 0, 1);
export const RANKS = [[0, 'Recruit'], [700, 'Scout'], [2000, 'Ranger'], [4000, 'Elite'], [6000, 'Commander'], [8000, 'Legend']];
const coinsFor = m => (m >= 90 ? 100 : m >= 80 ? 75 : m >= 75 ? 60 : m >= 65 ? 48 : m >= 50 ? 36 : m >= 35 ? 24 : 12);
export const shortName = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p[1][0] + '.' : p[0] || 'Student'; };
const sin = batch => /-SI$/i.test(batch || '');
export const links = batch => ({ plan: sin(batch) ? '../JourneySin.html' : '../Journey.html', quest: '../quest/index.html', cp: '../cp/index.html' });

/* ---------------- me ---------------- */
export async function loadMe(uid) {
  try { const d = await F.getDoc(F.doc(db, 'students', uid)); if (d.exists()) { const v = d.data(); return { name: v.name || '', code: v.code || v.studentNo || '', batch: v.batch || '' }; } } catch (e) {}
  return { name: '', code: '', batch: '' };
}

/* ---------------- the study plan's weeks ---------------- */
const roadCache = {};
export async function loadRoad(batch) {
  const id = sin(batch) ? 'roadmapSin' : 'roadmap';
  if (!roadCache[id]) roadCache[id] = (async () => { try { const d = await F.getDoc(F.doc(db, 'site', id)); return d.exists() && d.data().json ? JSON.parse(d.data().json).weeks || [] : []; } catch (e) { return []; } })();
  return roadCache[id];
}
export const weekNow = ws => { const t = Date.now(); for (let i = 0; i < ws.length; i++) { const w = ws[i]; if (!w.to || t < new Date(w.to).getTime() + 864e5) return i; } return Math.max(0, ws.length - 1); };

/* ---------------- the Hall of Fame: everyone's weekly marks ---------------- */
export async function loadFame(batch) {
  const [snap, weeks] = await Promise.all([F.getDocs(F.collection(db, 'marks')).catch(() => null), loadRoad(batch)]);
  const rows = [], byWeek = {};
  if (snap) snap.forEach(d => {
    const v = d.data(), wk = v.weeks || {};
    if (batch && v.batch && v.batch !== batch) return;          /* one class, one table */
    const who = { code: v.code || d.id, name: v.name || v.code || d.id };
    const ms_ = [];
    for (const k in wk) {
      const r = wk[k] || {}, m = +r.mark; if (!isFinite(m)) continue;
      ms_.push(m); (byWeek[k] = byWeek[k] || []).push({ ...who, mark: m, onTime: !!r.onTime });
    }
    if (ms_.length) rows.push({ ...who, papers: ms_.length, avg: Math.round(ms_.reduce((a, b) => a + b, 0) / ms_.length), best: Math.max(...ms_) });
  });
  rows.sort((a, b) => b.avg - a.avg || b.papers - a.papers || a.name.localeCompare(b.name));
  const wlist = Object.keys(byWeek).map(Number).sort((a, b) => a - b).map(i => ({
    i, title: (weeks[i] && weeks[i].title) || 'Week ' + (i + 1),
    top: byWeek[i].sort((a, b) => b.mark - a.mark || b.onTime - a.onTime || a.name.localeCompare(b.name)).slice(0, 3),
  }));
  return { board: rows, weeks: wlist, last: wlist[wlist.length - 1] || null, king: rows[0] || null };
}

/* ---------------- my programmes ---------------- */
let puReady = null;
function loadPU() {      /* the Power-Up's coin sums live in the site's powerup.js; the bank itself is not loaded */
  if (window.EICT_PU) return Promise.resolve(window.EICT_PU);
  if (!puReady) puReady = new Promise(res => { const s = document.createElement('script'); s.src = '../powerup.js'; s.onload = () => res(window.EICT_PU || null); s.onerror = () => res(null); document.head.appendChild(s); });
  return puReady;
}
export async function loadProgrammes(uid, me) {
  const out = { me, weeks: [], cur: 0, marks: {}, journey: {}, quests: [], cps: [], coins: null, rank: null, next: null };
  out.weeks = await loadRoad(me.batch); out.cur = weekNow(out.weeks);
  const jobs = [];
  if (me.code) {
    jobs.push(F.getDoc(F.doc(db, 'marks', me.code)).then(d => { if (d.exists()) { const v = d.data(); out.marks = v.weeks || {}; out.cpMarks = v.cp || {}; out.bonus = +v.bonus || 0; } }).catch(() => {}));
    jobs.push(F.getDoc(F.doc(db, 'journey', me.code)).then(d => { if (d.exists()) out.journey = d.data(); }).catch(() => {}));
  }
  jobs.push(F.getDocs(F.collection(db, 'questWeeks')).then(async s => {
    const forMe = w => (w.batches || []).includes(me.batch) || (w.extra || []).includes(uid);
    const L = s.docs.map(d => ({ id: d.id, ...d.data() })).filter(w => forMe(w) && ms(w.openAt) < FAR).sort((a, b) => ms(a.openAt) - ms(b.openAt));
    await Promise.all(L.map(async w => { try { const a = await F.getDoc(F.doc(db, 'questWeeks', w.id, 'attempts', uid)); if (a.exists()) w.att = a.data(); } catch (e) {} }));
    out.quests = L;
  }).catch(() => {}));
  jobs.push(F.getDocs(F.collection(db, 'cp')).then(async s => {
    const L = []; s.forEach(d => { const v = d.data(); if (v.stage !== 'draft' && ((v.batches || []).includes(me.batch) || (v.extra || []).includes(uid))) L.push({ id: d.id, ...v }); });
    L.sort((a, b) => (a.n || 0) - (b.n || 0));
    await Promise.all(L.map(async c => { try { const a = await F.getDoc(F.doc(db, 'cp', c.id, 'assign', uid)); if (a.exists()) c.mine = a.data(); } catch (e) {} }));
    out.cps = L;
  }).catch(() => {}));
  await Promise.all(jobs);
  /* coins and rank, worked out the same way as Mission Control */
  const PU = await loadPU(), j = out.journey;
  let c = (j.done || []).length * 5;
  if (PU && j.pu) { try { c += PU.coins(j.pu).total || 0; } catch (e) {} }
  for (const k in out.marks) { const r = out.marks[k]; c += coinsFor(+r.mark || 0); if (r.onTime) c += 25; }
  c += out.bonus || 0;
  for (const k in (out.cpMarks || {})) c += Math.max(0, +out.cpMarks[k].coins || 0);
  out.earned = c; out.coins = c - (+j.spent || 0);
  out.rank = [...RANKS].reverse().find(r => c >= r[0]); out.next = RANKS.find(r => c < r[0]) || null;
  return out;
}

/* ---------------- the panels (what opens at each station) ---------------- */
const when = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const dshort = s => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
export function left(t) {
  let s = Math.max(0, Math.round((t - Date.now()) / 1000)); const d = Math.floor(s / 86400); s %= 86400; const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}
const btn = (href, t, k = 'primary') => `<a class="btn ${k}" href="${esc(href)}" target="_blank" rel="noopener">${t}</a>`;

export function panel(id, P, FM) {
  const L = links(P && P.me && P.me.batch);
  if (id === 'plan') {
    const ws = P.weeks || [];
    if (!ws.length) return `<h2>📅 Study plan</h2><p class="muted">Sir hasn't posted the missions yet.</p>`;
    const i = P.cur, w = ws[i] || {}, m = P.marks[i];
    const lnk = (arr, ic) => (arr || []).map(x => `<a class="c-lnk" href="${esc(x.url)}" target="_blank" rel="noopener"><i>${ic}</i>${esc(x.label || x.url)}</a>`).join('');
    return `<h2>📅 Study plan</h2>
      <div class="c-hero"><span class="k">This week · Mission ${String(i + 1).padStart(2, '0')}${w.from ? ' · ' + dshort(w.from) + ' – ' + dshort(w.to) : ''}</span>
        <b>${esc(w.title || 'Week ' + (i + 1))}</b><span class="muted">${esc(w.unit || '')}</span>
        ${w.brief ? `<p>${esc(w.brief)}</p>` : ''}${m ? `<span class="c-pill ok">Marked: ${esc(m.mark)}%</span>` : w.paper && w.paper.due ? `<span class="c-pill">Weekend paper due ${esc(dshort(w.paper.due))}</span>` : ''}
        <div class="c-links">${lnk(w.materials, '▤')}${lnk(w.videos, '▶')}</div>
        <div class="row-end">${btn(L.plan, 'Open my mission →')}</div></div>
      <h3>All missions</h3><div class="c-weeks">${ws.map((x, k) => { const mk = P.marks[k]; const st = mk ? 'done' : k === i ? 'now' : k < i ? 'past' : 'next';
        return `<div class="c-wk ${st}"><b>${String(k + 1).padStart(2, '0')}</b><span>${esc(x.title || 'Week ' + (k + 1))}</span><em>${mk ? esc(mk.mark) + '%' : st === 'now' ? 'now' : st === 'next' ? (x.from ? dshort(x.from) : '') : '—'}</em></div>`; }).join('')}</div>`;
  }
  if (id === 'quest') {
    const Q = P.quests || [], t = Date.now();
    const st = w => { const a = w.att, open = t >= ms(w.openAt), closed = t > ms(w.closeAt);
      return a && (a.done || t > ms(a.startedAt) + ((+w.minutes || 20) + 2) * 6e4) ? ['done', '✓ Done'] : closed ? ['closed', 'Closed — practice it'] : open ? ['open', a ? 'Carry on now' : 'Open now · closes in ' + left(ms(w.closeAt))] : ['soon', 'Opens ' + when(ms(w.openAt))]; };
    const live = Q.filter(w => st(w)[0] === 'open'), soon = Q.filter(w => st(w)[0] === 'soon');
    return `<h2>🏝️ Weekly MCQ · Island Quest</h2>
      <p class="muted">20 questions, one go each week. Islands open in order — the score counts for the Hall of Fame.</p>
      ${live.length ? `<div class="c-hero live"><span class="k"><i class="dot"></i> Open now</span><b>${esc(live[0].title || live[0].id)}</b><span class="muted">${esc(st(live[0])[1])}</span><div class="row-end">${btn(L.quest, '▶ Play now')}</div></div>`
        : soon.length ? `<div class="c-hero"><span class="k">Next island</span><b>${esc(soon[0].title || soon[0].id)}</b><span class="muted">${esc(st(soon[0])[1])}</span></div>` : `<div class="c-hero"><span class="k">No island open right now</span><b>Practise the closed ones</b><div class="row-end">${btn(L.quest, 'Open Island Quest')}</div></div>`}
      ${Q.length ? `<h3>Your islands</h3><div class="c-weeks">${Q.map(w => { const s = st(w); return `<div class="c-wk ${s[0] === 'done' ? 'done' : s[0] === 'open' ? 'now' : s[0] === 'soon' ? 'next' : 'past'}"><b>🏝</b><span>${esc(w.title || w.id)}</span><em>${esc(s[1])}</em></div>`; }).join('')}</div>` : ''}`;
  }
  if (id === 'power') {
    const ws = P.weeks || [], i = P.cur, pu = (P.journey.pu || {})[i], w = ws[i] || {};
    const done = pu && Array.isArray(pu.ok) && pu.ok.length >= 5, right = done ? pu.ok.filter(Boolean).length : 0;
    const streak = (() => { let n = 0; for (let k = i - (done ? 0 : 1); k >= 0; k--) { const r = (P.journey.pu || {})[k]; if (r && Array.isArray(r.ok) && r.ok.length >= 5) n++; else break; } return n; })();
    const paper = w.paper || {}, sent = (P.journey.sent || {})[i], mk = P.marks[i];
    return `<h2>⚡ Power-Up & weekend paper</h2>
      <div class="c-hero ${done ? '' : 'live'}"><span class="k">⚡ This week's Power-Up · 5 quick MCQs</span><b>${done ? `Done — ${right}/5 right` : 'Not done yet'}</b>
        <span class="muted">+5 each right answer · +15 for 5/5 · streak bonus up to +50${streak ? ` · 🔥 streak ${streak} week${streak > 1 ? 's' : ''}` : ''}</span>
        <div class="row-end">${btn(L.plan, done ? 'See my answers' : '⚡ Do it now')}</div></div>
      ${paper.url ? `<div class="c-hero"><span class="k">📝 Weekend paper</span><b>${esc(paper.title || "This week's paper")}</b>
        <span class="muted">${mk ? 'Marked: ' + esc(mk.mark) + '%' + (mk.onTime ? ' · on time +25' : '') : sent ? 'Sent — waiting for sir to mark it' : paper.due ? 'Due ' + esc(dshort(paper.due)) + (paper.dueTime ? ' ' + esc(paper.dueTime) : '') : ''}</span>
        <div class="row-end">${btn(paper.url, 'Open paper', 'ghost')}${btn(L.plan, sent ? 'Change my link' : 'Send my answers')}</div></div>` : ''}`;
  }
  if (id === 'cp') {
    const C = (P.cps || []).filter(c => !['cancelled', 'archived'].includes(c.stage));
    if (!C.length) return `<h2>🏁 Checkpoint papers</h2><p class="muted">No checkpoint is planned for your class right now.</p>`;
    return `<h2>🏁 Checkpoint papers</h2><p class="muted">Big exams every few weeks — your date, your countdown, your results.</p>` + C.map(c => {
      const a = c.mine, res = (P.cpMarks || {})[c.id], n = 'Checkpoint ' + String(c.n || '').padStart(2, '0');
      const line = res ? `Result: ${esc(res.total)}/${esc(res.max)} · ${esc(res.pct)}%${res.rank ? ' · place ' + esc(res.rank) : ''}` : c.stage === 'postponed' ? 'Postponed — sir will give a new date' : a && a.openA ? (Date.now() < ms(a.openA) ? 'Your sitting: ' + when(ms(a.openA)) + ' · in ' + left(ms(a.openA)) : 'Your sitting has started — open it now') : c.stage === 'poll' ? 'Tell sir which days suit you' : 'Your date is coming soon';
      return `<div class="c-hero${a && a.openA && Date.now() >= ms(a.openA) && !res ? ' live' : ''}"><span class="k">${n}</span><b>${esc(c.title || '')}</b><span class="muted">${esc(c.coverage || '')}</span><span class="c-pill">${line}</span><div class="row-end">${btn(L.cp + '#' + encodeURIComponent(c.id), 'Open →')}</div></div>`;
    }).join('');
  }
  if (id === 'stats') {
    const marks = Object.values(P.marks || {}).map(r => +r.mark || 0), avg = marks.length ? Math.round(marks.reduce((a, b) => a + b, 0) / marks.length) : null;
    const pos = FM && FM.board ? FM.board.findIndex(r => r.code === P.me.code) : -1;
    const pct = P.next ? Math.round(((P.earned - P.rank[0]) / (P.next[0] - P.rank[0])) * 100) : 100;
    return `<h2>🚀 My progress</h2>
      <div class="c-stats"><div><b>${P.coins != null ? P.coins.toLocaleString() : '—'}</b><span>coins</span></div><div><b>${P.rank ? esc(P.rank[1]) : '—'}</b><span>rank</span></div>
        <div><b>${avg == null ? '—' : avg + '%'}</b><span>average</span></div><div><b>${pos >= 0 ? '#' + (pos + 1) : '—'}</b><span>in the Hall of Fame</span></div></div>
      ${P.next ? `<div class="c-bar"><i style="width:${Math.max(3, Math.min(100, pct))}%"></i></div><p class="tiny muted">${(P.next[0] - P.earned).toLocaleString()} coins to <b>${esc(P.next[1])}</b>. Ranks: ${RANKS.map(r => r[1]).join(' → ')}</p>` : '<p class="muted">You reached Legend. 👑</p>'}
      <div class="row-end">${btn(L.plan, 'Open Mission Control →')}</div>`;
  }
  return '';
}

/* the Hall of Fame's panels */
export function famePanel(id, FM, myCode) {
  if (!FM) return '<p class="muted">Loading…</p>';
  const medal = ['🥇', '🥈', '🥉'];
  if (id === 'board') {
    if (!FM.board.length) return `<h2>🏆 Leaderboard</h2><p class="muted">No papers marked yet — the board fills up as sir marks them.</p>`;
    return `<h2>🏆 Leaderboard</h2><p class="muted">Ranked by the average of every weekly paper.</p><table class="c-tt"><thead><tr><th>#</th><th>Student</th><th>Papers</th><th>Best</th><th>Average</th></tr></thead><tbody>${FM.board.map((r, i) =>
      `<tr class="${r.code === myCode ? 'me' : ''}"><td>${i < 3 ? medal[i] : i + 1}</td><td><b>${esc(r.name)}</b>${r.code === myCode ? ' <small>← you</small>' : ''}</td><td>${r.papers}</td><td>${r.best}%</td><td><b>${r.avg}%</b></td></tr>`).join('')}</tbody></table>`;
  }
  if (id === 'throne') {
    const k = FM.king;
    return k ? `<h2>👑 On the throne</h2><div class="c-hero gold"><span class="k">Number 1 on the leaderboard</span><b>${esc(k.name)}</b><span class="muted">Average ${k.avg}% over ${k.papers} paper${k.papers > 1 ? 's' : ''} · best ${k.best}%</span></div><p class="muted">The throne belongs to whoever tops the leaderboard. Beat the average to take it.</p>` : `<h2>👑 The throne is empty</h2><p class="muted">The first student to top the leaderboard sits here.</p>`;
  }
  const wk = id === 'podium' ? FM.last : FM.weeks.find(w => 'week-' + w.i === id);
  if (!wk) return `<h2>🥇 Top 3</h2><p class="muted">No week has been marked yet.</p>`;
  return `<h2>${id === 'podium' ? '🥇 Last week\'s Top 3' : '🏅 Week ' + String(wk.i + 1).padStart(2, '0') + ' · Top 3'}</h2><p class="muted">${esc(wk.title)}</p>
    <div class="c-podium">${wk.top.map((r, i) => `<div class="p${i + 1}${r.code === myCode ? ' me' : ''}"><span>${medal[i]}</span><b>${esc(r.name)}</b><em>${r.mark}%${r.onTime ? ' · on time' : ''}</em></div>`).join('')}</div>`;
}
