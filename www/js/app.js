import { CATEGORIES, TEMPLATES, MUNIN, AFFIRMATIONS, GUIDE, XP, LEVEL_TITLES, AVATARS, UNLOCKS, LEVEL_UP,
  MENU, TOGETHER_LINES, TIDY_STEPS, TREASURES, INTRO, HUGIN } from './content.js';
import { Munin, RAVEN_SVG, HUGIN_SVG } from './munin.js';
import * as notify from './notify.js';

/* ---------------- storage ---------------- */
const VERSION = 'v1.17'; // vises nederst i Innstillinger
const KEY = 'munin.v1';
const defaultState = () => ({
  onboarded: false,
  introSeen: false,
  tasks: [],
  done: {},      // { 'YYYY-MM-DD': [taskId] }
  skipped: {},   // { 'YYYY-MM-DD': [taskId] }
  energy: {},    // { 'YYYY-MM-DD': 'low' | 'okay' | 'good' }
  reminded: {},  // { 'YYYY-MM-DD': { taskId: count } }
  breaths: {},   // { 'YYYY-MM-DD': antall fullførte pusteøvelser }
  sessions: {},  // { 'YYYY-MM-DD': { together: n, tidy: n } }
  comebacks: {}, // { 'YYYY-MM-DD': true } – velkommen tilbake-bonus
  lastOpen: '', eveningShown: '',
  talks: {},     // { 'YYYY-MM-DD': n } – ganger du har skrevet til Hugin (teksten lagres aldri)
  muninPos: null,
  huginPos: null,   // egen plassering etter at Hugin er dratt
  character: { avatar: '🦊', gear: [], seenLevel: 1, seed: 0 },
  settings: { name: '', munin: true, hugin: true, nudges: true, followUp: true, followUpMins: 60 },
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
const isNight = () => { const h = new Date().getHours(); return h >= 23 || h < 6; };
const totalDone = () => Object.values(state.done).reduce((n, a) => n + a.length, 0);
function daysShowedUp() {
  return Object.values(state.done).filter(a => a.length).length;
}

/* ---------------- XP og nivåer ---------------- */
// XP regnes ut fra det du har gjort, så den blir alltid riktig (og kan ikke «forsvinne»).
function xpForDay(k) {
  const tasks = (state.done[k] || []).length;
  let xp = tasks * XP.task + (tasks ? XP.firstOfDay : 0)
    + (state.energy[k] ? XP.checkIn : 0)
    + Math.min(3, state.breaths[k] || 0) * XP.breathe
    + Math.min(3, state.sessions[k]?.together || 0) * XP.together
    + Math.min(2, state.sessions[k]?.tidy || 0) * XP.tidy
    + Math.min(1, state.talks[k] || 0) * XP.hugin;
  if (state.energy[k] === 'low') xp *= XP.lowDayMultiplier;
  return xp + (state.comebacks[k] ? XP.comeback : 0);
}
function totalXP() {
  const days = new Set([...Object.keys(state.done), ...Object.keys(state.energy), ...Object.keys(state.breaths),
    ...Object.keys(state.sessions), ...Object.keys(state.comebacks), ...Object.keys(state.talks)]);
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
// quiet: vis bare XP-en nå, og spar nivå-feiringen til neste gang (brukes når øyeblikket ikke passer).
function gainXP(before, quiet = false) {
  const after = levelInfo();
  const gained = after.xp - before.xp;
  if (gained > 0) floatXP(gained);
  if (quiet) return false;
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

/* ---------------- Munins reir ---------------- */
// Skatt nr. i bestemmes av et fast frø, så reiret blir likt hver gang (og tåler «angre»).
function ensureSeed() { if (!state.character.seed) state.character.seed = Math.floor(Math.random() * 2147483646) + 1; }
function rnd(i) {
  let x = (state.character.seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
function treasureAt(i) {
  const r = rnd(i * 2);
  const rarity = r < 0.06 ? 'rare' : r < 0.30 ? 'uncommon' : 'common';
  const pool = TREASURES.filter(t => t.rarity === rarity);
  return pool[Math.floor(rnd(i * 2 + 1) * pool.length)];
}
const nestItems = () => Array.from({ length: totalDone() }, (_, i) => treasureAt(i));

/* ---------------- Munin ---------------- */
const munin = new Munin($('#munin'));
munin.setEnabled(state.settings.munin);
munin.onTap(() => {
  if (munin.open) { munin.hide(); return; }
  muninMenu(isNight() ? 'Mm…? Kra. Jeg er våken. ' : '');
});
function muninMenu(prefix = '') {
  munin.say(prefix + pick(MENU.open), { menu: true, mood: 'curious', actions: [
    { label: '🐾 Gi meg én liten ting', onClick: () => oneSmallThing() },
    { label: '🧹 Rydd med meg i 5 minutter', onClick: () => openSession('tidy') },
    { label: '🌬️ Pust sammen med meg', onClick: () => openSession('breathe') },
    { label: '☕ Jeg trenger en pause', onClick: () => openSession('pause') },
    { label: '🪫 Jeg orker ingenting i dag', onClick: cantToday },
    { label: '🌿 Fly med meg', onClick: startFly },
    { label: '💬 Snakk litt med meg', onClick: chat },
    { label: '🤍 Klapp Munin', onClick: () => { munin.hearts(); munin.say(pick(MENU.pet), { mood: 'happy', duration: 4000 }); } },
  ] });
}
// Velger én oppgave for deg, så du slipper å velge selv.
let offered = 0;
function oneSmallThing() {
  const open = todaysTasks().filter(t => !isDone(t.id) && !isSkipped(t.id))
    .sort((a, b) => (b.essential ? 1 : 0) - (a.essential ? 1 : 0) || (b.tiny ? 1 : 0) - (a.tiny ? 1 : 0));
  if (!open.length) { munin.say('Det er ingenting åpent på lista akkurat nå. Da kan du hvile med god samvittighet.', { mood: 'calm', duration: 7000 }); return; }
  const t = open[offered++ % open.length];
  munin.say(`Hva med denne?\n${t.icon} ${t.title}` + (t.tiny ? `\nMinste versjon: ${t.tiny}` : ''), { mood: 'curious', actions: [
    { label: 'Vi gjør det sammen', primary: true, onClick: () => openSession('together', t) },
    { label: 'Allerede gjort ✓', onClick: () => complete(t.id) },
    ...(open.length > 1 ? [{ label: 'En annen', onClick: () => oneSmallThing() }] : []),
    { label: 'Ikke nå' },
  ] });
}
function cantToday() {
  const k = dayKey();
  if (state.energy[k] !== 'low') { const before = levelInfo(); state.energy[k] = 'low'; showAllOnLowDay = false; save(); render(); gainXP(before, true); }
  munin.say('Det er lov. I dag er det nok å være til. Jeg har satt dagen til skånsom modus og gjemt alt som kan vente. Vil du gjøre noe bitte lite sammen med meg, eller bare sitte her?', { mood: 'calm', actions: [
    { label: 'Pust sammen med meg', primary: true, onClick: () => openSession('breathe') },
    { label: 'Jeg trenger noen å snakke med', onClick: () => openGuide('help') },
    { label: 'Bare sitt her', onClick: () => munin.say('Da sitter jeg her. Så lenge du vil.', { mood: 'calm', duration: 8000 }) },
  ] });
}
function chat() {
  munin.say(Math.random() < 0.5 ? pick(MUNIN.idle) : pick(AFFIRMATIONS), { mood: 'calm', actions: [{ label: 'En til', onClick: chat }, { label: 'Takk, Munin' }] });
}
function openGuide(id) {
  go('guide');
  const d = $('#g-' + id); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth' }); }
}

// Gir en ekstra Munin-tegning (i økter og flyging) det samme utstyret som han har på seg.
function showGearIn(el) {
  const lvl = levelInfo().level;
  el.querySelectorAll('[data-gear]').forEach(g => {
    const u = UNLOCKS.find(x => x.id === g.dataset.gear);
    g.style.display = state.character.gear.includes(g.dataset.gear) && u.level <= lvl ? '' : 'none';
  });
}

/* ---------------- Hugin – lytter til følelser ---------------- */
// Hugin sitter nede til venstre. Du skriver hva du føler, og han anerkjenner og normaliserer.
// Alt skjer i nettleseren: teksten lagres ikke og sendes ingen steder.
const huginRoot = $('#hugin');
function setupHugin() {
  huginRoot.innerHTML = `<button class="hugin-bird" aria-label="Hugin – trykk for å skrive hva du føler, dra for å flytte">${HUGIN_SVG}<span class="hugin-tag">Hugin</span></button>`;
  const bird = $('.hugin-bird', huginRoot);
  let dragged = false;
  bird.addEventListener('click', () => { if (dragged) { dragged = false; return; } openHugin(); });
  // Dra for å flytte, akkurat som Munin.
  let start = null;
  bird.addEventListener('pointerdown', (e) => {
    const r = bird.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false };
  });
  window.addEventListener('pointermove', (e) => {
    if (!start) return;
    if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) return;
    if (!start.moved) { start.moved = true; huginRoot.classList.add('dragging'); }
    state.huginPos = { x: e.clientX - start.ox, y: e.clientY - start.oy };
    setHuginPosition(state.huginPos);
  });
  const end = () => {
    if (!start) return;
    if (start.moved) {
      dragged = true; setTimeout(() => { dragged = false; }, 60);
      huginRoot.classList.remove('dragging');
      save();
    }
    start = null;
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  window.addEventListener('resize', () => setHuginPosition(state.huginPos));
  setHuginPosition(state.huginPos);
  const blink = () => { bird.classList.add('blink'); setTimeout(() => bird.classList.remove('blink'), 160); setTimeout(blink, 3000 + Math.random() * 4500); };
  setTimeout(blink, 2600);
  huginRoot.hidden = !state.settings.hugin;
}
/** Plasser Hugin et bestemt sted ({x, y} = øvre venstre hjørne), eller null for standardplassen. */
function setHuginPosition(pos) {
  const s = huginRoot.style, bird = $('.hugin-bird', huginRoot);
  if (!pos) { s.left = s.right = s.top = s.bottom = ''; huginRoot.classList.remove('moved'); return; }
  const w = bird.offsetWidth || 62, h = bird.offsetHeight || 68;
  const x = Math.max(0, Math.min(innerWidth - w, pos.x)), y = Math.max(0, Math.min(innerHeight - h, pos.y));
  const left = x + w / 2 < innerWidth / 2, top = y < innerHeight / 2;
  huginRoot.classList.add('moved');
  s.left = left ? x + 'px' : 'auto'; s.right = left ? 'auto' : (innerWidth - x - w) + 'px';
  s.top = top ? y + 'px' : 'auto'; s.bottom = top ? 'auto' : (innerHeight - y - h) + 'px';
}
function analyzeFeelings(text) {
  const t = ' ' + text.toLowerCase() + ' ';
  if (new RegExp(HUGIN.crisis, 'i').test(t)) return { crisis: true };
  let found = HUGIN.feelings.map(f => ({ f, n: (t.match(new RegExp(f.re, 'g')) || []).length }))
    .filter(x => x.n).sort((a, b) => b.n - a.n).map(x => x.f);
  // «blir aldri bedre» og «ikke bra» skal ikke leses som at noe er bra.
  if (found.length > 1 || /(ikke|aldri|ingenting|lite)\s+(\S+\s+){0,2}(bedre|bra|glad|fint|forn[øo]yd|stolt)/.test(t)) found = found.filter(f => f.id !== 'good');
  return { feelings: found.slice(0, 2) };
}
const HUGIN_ACTIONS = {
  breathe: () => openSession('breathe'), pause: () => openSession('pause'), home: () => openSession('tidy'),
  tiny: () => oneSmallThing(), ground: () => openGuide('ground'), thoughts: () => openGuide('thoughts'),
  help: () => openGuide('help'), hygiene: () => openGuide('hygiene'),
};
function openHugin() {
  if (sess || fly || intro) return;
  munin.hide();
  const dlg = $('#huginDlg');
  dlg.innerHTML = `
    <div class="hg">
      <div class="hg-head">
        <div class="hg-bird">${HUGIN_SVG}</div>
        <div><h2>Hugin lytter</h2><p class="muted small">Det du skriver lagres ikke og sendes ingen steder.</p></div>
        <button class="ghost hg-close" aria-label="Lukk">✕</button>
      </div>
      <div class="hg-log" role="log" aria-live="polite"></div>
      <form class="hg-form">
        <div class="chips hg-chips">${HUGIN.feelings.map(f => `<button type="button" class="chip" data-feel="${f.id}">${esc(f.label)}</button>`).join('')}</div>
        <textarea name="t" rows="2" maxlength="1500" placeholder="Akkurat nå føler jeg …" aria-label="Skriv hva du føler"></textarea>
        <div class="hg-send"><button type="button" class="link" id="hgHelp">Trenger du et menneske nå?</button><button type="submit" class="primary">Si det til Hugin</button></div>
      </form>
      <p class="note">Hugin kjenner igjen ord og svarer med ferdigskrevne setninger. Han er ikke et menneske eller en terapeut.</p>
    </div>`;
  const log = $('.hg-log', dlg), form = $('form', dlg), ta = form.t;
  // Svar fra Hugin rulles slik at du ser starten av svaret; dine egne meldinger rulles helt ned.
  const add = (who, html) => {
    const d = Object.assign(document.createElement('div'), { className: 'hg-msg ' + who, innerHTML: html });
    log.appendChild(d);
    log.scrollTop = who.startsWith('hg-bot') && !who.includes('typing') ? d.offsetTop - log.offsetTop - 6 : log.scrollHeight;
    return d;
  };
  const go2 = (fn) => { dlg.close(); fn(); };
  const reply = (a) => {
    const wait = add('hg-bot typing', '<p>…</p>');
    setTimeout(() => {
      wait.remove();
      if (a.crisis) {
        // Tanker om selvmord eller selvskading: ingen «normalisering», bare omsorg og veien til et menneske.
        add('hg-bot crisis', HUGIN.crisisText.map(p => `<p>${esc(p)}</p>`).join('') + `
          <div class="hg-phones">
            <a href="tel:116123"><b>116 123</b><span>Mental Helse – hjelpetelefonen, døgnåpen</span></a>
            <a href="tel:22400040"><b>22 40 00 40</b><span>Kirkens SOS, døgnåpen</span></a>
            <a href="tel:116117"><b>116 117</b><span>Legevakt</span></a>
            <a href="tel:113" class="urgent"><b>113</b><span>Akutt fare</span></a>
          </div><p>${esc(HUGIN.crisisAfter)}</p>`);
        return;
      }
      if (!a.feelings.length) { add('hg-bot', HUGIN.fallback.map(p => `<p>${esc(p)}</p>`).join('')); return; }
      const [f1, f2] = a.feelings;
      const paras = [
        `Det høres ut som ${f1.phrase}${f2 ? `, og at ${f2.phrase}` : ''}. ${pick(f1.validate)}`,
        pick(f1.normalize), f2 ? pick(f2.normalize) : '', f1.suggest.text,
      ].filter(Boolean);
      const m = add('hg-bot', paras.map(p => `<p>${esc(p)}</p>`).join('')
        + (HUGIN_ACTIONS[f1.suggest.action] ? `<button class="primary small" data-act="${f1.suggest.action}">${esc(f1.suggest.label)}</button>` : ''));
      $('[data-act]', m)?.addEventListener('click', (e) => go2(HUGIN_ACTIONS[e.currentTarget.dataset.act]));
      // Å sette ord på noe gir litt XP én gang om dagen (vises ikke her, for ikke å forstyrre).
      state.talks[dayKey()] = (state.talks[dayKey()] || 0) + 1; save();
    }, 700);
  };
  add('hg-bot', `<p>${esc(HUGIN.hello)}</p>`);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = ta.value.trim(); if (!text) { ta.focus(); return; }
    add('me', `<p>${esc(text)}</p>`); ta.value = '';
    reply(analyzeFeelings(text));
  });
  dlg.querySelectorAll('[data-feel]').forEach(b => b.addEventListener('click', () => {
    const f = HUGIN.feelings.find(x => x.id === b.dataset.feel);
    add('me', `<p>${esc(f.label)}</p>`); reply({ feelings: [f] });
  }));
  $('#hgHelp', dlg).addEventListener('click', () => go2(HUGIN_ACTIONS.help));
  $('.hg-close', dlg).addEventListener('click', () => dlg.close());
  dlg.showModal();
  dlg.addEventListener('close', () => { if (view === 'me' || view === 'today') render(); }, { once: true });
}

/* ---------------- Introduksjon ---------------- */
// En kort, animert omvisning som spiller av seg selv første gang. Kan hoppes over og ses igjen fra Innstillinger.
let intro = null;
function introArt(kind) {
  const pill = (t, cls = '') => `<span class="i-pill ${cls}">${t}</span>`;
  return ({
    hello: `<div class="i-wave">👋</div>`,
    odin: `<div class="i-row">${pill('Hugin · «tanke»')}${pill('Munin · «minne»')}</div>`,
    roles: `<div class="i-col">${pill('Munin <b>husker og heier</b>')}${pill('Hugin <b>lytter og betrygger</b>')}</div>`,
    huginChat: `<div class="i-chat"><p class="me">Jeg skammer meg over rotet hjemme</p><p class="bot">Veldig mange som har det tungt, sliter med akkurat det. Det betyr ikke at du er lat.</p></div>`,
    why: `<div class="i-row">${pill('🪥 Kroppspleie')}${pill('🏠 Et ryddig hjem')}${pill('🌱 Deg selv')}</div>
      <div class="i-note">Små steg · ingen skyld · i ditt tempo</div>`,
    xpHow: `<div class="i-col">${pill(`✅ Fullført oppgave <b>+${XP.task} XP</b>`)}${pill(`🔋 Energisjekk <b>+${XP.checkIn} XP</b>`)}${pill(`▶ Gjør det sammen <b>+${XP.together} XP</b>`)}${pill(`🪫 Tung dag <b>alt ×${XP.lowDayMultiplier}</b>`, 'hl')}</div>`,
    grow: `<div class="i-grow">${[18, 30, 26, 44, 40, 62, 80].map((h, n) => `<i style="height:${h}%;animation-delay:${n * .18}s"></i>`).join('')}</div>
      <div class="i-note">Uke for uke – i sløyfer, men oppover</div>`,
    today: `<div class="i-row">${pill('🪫 Lav', 'hl')}${pill('🙂 Grei')}${pill('⚡ God')}</div>
      <div class="i-task"><span class="i-check">✓</span><span>🪥 Puss tennene<small>🐾 Minste versjon: 30 sekunder teller</small></span></div>`,
    skip: `<div class="i-task"><span class="i-check off"></span><span>🚿 Dusj</span>${pill('Ikke i dag', 'hl')}</div>
      <div class="i-note">💤 Hvile er også et valg</div>`,
    together: `<div class="i-timer">2:00</div><div class="i-row">${pill('▶ Gjør det sammen', 'hl')}</div>`,
    xp: `<div class="i-xp"><b>Nivå 2 · Fjærlett</b><span class="xp-bar big"><span></span></span></div>
      <div class="i-treasures"><span>🪙</span><span>🔑</span><span>🐚</span><span>💎</span></div>`,
    menu: `<div class="i-col">${pill('🐾 Gi meg én liten ting')}${pill('🧹 Rydd med meg i 5 minutter')}${pill('☕ Jeg trenger en pause')}${pill('🌿 Fly med meg')}</div>`,
    guide: `<div class="i-col">${pill('🌬️ Pusteøvelse')}${pill('🌿 Jording: 5-4-3-2-1')}${pill('🤝 Noen å snakke med', 'hl')}</div>`,
  })[kind] || '';
}
function openIntro() {
  if (intro) return;
  munin.hide();
  const el = document.createElement('div');
  el.className = 'intro';
  el.innerHTML = `
    <div class="i-bars">${INTRO.map(() => '<span><i></i></span>').join('')}</div>
    <button class="i-skip ghost small">Hopp over</button>
    <div class="i-scene">
      <div class="i-art"></div>
      <div class="i-bird"></div>
      <h2 class="i-title"></h2>
      <p class="i-text" role="status" aria-live="polite"></p>
    </div>
    <div class="i-nav">
      <button class="ghost" id="iBack">Tilbake</button>
      <button class="ghost" id="iPause">Pause</button>
      <button class="primary" id="iNext">Neste</button>
    </div>`;
  document.body.appendChild(el); document.body.classList.add('in-intro');
  const st = intro = { el, i: 0, elapsed: 0, paused: false, last: performance.now() };
  const bars = [...el.querySelectorAll('.i-bars i')];
  const show = (i) => {
    st.i = Math.max(0, Math.min(INTRO.length - 1, i)); st.elapsed = 0; st.last = performance.now();
    const sc = INTRO[st.i], last = st.i === INTRO.length - 1;
    $('.i-art', el).innerHTML = introArt(sc.art);
    $('.i-title', el).textContent = sc.title; $('.i-text', el).textContent = sc.text;
    $('#iNext', el).textContent = last ? 'La oss begynne' : 'Neste';
    $('#iBack', el).style.visibility = st.i ? '' : 'hidden';
    // Hvem som vises og snakker: Munin, Hugin eller begge (da ser de mot hverandre).
    const who = sc.who || 'munin';
    const hug = `<div class="i-b"><div class="i-svg">${HUGIN_SVG}</div><span class="hugin-tag">Hugin</span></div>`;
    const mun = `<div class="i-b ${who === 'both' ? 'flip' : ''}"><div class="i-svg">${RAVEN_SVG}</div><span class="munin-tag">Munin</span></div>`;
    const birdBox = $('.i-bird', el);
    birdBox.className = 'i-bird who-' + who;
    birdBox.innerHTML = who === 'both' ? hug + mun : who === 'hugin' ? hug : mun;
    // Munin viser fram litt utstyr i XP-scenen.
    el.querySelectorAll('.i-bird [data-gear]').forEach(g => { g.style.display = sc.art === 'xp' && ['scarf', 'crown'].includes(g.dataset.gear) ? '' : 'none'; });
    const scene = $('.i-scene', el); scene.classList.remove('in'); void scene.offsetWidth; scene.classList.add('in');
    bars.forEach((b, n) => { b.style.width = n < st.i ? '100%' : '0%'; });
  };
  st.timer = setInterval(() => {
    const now = performance.now();
    if (!st.paused && !document.hidden) st.elapsed += now - st.last;
    st.last = now;
    const dur = INTRO[st.i].secs * 1000;
    bars[st.i].style.width = Math.min(100, st.elapsed / dur * 100) + '%';
    // Siste scene blir stående til du trykker selv.
    if (st.elapsed >= dur && st.i < INTRO.length - 1) show(st.i + 1);
  }, 100);
  const next = () => (st.i === INTRO.length - 1 ? closeIntro() : show(st.i + 1));
  $('#iNext', el).addEventListener('click', next);
  $('#iBack', el).addEventListener('click', () => show(st.i - 1));
  $('#iPause', el).addEventListener('click', (e) => { st.paused = !st.paused; e.currentTarget.textContent = st.paused ? 'Spill av' : 'Pause'; });
  $('.i-skip', el).addEventListener('click', closeIntro);
  st.onKey = (e) => { if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') show(st.i - 1); else if (e.key === 'Escape') closeIntro(); };
  document.addEventListener('keydown', st.onKey);
  show(0);
}
function closeIntro() {
  if (!intro) return;
  clearInterval(intro.timer); document.removeEventListener('keydown', intro.onKey);
  intro.el.remove(); intro = null; document.body.classList.remove('in-intro');
  state.introSeen = true; save();
  if (!state.onboarded) munin.say('Kra! Hyggelig å treffe deg. Velg bare noen få ting – vi begynner i det små.', { mood: 'happy', duration: 9000 });
}

/* ---------------- Fly med meg ---------------- */
// Du holder en grein med pekeren (eller fingeren). Munin flyr etter og lander når greina holdes stille.
const BRANCH_SVG = `<svg width="200" height="50" viewBox="0 0 200 50" aria-hidden="true">
  <path d="M8 24 C50 16 120 26 192 20" stroke="#7a5230" stroke-width="9" stroke-linecap="round" fill="none"/>
  <path d="M8 24 C50 16 120 26 192 20" stroke="#96693e" stroke-width="3" stroke-linecap="round" fill="none" transform="translate(0 -2)"/>
  <path d="M150 21 C158 30 166 36 176 38" stroke="#7a5230" stroke-width="5" stroke-linecap="round" fill="none"/>
  <path d="M30 20 C22 6 36 2 44 10 C44 18 38 22 30 20 Z M176 38 C182 30 194 34 192 44 C186 48 178 46 176 38 Z M60 20 C58 8 70 6 74 14 C72 20 66 22 60 20 Z" fill="#5f9a5a"/>
</svg>`;
let fly = null;
function startFly() {
  if (fly || sess) return;
  const r = munin.bird.getBoundingClientRect();
  munin.hide();
  const el = document.createElement('div');
  el.className = 'fly';
  el.innerHTML = `
    <div class="fly-hud"><span class="fly-text" role="status" aria-live="polite">Flytt greina! Hold den stille, så prøver jeg å lande.</span><button class="primary small" id="flyStop">Ferdig</button></div>
    <div class="fly-branch">${BRANCH_SVG}</div>
    <div class="fly-bird"><div class="fly-flip">${RAVEN_SVG}</div></div>`;
  showGearIn(el);
  document.body.appendChild(el); document.body.classList.add('flying');
  const bird = $('.fly-bird', el), flip = $('.fly-flip', el), branch = $('.fly-branch', el), text = $('.fly-text', el);
  const now0 = performance.now();
  const st = fly = {
    el, pos: { x: r.left + r.width / 2, y: r.bottom }, vel: { x: 0, y: 0 },
    ptr: { x: innerWidth / 2, y: innerHeight / 2 }, lastMove: now0, t: now0,
    landed: false, landAt: null, landings: 0, face: 1, touch: false,
  };
  const onPtr = (e) => {
    if (e.target.closest('#flyStop')) return;
    if (Math.hypot(e.clientX - st.ptr.x, e.clientY - st.ptr.y) > 3) st.lastMove = performance.now();
    st.ptr = { x: e.clientX, y: e.clientY }; st.touch = e.pointerType === 'touch';
  };
  el.addEventListener('pointermove', onPtr); el.addEventListener('pointerdown', onPtr);
  st.onKey = (e) => { if (e.key === 'Escape') stopFly(); };
  document.addEventListener('keydown', st.onKey);
  $('#flyStop', el).addEventListener('click', stopFly);

  const MAX = 560; // toppfart i piksler per sekund
  const frame = (now) => {
    if (fly !== st) return;
    const dt = Math.min(0.05, (now - st.t) / 1000); st.t = now;
    // Der Munin skal sitte: litt til venstre for pekeren (og over fingeren på berøringsskjerm).
    const perch = { x: st.ptr.x - 46, y: st.ptr.y - (st.touch ? 64 : 4) };
    branch.style.transform = `translate(${perch.x - 104}px, ${perch.y - 20}px)`;
    const dx = perch.x - st.pos.x, dy = perch.y - st.pos.y, dist = Math.hypot(dx, dy);
    if (st.landed) {
      // Han blir sittende ved små bevegelser, men letter hvis greina flyttes ordentlig.
      if (Math.hypot(perch.x - st.landAt.x, perch.y - st.landAt.y) > 40) {
        st.landed = false; bird.classList.remove('landed');
        text.textContent = pick(['Hei! Greina mi! Jeg kommer!', 'Kra! Vent på meg!', 'Opp igjen! Dette er gøy.']);
      } else st.pos = { ...perch };
    } else {
      const sp = Math.min(MAX, dist * 4.5), k = Math.min(1, dt * 5);
      st.vel.x += ((dist ? dx / dist * sp : 0) - st.vel.x) * k;
      st.vel.y += ((dist ? dy / dist * sp : 0) - st.vel.y) * k;
      st.pos.x += st.vel.x * dt; st.pos.y += st.vel.y * dt;
      if (Math.abs(st.vel.x) > 25) st.face = st.vel.x > 0 ? 1 : -1;
      if (dist < 12 && now - st.lastMove > 450) {
        st.landed = true; st.landAt = { ...perch }; st.pos = { ...perch }; st.vel = { x: 0, y: 0 }; st.landings++;
        bird.classList.add('landed');
        text.textContent = `${pick(['Landet! 🎉', 'Kra! Tok den!', 'Perfekt landing.', 'Der satt den!'])} (${st.landings})`;
        heartsAt(st.pos.x, st.pos.y - 70);
      }
    }
    const bob = st.landed ? 0 : Math.sin(now / 130) * 4;
    const tilt = st.landed ? 0 : Math.max(-16, Math.min(16, Math.abs(st.vel.x) / MAX * 16));
    bird.style.transform = `translate(${st.pos.x - 39}px, ${st.pos.y - 86 + bob}px)`;
    flip.style.transform = `scaleX(${st.face}) rotate(${tilt}deg)`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
function stopFly() {
  if (!fly) return;
  const n = fly.landings;
  document.removeEventListener('keydown', fly.onKey);
  fly.el.remove(); fly = null; document.body.classList.remove('flying');
  munin.say(n ? `Det var gøy! ${n} ${n === 1 ? 'landing' : 'landinger'}. Takk for flyturen. Kra!` : 'Godt å strekke på vingene. Takk for flyturen!', { mood: 'happy', duration: 6000 });
}
function heartsAt(x, y, n = 4) {
  for (let i = 0; i < n; i++) {
    const h = Object.assign(document.createElement('span'), { className: 'heart', textContent: ['💜', '🤍', '💙'][i % 3] });
    h.style.left = x - 30 + Math.random() * 50 + 'px'; h.style.top = y + 'px'; h.style.animationDelay = i * 110 + 'ms';
    document.body.appendChild(h); setTimeout(() => h.remove(), 2200);
  }
}

/* ---------------- Økter: gjør det sammen, pause, rydd med Munin ---------------- */
let sess = null;
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function bumpSession(kind) { const d = (state.sessions[dayKey()] ||= {}); d[kind] = (d[kind] || 0) + 1; }
function closeSession() {
  if (!sess) return;
  clearInterval(sess.timer); sess.el.remove(); sess = null;
  document.body.classList.remove('in-session');
}
function openSession(kind, task) {
  closeSession(); munin.hide();
  const el = document.createElement('div');
  el.className = 'session ' + kind;
  el.innerHTML = `
    <button class="s-close ghost" aria-label="Lukk">✕</button>
    <p class="s-say" role="status" aria-live="polite"></p>
    <div class="s-stage"><div class="s-bird">${RAVEN_SVG}</div><span class="s-prop"></span></div>
    <h2 class="s-title"></h2>
    <p class="s-sub muted"></p>
    <ol class="s-steps"></ol>
    <div class="s-timer"></div>
    <div class="s-progress"><div></div></div>
    <div class="s-actions"></div>`;
  showGearIn(el);
  document.body.appendChild(el); document.body.classList.add('in-session');
  sess = { el, kind, task, start: Date.now(), step: 0, line: 0 };
  $('.s-close', el).addEventListener('click', () => ({ together: () => finishTogether(false), tidy: () => finishTidy(), pause: closeSession, breathe: closeSession })[kind]());
  ({ together: startTogether, tidy: startTidy, pause: startPause, breathe: startBreathe })[kind]();
}
function sUI({ title, sub, say, prop, actions }) {
  const set = (sel, v) => { if (v !== undefined) $(sel, sess.el).textContent = v; };
  set('.s-title', title); set('.s-sub', sub); set('.s-say', say); set('.s-prop', prop);
  if (actions) {
    const box = $('.s-actions', sess.el); box.innerHTML = '';
    for (const a of actions) {
      const b = Object.assign(document.createElement('button'), { textContent: a.label, className: a.primary ? 'primary' : '' });
      b.addEventListener('click', a.onClick); box.appendChild(b);
    }
  }
}
// Nedtelling som tåler at fanen ligger i bakgrunnen (regner fra klokka, ikke fra antall tikk).
function sRun(secs, onTick, onEnd) {
  clearInterval(sess.timer);
  sess.total = secs; sess.end = Date.now() + secs * 1000;
  const tick = () => {
    if (!sess) return;
    const left = Math.max(0, Math.ceil((sess.end - Date.now()) / 1000));
    $('.s-timer', sess.el).textContent = fmt(left);
    $('.s-progress div', sess.el).style.width = (1 - left / sess.total) * 100 + '%';
    onTick?.(sess.total - left);
    if (left <= 0) { clearInterval(sess.timer); onEnd(); }
  };
  sess.timer = setInterval(tick, 250); tick();
}

function startTogether(again) {
  const t = sess.task; sess.line = 0; sess.ranFull = sess.ranFull || false;
  sUI({
    title: `${t.icon} ${t.title}`, prop: t.icon,
    sub: t.tiny ? `Minste versjon: ${t.tiny}` : 'Bare to minutter. Du trenger ikke bli ferdig.',
    say: again === true ? 'To minutter til. Jeg blir her.' : 'Vi gjør det sammen. Klokka går – du starter når du er klar.',
    actions: [{ label: 'Ferdig! ✓', primary: true, onClick: () => finishTogether(true) }, { label: 'Stopp – det holder', onClick: () => finishTogether(false) }],
  });
  sRun(120, (elapsed) => {
    const i = Math.floor(elapsed / 24);
    if (i > sess.line && TOGETHER_LINES[i - 1]) { sess.line = i; sUI({ say: TOGETHER_LINES[i - 1] }); }
  }, () => {
    sess.ranFull = true;
    sUI({ say: 'To minutter er gått! Det teller, uansett hvor langt du kom.', actions: [
      { label: 'Ferdig! ✓', primary: true, onClick: () => finishTogether(true) },
      { label: 'To minutter til', onClick: () => startTogether(true) },
      { label: 'Det holder for nå', onClick: () => finishTogether(false) },
    ] });
  });
}
function finishTogether(done) {
  const task = sess.task;
  const tried = done || sess.ranFull || Date.now() - sess.start > 30000;
  const before = levelInfo();
  if (tried) bumpSession('together');
  closeSession();
  if (done) { complete(task.id, before); return; }
  save(); render();
  if (!gainXP(before)) munin.say(tried ? 'Du prøvde, og det teller. Oppgaven står der til du er klar – eller ikke.' : 'Helt greit. Vi kan prøve igjen en annen gang.', { mood: 'calm', duration: 6000 });
}

function startPause() {
  sUI({ title: 'Pause', prop: '☕', sub: 'Ingenting å gjøre akkurat nå. Bare vær her.', say: 'Jeg hviler sammen med deg.',
    actions: [{ label: 'Jeg er klar igjen', primary: true, onClick: endPause }] });
  sRun(300, null, () => sUI({ say: 'Pausen er over. Ta en til hvis du trenger det.', actions: [
    { label: 'Ferdig', primary: true, onClick: endPause }, { label: 'Fem minutter til', onClick: startPause }] }));
}
function endPause() { closeSession(); munin.say('Velkommen tilbake. Ingen hast.', { mood: 'calm', duration: 5000 }); }

// Pusteøvelse: 4 inn, 4 hold, 6 ut, 2 hvil – seks runder (ca. 1½ minutt).
const BREATH = [['Pust inn…', 4, 'grow'], ['Hold', 4, 'hold'], ['Pust ut…', 6, 'shrink'], ['Hvil', 2, 'rest']];
const BREATH_ROUNDS = 6;
function startBreathe() {
  const el = sess.el;
  if (!$('.breath-circle', el)) $('.s-stage', el).insertAdjacentHTML('afterend', '<div class="breather"><div class="breath-circle"><span></span></div></div>');
  // Små luftpust som kommer ut av nebbet når han puster ut.
  if (!$('.s-air', el)) $('.s-stage', el).insertAdjacentHTML('beforeend', '<span class="s-air" aria-hidden="true"><i></i><i></i><i></i></span>');
  const c = $('.breath-circle', el), label = $('span', c), bird = $('.s-bird', el);
  sUI({ title: 'Pust med Munin', prop: '',
    sub: 'Rolig pust med lang utpust kan roe kroppen når du er stresset, urolig eller har tankekjør.',
    say: 'Sitt godt. Følg sirkelen – jeg puster sammen med deg.',
    actions: [{ label: 'Stopp – det holder', onClick: closeSession }] });
  const total = BREATH_ROUNDS * BREATH.reduce((n, b) => n + b[1], 0);
  let i = 0, round = 0, spent = 0;
  const me = sess;
  const step = () => {
    if (sess !== me) return;
    if (round >= BREATH_ROUNDS) { finishBreathe(); return; }
    const [text, secs, cls] = BREATH[i];
    label.textContent = text;
    c.className = 'breath-circle ' + cls; c.style.setProperty('--dur', secs + 's');
    bird.className = 's-bird ' + cls; bird.style.setProperty('--dur', secs + 's');
    $('.s-timer', el).textContent = `Runde ${round + 1} av ${BREATH_ROUNDS}`;
    $('.s-progress div', el).style.width = (spent / total) * 100 + '%';
    spent += secs; i = (i + 1) % BREATH.length; if (i === 0) round++;
    sess.timer = setTimeout(step, secs * 1000);
  };
  label.textContent = 'Klar?'; c.className = 'breath-circle'; $('.s-timer', el).textContent = '';
  sess.timer = setTimeout(step, 2500);
}
function finishBreathe() {
  const el = sess.el, before = levelInfo(), k = dayKey();
  state.breaths[k] = (state.breaths[k] || 0) + 1; save();
  $('.s-progress div', el).style.width = '100%'; $('.s-timer', el).textContent = '';
  $('.breath-circle', el).className = 'breath-circle'; $('.breath-circle span', el).textContent = '💙';
  $('.s-bird', el).className = 's-bird';
  if (state.breaths[k] <= 3) gainXP(before, true);
  sUI({ say: 'Godt jobbet. Kjenn etter – ofte sitter skuldrene litt lavere nå.', actions: [
    { label: 'Ferdig', primary: true, onClick: () => { closeSession(); render(); gainXP(levelInfo()) ; munin.say('Fint at du tok deg tid til det.', { mood: 'calm', duration: 5000 }); } },
    { label: 'En runde til', onClick: startBreathe },
  ] });
}

function startTidy() {
  showTidyStep();
  sRun(TIDY_STEPS.length * 60, (elapsed) => {
    const i = Math.min(TIDY_STEPS.length - 1, Math.floor(elapsed / 60));
    if (i > sess.step) { sess.step = i; showTidyStep(); }
  }, () => finishTidy(true));
}
function showTidyStep() {
  const st = TIDY_STEPS[sess.step], last = sess.step === TIDY_STEPS.length - 1;
  sUI({ title: `${st.icon} ${st.title}`, sub: st.text, say: st.say, prop: st.icon, actions: [
    { label: last ? 'Ferdig! ✓' : 'Neste ▶', primary: true, onClick: () => {
      if (last) { finishTidy(true); return; }
      sess.step++; sess.end = Date.now() + (sess.total - sess.step * 60) * 1000; showTidyStep();
    } },
    { label: 'Stopp – det holder', onClick: () => finishTidy() },
  ] });
  $('.s-steps', sess.el).innerHTML = TIDY_STEPS.map((x, i) => `<li class="${i < sess.step ? 'done' : i === sess.step ? 'cur' : ''}">${x.icon}</li>`).join('');
}
function finishTidy(full) {
  const tried = full || sess.step > 0 || Date.now() - sess.start > 30000;
  const before = levelInfo();
  if (tried) bumpSession('tidy');
  closeSession(); save(); render();
  if (gainXP(before)) return;
  munin.say(full ? 'Ferdig! Nå stopper vi – på ordentlig. Rommet er litt lettere nå, og det er kanskje du også.'
    : tried ? 'Det holder! Alt du rakk, er gjort. Resten løper ingen steder.' : 'Helt greit. Vi tar det en annen gang.', { mood: full ? 'party' : 'calm', duration: 7000 });
}

// Munin peeks out of the way while the list scrolls.
let peekTimer;
$('#main').addEventListener('scroll', () => {
  if (!$('.munin-bubble').hidden) return;
  $('#munin').classList.add('peek'); $('#hugin').classList.add('peek');
  clearTimeout(peekTimer);
  peekTimer = setTimeout(() => { $('#munin').classList.remove('peek'); $('#hugin').classList.remove('peek'); }, 1400);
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
let affirmIdx = new Date().getDate(); // dagens setning først, «Neste» blar videre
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

    <section class="card affirm"><span class="quote-mark">“</span><p id="affirmText" aria-live="polite">${esc(AFFIRMATIONS[affirmIdx % AFFIRMATIONS.length])}</p>
      <button class="ghost small" id="affirmNext">Neste ›</button></section>

    <section class="card energy">
      <h2>Hvordan er energien i dag?</h2>
      <div class="energy-row">
        ${[['low', '🪫', 'Lav'], ['okay', '🙂', 'Grei'], ['good', '⚡', 'God']].map(([v, e, l]) =>
          `<button class="energy-btn ${energy === v ? 'sel' : ''}" data-energy="${v}"><span>${e}</span>${l}</button>`).join('')}
      </div>
      ${low ? `<p class="muted small">Skånsom modus: viser bare det viktigste, i minste versjon.${hidden ? ` <button class="link" id="showAll">Vis ${hidden} til</button>` : ''}</p>` : ''}
      ${energy === 'low' && showAllOnLowDay ? `<p class="muted small"><button class="link" id="showLess">Tilbake til skånsom modus</button></p>` : ''}
    </section>

    ${breathCard()}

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

    <button class="card tidy-card" id="tidyBtn"><span>🧹</span><span><b>Rydd med Munin</b><br><small class="muted">Fem minutter, ett steg om gangen. Så stopper vi.</small></span></button>

    <section class="card stats">
      <div><b>${daysShowedUp()}</b><span>dager du var med</span></div>
      <div><b>${totalDone()}</b><span>ting gjort totalt</span></div>
    </section>`;

  main.querySelectorAll('[data-energy]').forEach(b => b.addEventListener('click', () => setEnergy(b.dataset.energy)));
  $('#affirmNext', main).addEventListener('click', () => {
    affirmIdx++;
    const p = $('#affirmText', main);
    p.textContent = AFFIRMATIONS[affirmIdx % AFFIRMATIONS.length];
    p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
  });
  $('#showAll', main)?.addEventListener('click', () => { showAllOnLowDay = true; render(); });
  $('#showLess', main)?.addEventListener('click', () => { showAllOnLowDay = false; render(); });
  main.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  main.querySelectorAll('[data-done]').forEach(b => b.addEventListener('click', () => complete(b.dataset.done)));
  main.querySelectorAll('[data-undo]').forEach(b => b.addEventListener('click', () => undo(b.dataset.undo)));
  main.querySelectorAll('[data-skip]').forEach(b => b.addEventListener('click', () => skip(b.dataset.skip)));
  main.querySelectorAll('[data-together]').forEach(b => b.addEventListener('click', () => openSession('together', state.tasks.find(t => t.id === b.dataset.together))));
  $('#tidyBtn', main).addEventListener('click', () => openSession('tidy'));
  main.querySelectorAll('[data-breathe]').forEach(b => b.addEventListener('click', () => openSession('breathe')));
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
      ${!done && !skipped ? `<div class="task-actions">
        <button class="small soft" data-together="${t.id}">▶ Gjør det sammen</button>
        <button class="ghost small" data-skip="${t.id}" title="Hopp over i dag">Ikke i dag</button></div>` : ''}
    </div>
  </li>`;
}
function setEnergy(v) {
  const before = levelInfo();
  state.energy[dayKey()] = v; showAllOnLowDay = false; save(); render();
  if (gainXP(before)) return;
  munin.say(pick(v === 'low' ? MUNIN.lowEnergy : v === 'good' ? MUNIN.goodEnergy : MUNIN.okayEnergy)
    + (v === 'low' ? ' Og i dag teller alt dobbelt XP.' : ''), { mood: v === 'low' ? 'calm' : 'happy' });
}
function complete(id, before = levelInfo()) {
  const k = dayKey();
  const wasDone = isDone(id);
  if (!wasDone) list(state.done, k).push(id);
  state.skipped[k] = (state.skipped[k] || []).filter(x => x !== id);
  save(); render();
  const energy = state.energy[k];
  const visible = todaysTasks().filter(t => energy !== 'low' || showAllOnLowDay || t.essential);
  const allDone = visible.length && visible.every(t => isDone(t.id) || isSkipped(t.id));
  // Hver oppgave gir en skatt til reiret.
  let found = '';
  if (!wasDone) {
    const items = nestItems(), t = items[items.length - 1];
    const isNew = !items.slice(0, -1).includes(t);
    found = `\n${isNew ? 'Ny skatt til reiret' : 'Til reiret'}: ${t.icon} ${t.name}${t.rarity === 'rare' ? ' – den er sjelden! ✨' : ''}`;
  }
  if (gainXP(before)) return;
  munin.say(pick(allDone ? MUNIN.allDone : MUNIN.done) + found, { mood: allDone ? 'party' : 'happy', duration: 7000 });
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
          <button class="ghost small" data-edit="${t.id}">Endre</button>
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

    ${weekCard()}

    ${nestCard()}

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
        <li>🌬️ Pusteøvelse: <b>${XP.breathe} XP</b> (opptil 3 om dagen)</li>
        <li>▶ «Gjør det sammen» med Munin: <b>+${XP.together} XP</b> – også når du ikke blir ferdig</li>
        <li>🧹 «Rydd med Munin»: <b>${XP.tidy} XP</b></li>
        <li>🪶 Sette ord på noe til Hugin: <b>${XP.hugin} XP</b> (én gang om dagen)</li>
        <li>🪫 På dager med lite energi teller <b>alt dobbelt</b> – fordi det er tyngre da.</li>
        <li>↷ «Ikke i dag» koster ingenting. Du mister aldri XP for å hvile.</li>
      </ul>
    </section>`;
  $('#sumBtn', main).addEventListener('click', async () => {
    const ta = $('#sumText', main); ta.hidden = !ta.hidden; if (ta.hidden) return;
    ta.value = summaryText(14); ta.select();
    try { await navigator.clipboard.writeText(ta.value); munin.say('Kopiert! Du kan lime den inn hvor du vil.', { duration: 4000 }); } catch { /* teksten vises uansett */ }
  });
  $('#avatarBtn', main).addEventListener('click', () => { const p = $('#avatarPicker', main); p.hidden = !p.hidden; });
  main.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => { state.character.avatar = b.dataset.avatar; save(); render(); }));
  main.querySelectorAll('[data-gear]').forEach(b => b.addEventListener('click', () => {
    equip(b.dataset.gear); render();
    if (state.character.gear.includes(b.dataset.gear)) munin.say(pick(['Hvordan ser jeg ut? Kra! 😎', 'Åh, den kler meg!', 'Jeg føler meg veldig elegant nå.']), { mood: 'happy', duration: 4000 });
  }));
}

const ENERGY_ICON = { low: '🪫', okay: '🙂', good: '⚡' };
const ENERGY_WORD = { low: 'lav', okay: 'grei', good: 'god' };
function lastDays(n) {
  return [...Array(n)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (n - 1 - i));
    const k = dayKey(d);
    return { k, d, name: DAY_NAMES[d.getDay()], ids: state.done[k] || [], energy: state.energy[k] };
  });
}
function weekCard() {
  const days = lastDays(7), today = dayKey();
  const max = Math.max(3, ...days.map(d => d.ids.length));
  const total = days.reduce((n, d) => n + d.ids.length, 0), active = days.filter(d => d.ids.length).length;
  return `<section class="card week">
    <h2>📅 Uka di</h2>
    <div class="week-bars">${days.map(d => `
      <div class="wd ${d.k === today ? 'today' : ''}">
        <span class="wn">${d.ids.length || ''}</span>
        <span class="wb"><i style="height:${(d.ids.length / max) * 100}%"></i></span>
        <span class="we">${ENERGY_ICON[d.energy] || '·'}</span>
        <span class="wl">${d.name}</span>
      </div>`).join('')}</div>
    <p class="muted small">${total ? `Siste 7 dager: <b>${total}</b> ting gjort, fordelt på <b>${active}</b> ${active === 1 ? 'dag' : 'dager'}. Hver av dem var noe du gjorde for deg selv.`
      : 'En stille uke så langt. Det er lov – og du åpnet meg likevel.'}</p>
    <button class="ghost small" id="sumBtn">Lag oppsummering (14 dager)</button>
    <textarea id="sumText" readonly hidden rows="9"></textarea>
    <p class="muted small">Oppsummeringen kan være nyttig å vise fastlegen eller noen du stoler på.</p>
  </section>`;
}
function summaryText(n) {
  const title = (id) => state.tasks.find(t => t.id === id)?.title;
  const rows = lastDays(n).filter(d => d.ids.length || d.energy).map(d => {
    const names = d.ids.map(title).filter(Boolean);
    const date = d.d.toLocaleDateString('nb-NO', { weekday: 'short', day: 'numeric', month: 'numeric' });
    return `${date}: energi ${ENERGY_WORD[d.energy] || 'ikke registrert'}, ${d.ids.length} ting gjort${names.length ? ' (' + names.join(', ') + ')' : ''}`;
  });
  return `Hugin & Munin – oppsummering siste ${n} dager\n` + (rows.join('\n') || 'Ingenting registrert ennå.');
}
function nestCard() {
  const items = nestItems();
  const counts = new Map(); for (const t of items) counts.set(t.id, (counts.get(t.id) || 0) + 1);
  return `<section class="card nest-card">
    <h2>🪺 Munins reir</h2>
    <p class="muted small">Ravner samler på blanke ting. Hver oppgave du gjør, gir en skatt til reiret. <b>${items.length}</b> skatter · <b>${counts.size}</b> av ${TREASURES.length} slag funnet.</p>
    <div class="nest"><div class="nest-items">${items.slice(-24).map((t, i) => `<span style="transform:rotate(${(i * 47) % 50 - 25}deg)">${t.icon}</span>`).join('')
      || '<em>Tomt ennå – den første skatten kommer med den første oppgaven.</em>'}</div></div>
    <div class="treasure-grid">${TREASURES.map(t => {
      const c = counts.get(t.id);
      return `<div class="tr ${t.rarity} ${c ? '' : 'unknown'}"><span>${c ? t.icon : '❔'}</span><small>${c ? esc(t.name) + (c > 1 ? ' ×' + c : '') : '???'}</small></div>`;
    }).join('')}</div>
  </section>`;
}

function breathCard() {
  return `<button class="card breath-card" data-breathe>
    <span class="bc-ring"><span></span></span>
    <span><b>Pust med Munin</b> <small class="muted">· 1½ minutt</small><br>
    <small class="muted">Kan roe kroppen når du er stresset, urolig, har tankekjør eller ikke får sove.</small></span>
  </button>`;
}

/* ---------------- Guide ---------------- */
function renderGuide(main) {
  main.innerHTML = `
    <header class="page-head"><h1>Guide</h1><p class="muted">Små verktøy for tunge dager. Åpne det du trenger.</p></header>
    ${breathCard()}
    <a class="card help-banner" href="#" data-open="help">🤝 <span><b>Trenger du noen å snakke med nå?</b><br>Gratis hjelpetelefoner, åpne døgnet rundt</span></a>
    <div class="accordion">${GUIDE.map(g => `
      <details id="g-${g.id}"><summary><span class="ico">${g.icon}</span>${g.title}</summary><div class="g-body">${g.body}</div></details>`).join('')}
    </div>`;
  $('[data-open]', main).addEventListener('click', (e) => {
    e.preventDefault(); const d = $('#g-help'); d.open = true; d.scrollIntoView({ behavior: 'smooth' });
  });
  main.querySelectorAll('[data-breathe]').forEach(b => b.addEventListener('click', () => openSession('breathe')));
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
      <label class="switch"><input type="checkbox" id="sHugin" ${s.hugin ? 'checked' : ''}><span>Vis Hugin (lytter til følelser)</span></label>
      ${state.muninPos ? '<p><button class="link" id="sPos">Sett Munin tilbake på plassen sin</button></p>' : '<p class="muted small">Tips: du kan dra Munin og Hugin dit du vil ha dem.</p>'}
      ${state.huginPos ? '<p><button class="link" id="sHPos">Sett Hugin tilbake på plassen sin</button></p>' : ''}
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
      <h2>Introduksjon</h2>
      <p class="muted small">Hugin og Munin viser deg rundt på omtrent halvannet minutt.</p>
      <button class="ghost" id="sIntro">▶ Se introduksjonen igjen</button>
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
    <p class="muted small center">Hugin &amp; Munin ${VERSION} · ${notify.platform} · Laget med omtanke.</p>`;
  const upd = (k, v) => { state.settings[k] = v; save(); };
  $('#sName').addEventListener('change', e => upd('name', e.target.value.trim()));
  $('#sMunin').addEventListener('change', e => { upd('munin', e.target.checked); munin.setEnabled(e.target.checked); });
  $('#sHPos')?.addEventListener('click', () => { state.huginPos = null; setHuginPosition(null); save(); render(); });
  $('#sPos')?.addEventListener('click', () => { state.muninPos = null; munin.setPosition(null); save(); render(); });
  $('#sIntro').addEventListener('click', openIntro);
  $('#sHugin').addEventListener('change', e => { upd('hugin', e.target.checked); huginRoot.hidden = !e.target.checked; });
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
      ensureSeed(); save(); munin.setEnabled(state.settings.munin); munin.setPosition(state.muninPos); setHuginPosition(state.huginPos); huginRoot.hidden = !state.settings.hugin; applyGear(); render();
      munin.say('Sånn! Alle oppgavene dine er tilbake.', { duration: 5000 });
    } catch { munin.say('Hmm, den fila ser ikke ut som en Munin-sikkerhetskopi.', { mood: 'curious', duration: 6000 }); }
  });
  $('#reset').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Trykk igjen – dette sletter alt'; return; }
    state = defaultState(); ensureSeed(); save(); munin.setEnabled(true); munin.setPosition(null); setHuginPosition(null); huginRoot.hidden = false; applyGear(); render(); openIntro();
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
  setTimeout(() => { if (!intro) munin.say('Kra! Hyggelig å treffe deg. Velg bare noen få ting – vi begynner i det små.', { mood: 'happy', duration: 9000 }); }, 500);
  $('#oGo').addEventListener('click', async () => {
    state.settings.name = $('#oName').value.trim();
    const picked = [...main.querySelectorAll('.starter input:checked')].map(c => TEMPLATES[+c.value]);
    state.tasks = picked.map(t => ({ ...structuredClone(t), id: uid(), start: dayKey() }));
    state.onboarded = true; state.lastOpen = dayKey();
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

/* ---------------- kveldsord og velkommen tilbake ---------------- */
// Kveldsord: en kort oppsummering av dagen, én gang per kveld.
function eveningWord() {
  const h = new Date().getHours(), k = dayKey();
  if (h < 19 || h >= 23 || state.eveningShown === k || sess || munin.blocking) return false;
  state.eveningShown = k; save();
  const names = (state.done[k] || []).map(id => state.tasks.find(t => t.id === id)?.title).filter(Boolean);
  const n = (state.done[k] || []).length;
  munin.say(n ? `Kveldsord: i dag gjorde du ${n} ting${names.length ? ' – ' + names.join(', ') : ''}. ${pick(MENU.eveningDid)}`
    : `Kveldsord: i dag var en hviledag. ${pick(MENU.eveningRest)}`, { mood: 'calm', actions: [{ label: 'God kveld, Munin 🌙', primary: true }] });
  return true;
}
function bootGreeting() {
  const k = dayKey(), last = state.lastOpen;
  const gap = last ? Math.round((parseKey(k) - parseKey(last)) / 86400000) : 0;
  state.lastOpen = k;
  if (gap >= 3) {
    // Velkommen tilbake: bare glede og en bonus – ikke et ord om fraværet.
    const before = levelInfo(); state.comebacks[k] = true; save();
    munin.hearts();
    if (!gainXP(before)) munin.say(pick(MENU.comeback), { mood: 'party', actions: [{ label: 'Godt å se deg også', primary: true }] });
    return;
  }
  save();
  if (eveningWord() || isNight()) return;
  munin.say(pick(greetingPool()) + (state.energy[k] ? '' : ' Hvordan er energien i dag?'), { mood: 'happy', duration: state.energy[k] ? 7000 : 10000 });
}

/* ---------------- boot ---------------- */
let lastDay = dayKey();
setInterval(() => {
  tick();
  munin.setSleepy(isNight());
  if (dayKey() !== lastDay) { lastDay = dayKey(); showAllOnLowDay = false; render(); scheduleAndroid(); }
}, 20000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (!sess) render();
  tick();
  if (state.onboarded && !munin.open) eveningWord();
});

// Android: tapping a notification opens Today.
try {
  notify.platform === 'android' && window.Capacitor.Plugins.LocalNotifications?.addListener('localNotificationActionPerformed', () => go('today'));
} catch { /* ignore */ }
// Desktop: tray menu can switch views.
window.muninDesktop?.onNavigate?.((v) => go(v));

if (!state.character.seed) { ensureSeed(); save(); }
// Eksisterende brukere skal ikke få «nivå opp» for gammel XP ved første oppstart.
if (state.character.seenLevel < levelInfo().level) { state.character.seenLevel = levelInfo().level; save(); }
applyGear();
munin.setPosition(state.muninPos);
munin.onMove = (pos) => { state.muninPos = pos; save(); };
munin.setSleepy(isNight());
setupHugin();
render();
// Første gang: Munin viser deg rundt før du velger oppgaver.
if (!state.onboarded && !state.introSeen) openIntro();
if (state.onboarded) {
  scheduleAndroid();
  setTimeout(bootGreeting, 700);
  tick();
}

if ('serviceWorker' in navigator && notify.platform === 'web' && location.protocol.startsWith('http')) {
  // Når en ny versjon tar over, lastes siden på nytt én gang (men ikke midt i en økt eller flytur).
  const hadWorker = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadWorker || reloaded || sess || fly || intro) return;
    reloaded = true; location.reload();
  });
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
}
