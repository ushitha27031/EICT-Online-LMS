/* ============================================================
   EICT Virtual Academy — the campus screen: the 3D campus, the
   top bar, the map and the panels that open at each station.
   ============================================================ */
import { initData, loadMe, loadFame, loadProgrammes, panel, famePanel, links } from './campusdata.js';
import { openArcade, closeArcade, GAMES, bestOf } from './arcade.js';
import { soundOn, setSound } from './sounds.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NAMES = { hall: ['Corridor', '🚪'], arcade: ['ICT Arcade', '🕹️'], mission: ['Mission Room', '🚀'], fame: ['Hall of Fame', '🏆'] };
let C = null;

export async function openCampus(ctx) {
  if (C) return C.api;
  const el = document.createElement('section'); el.id = 'campus'; el.className = 'campus'; el.setAttribute('aria-label', 'EICT campus');
  el.innerHTML = `<div class="c-stage"></div>
    <header class="c-top"><button class="btn sm ghost c-back" type="button">← Lobby</button><b class="c-room"><span>🚪</span> Corridor</b><span class="c-tr"><button class="btn sm c-snd" type="button" aria-pressed="true" title="Sound">🔊</button><button class="btn sm c-mapb" type="button" aria-haspopup="dialog">🗺 Map</button></span></header>
    <div class="c-hint">Loading the campus…</div>
    <aside class="c-drawer" aria-hidden="true"><div class="dr-head"><b class="c-dt"></b><button class="dr-x" type="button" aria-label="Close">✕</button></div><div class="c-body"></div></aside>
    <div class="c-map" hidden role="dialog" aria-label="Campus map"><div class="c-mapw"><div class="dr-head"><b>🗺 Campus map</b><button class="dr-x" type="button" aria-label="Close">✕</button></div><div class="c-mapbody"></div></div></div>`;
  document.body.appendChild(el); document.body.classList.add('campus-on');
  const $ = s => el.querySelector(s);
  const S = { FM: null, P: null, me: null, campus: null };
  let last = null;
  const api = {
    setClass(open, txt) { last = [open, txt]; if (S.campus) S.campus.setClass(open, txt); },
    get open() { return !!C; },
    close: quiet => close(quiet),
    get state() { return S; },
  };
  C = { el, S, api };

  const hint = (t, ms = 4000) => { const h = $('.c-hint'); h.textContent = t; h.classList.add('on'); clearTimeout(h._t); if (ms) h._t = setTimeout(() => h.classList.remove('on'), ms); };
  const openDrawer = (title, html) => { $('.c-dt').textContent = title; $('.c-body').innerHTML = html; const d = $('.c-drawer'); d.classList.add('on'); d.setAttribute('aria-hidden', 'false'); $('.c-body').scrollTop = 0; };
  const closeDrawer = () => { const d = $('.c-drawer'); d.classList.remove('on'); d.setAttribute('aria-hidden', 'true'); };
  el.addEventListener('click', e => { if (e.target.closest('.c-drawer .dr-x')) closeDrawer(); if (e.target.closest('.c-map .dr-x') || e.target === $('.c-map')) $('.c-map').hidden = true; });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { closeDrawer(); $('.c-map').hidden = true; } });

  /* what each station opens */
  function onStation(s) {
    if (s.kind === 'game') { closeDrawer(); openArcade(s.game, { onClose: () => S.campus && S.campus.refreshBest() }); return; }
    const id = s.id;
    if (id === 'best') {
      return openDrawer('ICT Arcade', `<h2>🏅 My best scores</h2><p class="muted">Kept on this device. Beat them!</p><div class="c-games">${GAMES.map(g => `<button class="c-game" data-play="${g.id}" style="--c:${g.color}"><i>${esc(g.icon)}</i><b>${esc(g.name)}</b><small>${esc(g.unit)}</small><em>${bestOf(g.id)}</em></button>`).join('')}</div>`);
    }
    if (['plan', 'quest', 'power', 'cp', 'stats'].includes(id)) {
      if (!S.P) return openDrawer(s.label, '<p class="muted">Loading your programmes…</p>');
      return openDrawer(s.label, panel(id, S.P, S.FM));
    }
    if (['board', 'throne', 'podium'].includes(id) || /^week-/.test(id)) {
      return openDrawer('Hall of Fame', famePanel(id, S.FM, S.me && S.me.code));
    }
  }
  el.addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) { closeDrawer(); openArcade(b.dataset.play, { onClose: () => S.campus && S.campus.refreshBest() }); } });

  /* the map: jump to any room, or straight to a station */
  function drawMap() {
    const cp = S.campus; if (!cp) return;
    $('.c-mapbody').innerHTML = `<div class="c-rooms">${cp.rooms.map(r => `<button data-room="${r}" class="${r === cp.room ? 'on' : ''}"><i>${NAMES[r][1]}</i><b>${NAMES[r][0]}</b></button>`).join('')}
      <button data-class><i>🎓</i><b>Classroom</b></button><button data-qa><i>🎤</i><b>Q&amp;A Hall</b></button></div>
      <h3>In the ${esc(NAMES[cp.room][0])}</h3><div class="c-list">${cp.stations().filter(s => s.kind !== 'door').map(s => `<button data-go="${esc(s.id)}"><i>${esc(s.icon || '•')}</i><b>${esc(s.label)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</button>`).join('') || '<p class="muted">Use the doors to visit the rooms.</p>'}</div>`;
  }
  $('.c-mapb').onclick = () => { drawMap(); $('.c-map').hidden = false; };
  $('.c-mapbody').addEventListener('click', e => {
    const r = e.target.closest('[data-room]'), g = e.target.closest('[data-go]'), c = e.target.closest('[data-class]');
    if (r) { $('.c-map').hidden = true; S.campus.goRoom(r.dataset.room); }
    if (g) { $('.c-map').hidden = true; S.campus.go(g.dataset.go); }
    if (c) { $('.c-map').hidden = true; ctx.onClassroom && ctx.onClassroom(); }
    if (e.target.closest('[data-qa]')) { $('.c-map').hidden = true; ctx.onQA && ctx.onQA(); }
  });
  $('.c-back').onclick = () => close();
  const sndUi = () => { const on = soundOn(); $('.c-snd').textContent = on ? '🔊' : '🔇'; $('.c-snd').setAttribute('aria-pressed', String(on)); $('.c-snd').title = on ? 'Sound on — tap to mute' : 'Sound off — tap to turn on'; };
  $('.c-snd').onclick = () => { setSound(!soundOn()); sndUi(); }; sndUi();

  function close(quiet) { closeArcade(); if (S.campus) S.campus.dispose(); el.remove(); document.body.classList.remove('campus-on'); C = null; if (!quiet) ctx.onLobby && ctx.onLobby(); }

  /* the 3D campus */
  try {
    const m = await import('./campus.js');
    S.campus = await m.createCampus($('.c-stage'), {
      quality: ctx.quality, look: ctx.look,
      onRoom: r => { $('.c-room').innerHTML = `<span>${NAMES[r][1]}</span> ${esc(NAMES[r][0])}`; closeDrawer();
        hint(r === 'hall' ? 'Tap a door to go in · tap the floor to walk' : r === 'arcade' ? 'Walk up to a game — or tap its name — to play' : r === 'mission' ? 'Your study plan, Weekly MCQ, Power-Up and checkpoints' : 'The leaderboard, the throne and every week\'s Top 3'); },
      onStation, onClassroom: () => ctx.onClassroom && ctx.onClassroom(), onQA: () => ctx.onQA && ctx.onQA(),
    });
  } catch (e) { console.error(e); $('.c-hint').textContent = 'The campus could not load on this device. Check your internet and try again.'; $('.c-hint').classList.add('on'); }
  if (ctx.classState) api.setClass(...ctx.classState()); else if (last) api.setClass(...last);

  /* the data, after the campus is already on screen */
  (async () => {
    try {
      await initData(ctx.app);
      S.me = ctx.teacher ? { name: 'Sir', code: '', batch: ctx.batch || 'AL-27' } : await loadMe(ctx.uid);
      if (!S.me.batch && ctx.batch) S.me.batch = ctx.batch;
      const [FM, P] = await Promise.all([loadFame(S.me.batch).catch(() => null), loadProgrammes(ctx.uid, S.me).catch(e => { console.error(e); return null; })]);
      S.FM = FM; S.P = P;
      if (S.campus && FM) S.campus.setFame(FM);
      if (S.campus && P) S.campus.setProgrammes(P);
    } catch (e) { console.error(e); }
  })();

  return api;
}
export const campusOpen = () => !!C;
export const campusApi = () => (C ? C.api : null);
export { links };
