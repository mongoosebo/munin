import { CATEGORIES, TEMPLATES, MUNIN, AFFIRMATIONS, GUIDE, XP, LEVEL_TITLES, AVATARS, UNLOCKS, LEVEL_UP } from './content.js';
import { Munin } from './munin.js';
import * as notify from './notify.js';

/* ---------------- storage ---------------- */
const KEY = 'munin.v1';
const defaultState = () => ({
  onboarded: false,
  tasks: [],
  done: {},      // { 'YYYY-MM-DD': [taskId] }
  skipped: {},   // { 'YYYY-MM-DD': [taskId] }
  energy: {},    // { 'YYYY-MM-DD': 'low' | 'okay' | 'good' }
  reminded: {},  // { 'YYYY-MM-DD': { taskId: count } }
  breaths: {},   // { 'YYYY-MM-DD': antall fullførte pusteøvelser }
  character: { avatar: '🦊', gear: [], seenLevel: 1 },
  settings: { name: '', munin: true, nudges: true, followUp: true, followUpMins: 60 },
});
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = JSON.parse(raw); return { ...defaultState(), ...d, settings: { ...defaultState().settings, ...d.settings }, character: { ...defaultState().character, ...d.character } }; }
  } catch { /* fall through */ }
  return defaultState();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  scheduleAndroid();
}

/* ---------------- helpers ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const DAY_NAMES = ['Søn', 'Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør'];

function isDue(task, date = new Date()) {
  const r = task.repeat || { type: 'daily' };
  const k = dayKey(date);
  if (r.type === 'daily') return true;
  if (r.type === 'days') return (r.days || []).includes(date.getDay());
  if (r.type === 'once') return r.date === k;
  if (r.type === 'every') {
    const start = parseKey(task.start || k);
    const diff = Math.round((parseKey(k) - start) / 86400000);
    return diff >= 0 && diff % Math.max(1, r.n || 1) === 0;
  }
  return false;
}
function repeatLabel(r) {
  if (!r || r.type === 'daily') return 'Hver dag';
  if (r.type === 'days') {
    const d = [...(r.days || [])].sort();
    if (d.join() === '1,2,3,4,5') return 'Hverdager';
    if (d.join() === '0,6') return 'Helger';
    return d.map(i => DAY_NAMES[i]).join(', ') || 'Ingen dager valgt';
  }
  if (r.type === 'every') return r.n === 7 ? 'Hver uke' : r.n === 14 ? 'Annenhver uke' : `Hver ${r.n}. dag`;
  if (r.type === 'once') return `Én gang (${r.date})`;
  return '';
}
const list = (obj, k) => (obj[k] ||= []);
const isDone = (id, k = dayKey()) => (state.done[k] || []).includes(id);
const isSkipped = (id, k = dayKey()) => (state.skipped[k] || []).includes(id);
function timeOf(task, date) {
  if (!task.time) return null;
  const [h, m] = task.time.split(':').map(Number);
  const d = new Date(date); d.setHours(h, m, 0, 0); return d;
}
function greetingPool() {
  const h = new Date().getHours();
  return h < 11 ? MUNIN.greetMorning : h < 18 ? MUNIN.greetDay : MUNIN.greetEvening;
}
function daysShowedUp() {
  return Object.values(state.done).filter(a => a.length).length;
}

/* ---------------- XP og nivåer ---------------- */
// XP regnes ut fra det du har gjort, så den blir alltid riktig (og kan ikke «forsvinne»).
function xpForDay(k) {
  const tasks = (state.done[k] || []).length;
  let xp = tasks * XP.task + (tasks ? XP.firstOfDay : 0)
    + (state.energy[k] ? XP.checkIn : 0)
    + Math.min(3, state.breaths[k] || 0) * XP.breathe;
  if (state.energy[k] === 'low') xp *= XP.lowDayMultiplier;
  return xp;
}
function totalXP() {
  const days = new Set([...Object.keys(state.done), ...Object.keys(state.energy), ...Object.keys(state.breaths)]);
  let xp = 0; for (const k of days) xp += xpForDay(k); return xp;
}
// XP som trengs fra nivå n til n+1: 50, 75, 100, 125 …
const xpToNext = (n) => 50 + 25 * (n - 1);
function levelInfo(xp = totalXP()) {
  let level = 1, rest = xp;
  while (rest >= xpToNext(level)) { rest -= xpToNext(level); level++; }
  return { xp, level, into: rest, need: xpToNext(level), title: levelTitle(level) };
}
function levelTitle(n) {
  return n <= LEVEL_TITLES.length ? LEVEL_TITLES[n - 1] : `${LEVEL_TITLES[LEVEL_TITLES.length - 1]} ${'★'.repeat(Math.min(5, n - LEVEL_TITLES.length))}`;
}
function applyGear() {
  const lvl = levelInfo().level;
  munin.setGear(state.character.gear.filter(id => (UNLOCKS.find(u => u.id === id)?.level || 99) <= lvl));
}
// Viser «+10 XP» som flyr opp, og feirer hvis du gikk opp i nivå.
function gainXP(before) {
  const after = levelInfo();
  const gained = after.xp - before.xp;
  if (gained > 0) floatXP(gained);
  if (after.level > (state.character.seenLevel || 1)) {
    state.character.seenLevel = after.level; save();
    const unlocked = UNLOCKS.filter(u => u.level > before.level && u.level <= after.level);
    setTimeout(() => {
      confetti();
      munin.say(pick(LEVEL_UP).replace('{title}', after.title).replace('{level}', after.level)
        + (unlocked.length ? `\nNytt utstyr til meg: ${unlocked.map(u => u.icon + ' ' + u.name).join(', ')}!` : ''), {
        mood: 'party',
        actions: unlocked.length
          ? [{ label: 'Prøv det på meg!', primary: true, onClick: () => { equip(unlocked[unlocked.length - 1].id); go('me'); } }, { label: 'Senere' }]
          : [{ label: 'Hurra!', primary: true }],
      });
    }, 900);
    return true;
  }
  return false;
}
function floatXP(n) {
  const el = Object.assign(document.createElement('div'), { className: 'xp-float', textContent: `+${n} XP` });
  if (state.energy[dayKey()] === 'low') el.textContent += ' (×2)';
  document.body.appendChild(el); setTimeout(() => el.remove(), 1600);
}
function confetti() {
  const box = Object.assign(document.createElement('div'), { className: 'confetti' });
  const colors = ['#5b66b0', '#8a93d6', '#4f9a76', '#f2b929', '#e05a8a', '#d9534f'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw'; p.style.background = pick(colors);
    p.style.animationDelay = Math.random() * .6 + 's'; p.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4000);
}
function equip(id) {
  const u = UNLOCKS.find(x => x.id === id); if (!u) return;
  const g = state.character.gear;
  if (g.includes(id)) state.character.gear = g.filter(x => x !== id);
  else state.character.gear = [...g.filter(x => UNLOCKS.find(y => y.id === x)?.slot !== u.slot), id];
  save(); applyGear();
}
function xpCard() {
  const L = levelInfo();
  return `<button class="card xp-card" data-go="me">
    <span class="avatar">${esc(state.character.avatar)}</span>
    <span class="xp-info">
      <span class="xp-top"><b>Nivå ${L.level}</b> · ${esc(L.title)}<span class="muted small">${L.into} / ${L.need} XP</span></span>
      <span class="xp-bar"><span style="width:${(L.into / L.need) * 100}%"></span></span>
    </span>
  </button>`;
}

