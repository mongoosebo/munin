import { CATEGORIES, TEMPLATES, MUNIN, AFFIRMATIONS, GUIDE } from './content.js';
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
  settings: { name: '', munin: true, nudges: true, followUp: true, followUpMins: 60 },
});
let state = load();
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaultState(), ...JSON.parse(raw), settings: { ...defaultState().settings, ...JSON.parse(raw).settings } };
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
  ({ today: renderToday, plan: renderPlan, guide: renderGuide, settings: renderSettings })[view](main);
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
  state.energy[dayKey()] = v; showAllOnLowDay = false; save(); render();
  munin.say(pick(v === 'low' ? MUNIN.lowEnergy : v === 'good' ? MUNIN.goodEnergy : MUNIN.okayEnergy), { mood: v === 'low' ? 'calm' : 'happy' });
}
function complete(id) {
  const k = dayKey();
  if (!isDone(id)) list(state.done, k).push(id);
  state.skipped[k] = (state.skipped[k] || []).filter(x => x !== id);
  save(); render();
  const energy = state.energy[k];
  const visible = todaysTasks().filter(t => energy !== 'low' || showAllOnLowDay || t.essential);
  const allDone = visible.length && visible.every(t => isDone(t.id) || isSkipped(t.id));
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
      if (rounds >= 6) { running = false; txt.textContent = 'Godt jobbet 💙'; c.className = 'breath-circle'; return; }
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
      state = { ...defaultState(), ...data, settings: { ...defaultState().settings, ...data.settings } };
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