/* ---------------- Munin ---------------- */
const munin = new Munin($('#munin'));
munin.setEnabled(state.settings.munin);
munin.onTap(() => {
  if (!$('.munin-bubble').hidden) { munin.hide(); return; }
  const open = todaysTasks().filter(t => !isDone(t.id) && !isSkipped(t.id));
  if (open.length && Math.random() < 0.35) {
    const t = open[0];
    munin.say(pick(MUNIN.nudge).replace('{task}', t.title), {
      mood: 'curious',
      actions: [{ label: 'Ferdig', primary: true, onClick: () => complete(t.id) }, { label: 'Senere', onClick: () => {} }],
    });
  } else {
    munin.say(Math.random() < 0.5 ? pick(MUNIN.idle) : pick(AFFIRMATIONS), { mood: 'calm' });
  }
});

// Munin peeks out of the way while the list scrolls.
let peekTimer;
$('#main').addEventListener('scroll', () => {
  if (!$('.munin-bubble').hidden) return;
  $('#munin').classList.add('peek');
  clearTimeout(peekTimer);
  peekTimer = setTimeout(() => $('#munin').classList.remove('peek'), 1400);
}, { passive: true });

/* ---------------- navigation ---------------- */
let view = 'today';
document.querySelectorAll('nav.tabs button').forEach(b => b.addEventListener('click', () => go(b.dataset.view)));
function go(v) {
  view = v;
  document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  render();
  $('#main').scrollTop = 0;
}
function render() {
  const main = $('#main');
  if (!state.onboarded) { renderOnboarding(main); return; }
  ({ today: renderToday, plan: renderPlan, me: renderMe, guide: renderGuide, settings: renderSettings })[view](main);
}

/* ---------------- Today ---------------- */
function todaysTasks() {
  const now = new Date();
  return state.tasks.filter(t => isDue(t, now)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
let showAllOnLowDay = false;
function renderToday(main) {
  const k = dayKey();
  const energy = state.energy[k];
  const low = energy === 'low' && !showAllOnLowDay;
  let tasks = todaysTasks();
  const hidden = low ? tasks.filter(t => !t.essential).length : 0;
  if (low) tasks = tasks.filter(t => t.essential);
  const doneCount = tasks.filter(t => isDone(t.id)).length;
  const dateStr = new Date().toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' });
  const hello = state.settings.name ? `Hei, ${esc(state.settings.name)}` : 'Hei';

  main.innerHTML = `
    <header class="page-head">
      <p class="muted">${esc(dateStr)}</p>
      <h1>${hello}</h1>
    </header>

    ${xpCard()}

    <section class="card affirm"><span class="quote-mark">“</span><p>${esc(AFFIRMATIONS[(new Date().getDate()) % AFFIRMATIONS.length])}</p></section>

    <section class="card energy">
      <h2>Hvordan er energien i dag?</h2>
      <div class="energy-row">
        ${[['low', '🪫', 'Lav'], ['okay', '🙂', 'Grei'], ['good', '⚡', 'God']].map(([v, e, l]) =>
          `<button class="energy-btn ${energy === v ? 'sel' : ''}" data-energy="${v}"><span>${e}</span>${l}</button>`).join('')}
      </div>
      ${low ? `<p class="muted small">Skånsom modus: viser bare det viktigste, i minste versjon.${hidden ? ` <button class="link" id="showAll">Vis ${hidden} til</button>` : ''}</p>` : ''}
      ${energy === 'low' && showAllOnLowDay ? `<p class="muted small"><button class="link" id="showLess">Tilbake til skånsom modus</button></p>` : ''}
    </section>

    <section>
      <div class="section-head">
        <h2>I dag</h2>
        ${tasks.length ? `<span class="pill">${doneCount} av ${tasks.length} gjort</span>` : ''}
      </div>
      ${tasks.length ? `<div class="progress"><div style="width:${tasks.length ? (doneCount / tasks.length) * 100 : 0}%"></div></div>` : ''}
      <ul class="task-list">
        ${tasks.map(t => taskRow(t, energy === 'low')).join('') ||
          `<li class="empty">Ingenting planlagt i dag. Det er lov. <button class="link" data-go="plan">Legge til noe lite?</button></li>`}
      </ul>
    </section>

    <section class="card stats">
      <div><b>${daysShowedUp()}</b><span>dager du var med</span></div>
      <div><b>${Object.values(state.done).reduce((n, a) => n + a.length, 0)}</b><span>ting gjort totalt</span></div>
    </section>`;

  main.querySelectorAll('[data-energy]').forEach(b => b.addEventListener('click', () => setEnergy(b.dataset.energy)));
  $('#showAll', main)?.addEventListener('click', () => { showAllOnLowDay = true; render(); });
  $('#showLess', main)?.addEventListener('click', () => { showAllOnLowDay = false; render(); });
  main.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  main.querySelectorAll('[data-done]').forEach(b => b.addEventListener('click', () => complete(b.dataset.done)));
  main.querySelectorAll('[data-undo]').forEach(b => b.addEventListener('click', () => undo(b.dataset.undo)));
  main.querySelectorAll('[data-skip]').forEach(b => b.addEventListener('click', () => skip(b.dataset.skip)));
}
function taskRow(t, showTiny) {
  const done = isDone(t.id), skipped = isSkipped(t.id);
  const late = !done && !skipped && t.time && timeOf(t, new Date()) < new Date();
  return `<li class="task ${done ? 'done' : ''} ${skipped ? 'skipped' : ''}">
    <button class="check" ${done || skipped ? `data-undo="${t.id}" aria-label="Angre"` : `data-done="${t.id}" aria-label="Marker som gjort"`}>${done ? '✓' : skipped ? '↷' : ''}</button>
    <div class="task-body">
      <div class="task-title"><span class="ico">${esc(t.icon || '•')}</span>${esc(t.title)}</div>
      <div class="task-meta">${t.time ? `<span class="${late ? 'late' : ''}">${esc(t.time)}</span>` : ''}${skipped ? '<span>hoppet over – det er greit</span>' : ''}</div>
      ${(showTiny || late) && t.tiny && !done && !skipped ? `<div class="tiny">🐾 Minste versjon: ${esc(t.tiny)}</div>` : ''}
    </div>
    ${!done && !skipped ? `<button class="ghost small" data-skip="${t.id}" title="Hopp over i dag">Ikke i dag</button>` : ''}
  </li>`;
}
function setEnergy(v) {
  const before = levelInfo();
  state.energy[dayKey()] = v; showAllOnLowDay = false; save(); render();
  if (gainXP(before)) return;
  munin.say(pick(v === 'low' ? MUNIN.lowEnergy : v === 'good' ? MUNIN.goodEnergy : MUNIN.okayEnergy)
    + (v === 'low' ? ' Og i dag teller alt dobbelt XP.' : ''), { mood: v === 'low' ? 'calm' : 'happy' });
}
function complete(id) {
  const k = dayKey();
  const before = levelInfo();
  if (!isDone(id)) list(state.done, k).push(id);
  state.skipped[k] = (state.skipped[k] || []).filter(x => x !== id);
  save(); render();
  const energy = state.energy[k];
  const visible = todaysTasks().filter(t => energy !== 'low' || showAllOnLowDay || t.essential);
  const allDone = visible.length && visible.every(t => isDone(t.id) || isSkipped(t.id));
  if (gainXP(before)) return;
  munin.say(pick(allDone ? MUNIN.allDone : MUNIN.done), { mood: allDone ? 'party' : 'happy', duration: 6000 });
}
function undo(id) {
  const k = dayKey();
  state.done[k] = (state.done[k] || []).filter(x => x !== id);
  state.skipped[k] = (state.skipped[k] || []).filter(x => x !== id);
  save(); render();
}
function skip(id) {
  const k = dayKey();
  if (!isSkipped(id)) list(state.skipped, k).push(id);
  save(); render();
  munin.say(pick(MUNIN.skip), { mood: 'calm', duration: 5000 });
}

/* ---------------- Plan ---------------- */
function renderPlan(main) {
  const groups = Object.entries(CATEGORIES).map(([cat, meta]) => {
    const tasks = state.tasks.filter(t => t.category === cat).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    return `<section>
      <div class="section-head"><h2>${meta.icon} ${meta.label}</h2></div>
      <ul class="plan-list">${tasks.map(t => `
        <li>
          <span class="ico">${esc(t.icon || '•')}</span>
          <div class="task-body">
            <div class="task-title">${esc(t.title)} ${t.essential ? '<span class="tag">viktig</span>' : ''}</div>
            <div class="task-meta"><span>${esc(repeatLabel(t.repeat))}</span>${t.time ? `<span>⏰ ${esc(t.time)}</span>` : '<span>ingen påminnelse</span>'}</div>
          </div>
          <button class="ghost small" data-edit="${t.id}">Edit</button>
        </li>`).join('') || '<li class="empty">Ingenting her ennå.</li>'}
      </ul></section>`;
  }).join('');
  const unused = TEMPLATES.filter(tp => !state.tasks.some(t => t.title === tp.title));
  main.innerHTML = `
    <header class="page-head"><h1>Planen din</h1><p class="muted">Hold det lite. Du kan alltid legge til mer senere.</p></header>
    <button class="primary wide" id="addTask">＋ Ny oppgave</button>
    ${groups}
    ${unused.length ? `<section><div class="section-head"><h2>💡 Forslag</h2></div>
      <div class="chips">${unused.map((tp, i) => `<button class="chip" data-tpl="${TEMPLATES.indexOf(tp)}">${tp.icon} ${esc(tp.title)}</button>`).join('')}</div></section>` : ''}`;
  $('#addTask').addEventListener('click', () => openEditor());
  main.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => openEditor(state.tasks.find(t => t.id === b.dataset.edit))));
  main.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => openEditor({ ...TEMPLATES[b.dataset.tpl] }, true)));
}

function openEditor(task, fromTemplate = false) {
  const isNew = !task?.id;
  const t = { title: '', icon: '✨', category: 'home', time: '', repeat: { type: 'daily' }, tiny: '', essential: false, ...structuredClone(task || {}) };
  const dlg = $('#editor');
  const r = t.repeat;
  dlg.innerHTML = `
    <form method="dialog" class="editor">
      <h2>${isNew ? 'Ny oppgave' : 'Endre oppgave'}</h2>
      <div class="row">
        <label class="icon-field">Ikon<input name="icon" value="${esc(t.icon)}" maxlength="4"></label>
        <label class="grow">Hva<input name="title" value="${esc(t.title)}" required placeholder="f.eks. Vanne plantene"></label>
      </div>
      <label>Kategori
        <select name="category">${Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}" ${t.category === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}</select>
      </label>
      <label>Hvor ofte
        <select name="rtype">
          <option value="daily" ${r.type === 'daily' ? 'selected' : ''}>Hver dag</option>
          <option value="days" ${r.type === 'days' ? 'selected' : ''}>Bestemte ukedager</option>
          <option value="every" ${r.type === 'every' ? 'selected' : ''}>Med noen dagers mellomrom</option>
          <option value="once" ${r.type === 'once' ? 'selected' : ''}>Bare én gang</option>
        </select>
      </label>
      <div class="rep rep-days" ${r.type !== 'days' ? 'hidden' : ''}>
        ${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="daybox"><input type="checkbox" name="day" value="${d}" ${(r.days || []).includes(d) ? 'checked' : ''}><span>${DAY_NAMES[d]}</span></label>`).join('')}
      </div>
      <label class="rep rep-every" ${r.type !== 'every' ? 'hidden' : ''}>Hver <input type="number" name="n" min="2" max="60" value="${r.n || 3}">. dag</label>
      <label class="rep rep-once" ${r.type !== 'once' ? 'hidden' : ''}>Dato<input type="date" name="date" value="${esc(r.date || dayKey())}"></label>
      <label>Påminnelse klokka (valgfritt)<input type="time" name="time" value="${esc(t.time || '')}"></label>
      <label>Minste versjon – for tunge dager
        <input name="tiny" value="${esc(t.tiny)}" placeholder="Den minste mulige måten å gjøre det på">
      </label>
      <label class="switch"><input type="checkbox" name="essential" ${t.essential ? 'checked' : ''}><span>Viktig – vis den også på dager med lite energi</span></label>
      <div class="dlg-actions">
        ${!isNew ? '<button type="button" class="danger ghost" id="del">Slett</button>' : ''}
        <span class="grow"></span>
        <button type="button" class="ghost" id="cancel">Avbryt</button>
        <button type="submit" class="primary" value="save">${isNew ? 'Legg til' : 'Lagre'}</button>
      </div>
    </form>`;
  const f = $('form', dlg);
  f.rtype.addEventListener('change', () => {
    dlg.querySelectorAll('.rep').forEach(el => el.hidden = !el.classList.contains('rep-' + f.rtype.value));
  });
  $('#cancel', dlg).addEventListener('click', () => dlg.close());
  $('#del', dlg)?.addEventListener('click', () => {
    if (!confirmInline($('#del', dlg))) return;
    state.tasks = state.tasks.filter(x => x.id !== t.id); save(); dlg.close(); render();
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const type = f.rtype.value;
    const repeat = { type };
    if (type === 'days') repeat.days = [...f.querySelectorAll('[name=day]:checked')].map(c => +c.value);
    if (type === 'every') repeat.n = Math.max(2, +f.n.value || 3);
    if (type === 'once') repeat.date = f.date.value || dayKey();
    if (type === 'days' && !repeat.days.length) { f.querySelector('.rep-days').classList.add('shake'); return; }
    const out = {
      ...t, id: t.id || uid(), title: f.title.value.trim(), icon: f.icon.value.trim() || '•',
      category: f.category.value, time: f.time.value, tiny: f.tiny.value.trim(), essential: f.essential.checked, repeat,
    };
    if (type === 'every' && (!t.start || t.repeat?.type !== 'every')) out.start = dayKey();
    if (!out.title) return;
    const i = state.tasks.findIndex(x => x.id === out.id);
    if (i >= 0) state.tasks[i] = out; else state.tasks.push(out);
    save(); dlg.close(); render();
    if (isNew) munin.say(fromTemplate ? `La til «${out.title}». Godt valg.` : `«${out.title}» står på lista. Jeg husker den for deg.`, { duration: 5000 });
  });
  dlg.showModal();
}
// Two-tap confirm without blocking browser dialogs.
function confirmInline(btn) {
  if (btn.dataset.armed) return true;
  btn.dataset.armed = '1'; btn.textContent = 'Trykk igjen for å slette';
  setTimeout(() => { delete btn.dataset.armed; btn.textContent = 'Slett'; }, 3000);
  return false;
}

/* ---------------- Meg (karakteren) ---------------- */
function renderMe(main) {
  const L = levelInfo();
  const c = state.character;
  const name = state.settings.name || 'Deg';
  const totalTasks = Object.values(state.done).reduce((n, a) => n + a.length, 0);
  const lowDays = Object.entries(state.energy).filter(([k, v]) => v === 'low' && (state.done[k] || []).length).length;
  const nextUnlock = UNLOCKS.find(u => u.level > L.level);
  main.innerHTML = `
    <header class="page-head"><h1>Meg</h1><p class="muted">Karakteren din vokser med hvert lille steg. Du kan aldri gå ned i nivå for å ta en pause.</p></header>

    <section class="card char-card">
      <button class="avatar big" id="avatarBtn" title="Bytt avatar">${esc(c.avatar)}</button>
      <div class="char-info">
        <h2>${esc(name)}</h2>
        <div class="char-title">Nivå ${L.level} · <b>${esc(L.title)}</b></div>
        <div class="xp-bar big"><span style="width:${(L.into / L.need) * 100}%"></span></div>
        <div class="muted small">${L.into} / ${L.need} XP til nivå ${L.level + 1} · ${L.xp} XP totalt</div>
      </div>
      <div class="avatar-picker" id="avatarPicker" hidden>
        ${AVATARS.map(a => `<button data-avatar="${a}" class="${a === c.avatar ? 'sel' : ''}">${a}</button>`).join('')}
      </div>
    </section>

    <section class="card stats">
      <div><b>${daysShowedUp()}</b><span>dager du var med</span></div>
      <div><b>${totalTasks}</b><span>ting gjort</span></div>
      <div><b>${lowDays}</b><span>tunge dager du likevel gjorde noe</span></div>
    </section>

    <section>
      <div class="section-head"><h2>🎒 Utstyr til Munin</h2></div>
      <p class="muted small">Trykk for å ta på eller av. ${nextUnlock ? `Neste: ${nextUnlock.icon} ${esc(nextUnlock.name)} på nivå ${nextUnlock.level}.` : 'Du har låst opp alt! 👑'}</p>
      <div class="gear-grid">
        ${UNLOCKS.map(u => {
          const open = u.level <= L.level, on = c.gear.includes(u.id);
          return `<button class="gear ${open ? '' : 'locked'} ${on ? 'on' : ''}" ${open ? `data-gear="${u.id}"` : 'disabled'}>
            <span class="gi">${open ? u.icon : '🔒'}</span><span>${open ? esc(u.name) : 'Nivå ' + u.level}</span></button>`;
        }).join('')}
      </div>
    </section>

    <section class="card how">
      <h2>Slik får du XP</h2>
      <ul>
        <li>✅ Fullført oppgave: <b>${XP.task} XP</b></li>
        <li>🌅 Første oppgave i dag: <b>+${XP.firstOfDay} XP</b> bonus</li>
        <li>🔋 Energisjekk: <b>${XP.checkIn} XP</b></li>
        <li>🌬️ Pusteøvelse i guiden: <b>${XP.breathe} XP</b> (opptil 3 om dagen)</li>
        <li>🪫 På dager med lite energi teller <b>alt dobbelt</b> – fordi det er tyngre da.</li>
        <li>↷ «Ikke i dag» koster ingenting. Du mister aldri XP for å hvile.</li>
      </ul>
    </section>`;
  $('#avatarBtn', main).addEventListener('click', () => { const p = $('#avatarPicker', main); p.hidden = !p.hidden; });
  main.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => { state.character.avatar = b.dataset.avatar; save(); render(); }));
  main.querySelectorAll('[data-gear]').forEach(b => b.addEventListener('click', () => {
    equip(b.dataset.gear); render();
    if (state.character.gear.includes(b.dataset.gear)) munin.say(pick(['Hvordan ser jeg ut? Kra! 😎', 'Åh, den kler meg!', 'Jeg føler meg veldig elegant nå.']), { mood: 'happy', duration: 4000 });
  }));
}

/* ---------------- Guide ---------------- */
function renderGuide(main) {
  main.innerHTML = `
    <header class="page-head"><h1>Guide</h1><p class="muted">Små verktøy for tunge dager. Åpne det du trenger.</p></header>
    <a class="card help-banner" href="#" data-open="help">🤝 <span><b>Trenger du noen å snakke med nå?</b><br>Gratis hjelpetelefoner, åpne døgnet rundt</span></a>
    <div class="accordion">${GUIDE.map(g => `
      <details id="g-${g.id}"><summary><span class="ico">${g.icon}</span>${g.title}</summary><div class="g-body">${g.body}</div></details>`).join('')}
    </div>`;
  $('[data-open]', main).addEventListener('click', (e) => {
    e.preventDefault(); const d = $('#g-help'); d.open = true; d.scrollIntoView({ behavior: 'smooth' });
  });
  setupBreather();
}
let breathTimer = null;
function setupBreather() {
  const c = $('#breathCircle'); if (!c) return;
  const txt = $('#breathText');
  const steps = [['Pust inn…', 4, 'grow'], ['Hold', 4, 'hold'], ['Pust ut…', 6, 'shrink'], ['Hvil', 2, 'rest']];
  let running = false;
  c.addEventListener('click', () => {
    running = !running; clearTimeout(breathTimer);
    if (!running) { txt.textContent = 'Trykk for å starte'; c.className = 'breath-circle'; return; }
    let i = 0, rounds = 0;
    const next = () => {
      const [label, secs, cls] = steps[i];
      txt.textContent = label; c.className = 'breath-circle ' + cls; c.style.setProperty('--dur', secs + 's');
      i = (i + 1) % steps.length; if (i === 0) rounds++;
      if (rounds >= 6) {
        running = false; txt.textContent = 'Godt jobbet 💙'; c.className = 'breath-circle';
        const before = levelInfo(), k = dayKey();
        state.breaths[k] = (state.breaths[k] || 0) + 1; save();
        if (state.breaths[k] <= 3) gainXP(before);
        return;
      }
      breathTimer = setTimeout(next, secs * 1000);
    };
    next();
  });
}

/* ---------------- Settings ---------------- */
async function renderSettings(main) {
  const s = state.settings;
  const perm = await notify.permissionState();
  main.innerHTML = `
    <header class="page-head"><h1>Innstillinger</h1></header>
    <section class="card form">
      <label>Hva skal Munin kalle deg?<input id="sName" value="${esc(s.name)}" placeholder="Navnet ditt (valgfritt)"></label>
      <label class="switch"><input type="checkbox" id="sMunin" ${s.munin ? 'checked' : ''}><span>Vis Munin-ravnen</span></label>
      <label class="switch"><input type="checkbox" id="sNudges" ${s.nudges ? 'checked' : ''}><span>Påminnelser når det er tid for oppgaven</span></label>
      <label class="switch"><input type="checkbox" id="sFollow" ${s.followUp ? 'checked' : ''}><span>Én vennlig ekstra påminnelse hvis oppgaven fortsatt er åpen</span></label>
      <label>Ekstra påminnelse etter
        <select id="sFollowMins">${[30, 60, 120].map(m => `<option value="${m}" ${s.followUpMins === m ? 'selected' : ''}>${m < 60 ? m + ' minutter' : m / 60 + ' time' + (m > 60 ? 'r' : '')}</option>`).join('')}</select>
      </label>
    </section>
    <section class="card form">
      <h2>Varsler</h2>
      <p class="muted small">Status: <b>${({ granted: 'på', denied: 'blokkert – tillat dem i systeminnstillingene', default: 'ikke spurt ennå', prompt: 'ikke spurt ennå', unsupported: 'ikke tilgjengelig her' })[perm] || perm}</b>
      ${notify.platform === 'web' ? '<br>I nettleseren kommer påminnelser bare mens Munin er åpen. Android- og PC-appen minner deg på i bakgrunnen.' : ''}</p>
      ${perm !== 'granted' && perm !== 'unsupported' ? '<button class="primary" id="perm">Slå på varsler</button>' : ''}
      <button class="ghost" id="testN">Send en testpåminnelse</button>
    </section>
    <section class="card form">
      <h2>Dataene dine</h2>
      <p class="muted small">Alt lagres bare på denne enheten. Bruk eksport/import for å flytte det til en annen enhet.</p>
      <div class="row wrap">
        <button class="ghost" id="exp">Eksporter</button>
        <label class="ghost btn-like">Importer<input type="file" id="imp" accept="application/json" hidden></label>
        <button class="ghost danger" id="reset">Start på nytt</button>
      </div>
    </section>
    <p class="muted small center">Munin v1.0 · ${notify.platform} · Laget med omtanke.</p>`;
  const upd = (k, v) => { state.settings[k] = v; save(); };
  $('#sName').addEventListener('change', e => upd('name', e.target.value.trim()));
  $('#sMunin').addEventListener('change', e => { upd('munin', e.target.checked); munin.setEnabled(e.target.checked); });
  $('#sNudges').addEventListener('change', e => upd('nudges', e.target.checked));
  $('#sFollow').addEventListener('change', e => upd('followUp', e.target.checked));
  $('#sFollowMins').addEventListener('change', e => upd('followUpMins', +e.target.value));
  $('#perm')?.addEventListener('click', async () => { await notify.requestPermission(); save(); render(); });
  $('#testN').addEventListener('click', async () => {
    await notify.requestPermission();
    if (notify.platform === 'android') {
      await notify.scheduleAhead([{ at: new Date(Date.now() + 3000), title: 'Munin', body: 'Sånn ser påminnelsene mine ut. Kra!' }, ...upcoming()]);
    } else notify.showNow('Munin', 'Sånn ser påminnelsene mine ut. Kra!');
    munin.say('Testpåminnelse sendt! Så du den?', { duration: 5000 });
  });
  $('#exp').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `munin-sikkerhetskopi-${dayKey()}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('#imp').addEventListener('change', async (e) => {
    try {
      const data = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(data.tasks)) throw new Error('bad file');
      state = { ...defaultState(), ...data, settings: { ...defaultState().settings, ...data.settings }, character: { ...defaultState().character, ...data.character } };
      save(); munin.setEnabled(state.settings.munin); render();
      munin.say('Sånn! Alle oppgavene dine er tilbake.', { duration: 5000 });
    } catch { munin.say('Hmm, den fila ser ikke ut som en Munin-sikkerhetskopi.', { mood: 'curious', duration: 6000 }); }
  });
  $('#reset').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Trykk igjen – dette sletter alt'; return; }
    state = defaultState(); save(); munin.setEnabled(true); render();
  });
}

/* ---------------- Onboarding ---------------- */
function renderOnboarding(main) {
  document.body.classList.add('onboarding');
  main.innerHTML = `
    <section class="welcome">
      <h1>Hei, jeg er Munin.</h1>
      <p>Jeg er en ravn, og å huske ting er jobben min. Jeg hjelper deg å holde styr på de små tingene som tar vare på deg og hjemmet ditt – rolig, og helt uten skyldfølelse.</p>
      <label>Hva skal jeg kalle deg? <input id="oName" placeholder="Navnet ditt (valgfritt)"></label>
      <h2>Velg noen få ting å begynne med</h2>
      <p class="muted small">Færre er bedre. Du kan endre alt senere.</p>
      <div class="starter">
        ${TEMPLATES.map((t, i) => `<label class="starter-item"><input type="checkbox" value="${i}" ${[0, 1, 5, 7, 8, 10].includes(i) ? 'checked' : ''}>
          <span>${t.icon} ${esc(t.title)}<small>${esc(repeatLabel(t.repeat))} · ${t.time}</small></span></label>`).join('')}
      </div>
      <button class="primary wide" id="oGo">La oss begynne</button>
    </section>`;
  setTimeout(() => munin.say('Kra! Hyggelig å treffe deg. Velg bare noen få ting – vi begynner i det små.', { mood: 'happy', duration: 9000 }), 500);
  $('#oGo').addEventListener('click', async () => {
    state.settings.name = $('#oName').value.trim();
    const picked = [...main.querySelectorAll('.starter input:checked')].map(c => TEMPLATES[+c.value]);
    state.tasks = picked.map(t => ({ ...structuredClone(t), id: uid(), start: dayKey() }));
    state.onboarded = true;
    save();
    document.body.classList.remove('onboarding');
    go('today');
    await notify.requestPermission();
    scheduleAndroid();
    munin.say(`Da er vi i gang${state.settings.name ? ', ' + state.settings.name : ''}! Første spørsmål: hvordan er energien i dag?`, { mood: 'party', duration: 8000 });
  });
}

/* ---------------- reminders ---------------- */
function reminderText(t) {
  const lines = [`Tid for: ${t.title}`, `Psst – «${t.title}» når du er klar.`, `Vennlig påminnelse: ${t.title}`];
  return pick(lines) + (t.tiny ? `\nMinste versjon: ${t.tiny}` : '');
}
// For Android: concrete notifications for the next 14 days.
function upcoming() {
  if (!state.settings.nudges) return [];
  const out = [];
  const today = new Date();
  for (let d = 0; d < 14; d++) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    const k = dayKey(date);
    for (const t of state.tasks) {
      if (!t.time || !isDue(t, date) || isDone(t.id, k) || isSkipped(t.id, k)) continue;
      const at = timeOf(t, date);
      out.push({ at, title: `${t.icon} ${t.title}`, body: reminderText(t), taskId: t.id });
      if (state.settings.followUp) {
        out.push({ at: new Date(at.getTime() + state.settings.followUpMins * 60000), title: 'Munin',
          body: `«${t.title}» står fortsatt åpen. Minste versjon holder – eller hopp over, det er også greit.`, taskId: t.id });
      }
    }
  }
  // A friendly note if the app hasn't been opened for two weeks.
  out.push({ at: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 14, 12), title: 'Munin savner deg', body: 'Ingen press. Åpne meg når du er klar, så begynner vi i det små.' });
  return out.sort((a, b) => a.at - b.at);
}
let schedTimer;
function scheduleAndroid() {
  if (notify.platform !== 'android') return;
  clearTimeout(schedTimer);
  schedTimer = setTimeout(() => notify.scheduleAhead(upcoming()), 400);
}
// Desktop & browser: check every 20s while running.
function tick() {
  if (notify.platform === 'android' || !state.onboarded || !state.settings.nudges) return;
  const now = new Date(), k = dayKey(now);
  const rem = (state.reminded[k] ||= {});
  for (const t of todaysTasks()) {
    if (!t.time || isDone(t.id) || isSkipped(t.id)) continue;
    const at = timeOf(t, now);
    const count = rem[t.id] || 0;
    const followAt = new Date(at.getTime() + state.settings.followUpMins * 60000);
    // Only fire within 10 min of the due time, so opening the app late doesn't cause a flood.
    if (count === 0 && now >= at && now - at < 10 * 60000) {
      rem[t.id] = 1; fire(t, reminderText(t));
    } else if (count <= 1 && state.settings.followUp && now >= followAt && now - followAt < 10 * 60000) {
      rem[t.id] = 2; fire(t, `«${t.title}» står fortsatt åpen. Minste versjon holder – eller hopp over, det er også greit.`);
    } else continue;
    save();
  }
  // tidy old reminder logs
  for (const key of Object.keys(state.reminded)) if (key < dayKey(new Date(Date.now() - 3 * 86400000))) delete state.reminded[key];
}
function fire(t, body) {
  notify.showNow(`${t.icon} ${t.title}`, body, () => go('today'));
  munin.say(pick(MUNIN.nudge).replace('{task}', t.title), {
    mood: 'curious',
    actions: [{ label: 'Ferdig!', primary: true, onClick: () => complete(t.id) }, { label: 'Ikke i dag', onClick: () => skip(t.id) }, { label: 'Senere' }],
  });
}

/* ---------------- boot ---------------- */
let lastDay = dayKey();
setInterval(() => {
  tick();
  if (dayKey() !== lastDay) { lastDay = dayKey(); showAllOnLowDay = false; render(); scheduleAndroid(); }
}, 20000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); tick(); } });

// Android: tapping a notification opens Today.
try {
  notify.platform === 'android' && window.Capacitor.Plugins.LocalNotifications?.addListener('localNotificationActionPerformed', () => go('today'));
} catch { /* ignore */ }
// Desktop: tray menu can switch views.
window.muninDesktop?.onNavigate?.((v) => go(v));

// Eksisterende brukere skal ikke få «nivå opp» for gammel XP ved første oppstart.
if (state.character.seenLevel < levelInfo().level) { state.character.seenLevel = levelInfo().level; save(); }
applyGear();
render();
if (state.onboarded) {
  scheduleAndroid();
  setTimeout(() => {
    const k = dayKey();
    if (!state.energy[k]) munin.say(pick(greetingPool()) + ' Hvordan er energien i dag?', { mood: 'happy', duration: 10000 });
    else munin.say(pick(greetingPool()), { mood: 'happy', duration: 7000 });
  }, 700);
  tick();
}

if ('serviceWorker' in navigator && notify.platform === 'web' && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
