// Munin – the little raven helper (in the spirit of Clippy, but kinder).
// Floats in the corner, pops up with a speech bubble, blinks, hops and reacts.

const RAVEN_SVG = `
<svg class="raven" viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="rvBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a4260"/>
      <stop offset="1" stop-color="#1b1f30"/>
    </linearGradient>
    <linearGradient id="rvWing" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#2c3350"/>
      <stop offset="1" stop-color="#141726"/>
    </linearGradient>
  </defs>
  <!-- feet -->
  <g class="rv-feet" stroke="#e0a64a" stroke-width="4" stroke-linecap="round" fill="none">
    <path d="M50 112 L48 124 M48 124 L42 127 M48 124 L52 128"/>
    <path d="M68 112 L70 124 M70 124 L64 128 M70 124 L76 127"/>
  </g>
  <!-- utstyr: kappe (bak kroppen) -->
  <g data-gear="cape" style="display:none">
    <path d="M40 62 C30 80 24 100 22 116 L98 116 C96 100 90 80 82 62 Z" fill="#c0393f"/>
    <path d="M40 62 C46 58 76 58 82 62" stroke="#e0a64a" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>
  <!-- tail -->
  <path d="M38 98 L18 118 L30 116 L26 126 L46 104 Z" fill="#161a29"/>
  <!-- body -->
  <ellipse cx="60" cy="82" rx="32" ry="34" fill="url(#rvBody)"/>
  <!-- belly sheen -->
  <ellipse cx="66" cy="90" rx="17" ry="20" fill="#454e72" opacity=".55"/>
  <!-- wing -->
  <g class="rv-wing">
    <path d="M34 72 C22 88 26 108 46 112 C44 98 46 84 52 74 Z" fill="url(#rvWing)"/>
    <path d="M36 86 C34 96 38 104 44 108" stroke="#4b5684" stroke-width="2" fill="none" opacity=".7"/>
  </g>
  <!-- utstyr: skjerf og sløyfe -->
  <g data-gear="scarf" style="display:none">
    <path d="M38 64 C50 74 76 74 88 62 L90 70 C76 82 50 82 36 72 Z" fill="#d9534f"/>
    <path d="M44 70 L40 96 L50 96 L52 74 Z" fill="#c9443f"/>
    <path d="M46 69 L48 77 M58 72 L59 79 M70 72 L70 79 M80 68 L82 75 M41 86 L49 86" stroke="#f3e3c0" stroke-width="2.5" stroke-linecap="round"/>
  </g>
  <g data-gear="bowtie" style="display:none">
    <path d="M66 70 L52 62 L52 78 Z M66 70 L80 62 L80 78 Z" fill="#e05a8a"/>
    <circle cx="66" cy="70" r="4" fill="#b8406a"/>
  </g>
  <!-- head -->
  <g class="rv-head">
    <circle cx="64" cy="44" r="26" fill="url(#rvBody)"/>
    <!-- head tuft -->
    <path d="M58 19 C60 10 66 8 70 12 C66 13 64 16 65 20 Z" fill="#2c3350"/>
    <path d="M64 20 C68 12 75 12 78 17 C74 17 71 19 70 22 Z" fill="#2c3350"/>
    <!-- beak -->
    <path d="M84 42 C98 44 106 50 108 54 C98 55 90 54 82 52 Z" fill="#59607e"/>
    <path d="M82 52 C90 54 98 55 108 54 C100 58 90 59 82 56 Z" fill="#3f4562"/>
    <!-- cheek blush -->
    <ellipse cx="72" cy="56" rx="6" ry="3.4" fill="#e88b9b" opacity=".45"/>
    <!-- eye -->
    <g class="rv-eye">
      <ellipse cx="70" cy="40" rx="8" ry="9" fill="#fff"/>
      <circle class="rv-pupil" cx="72" cy="41" r="4.6" fill="#10121d"/>
      <circle cx="73.8" cy="38.6" r="1.6" fill="#fff"/>
    </g>
    <!-- eyelid (for blinking) -->
    <ellipse class="rv-lid" cx="70" cy="40" rx="8.6" ry="9.6" fill="#2f3654"/>
    <!-- brow -->
    <path class="rv-brow" d="M61 29 C66 26 74 26 79 30" stroke="#10121d" stroke-width="3" stroke-linecap="round" fill="none"/>
    <!-- utstyr på hodet -->
    <g data-gear="flower" style="display:none">
      <g transform="translate(44 30)">
        <circle r="5" cx="0" cy="-6" fill="#fff"/><circle r="5" cx="6" cy="-1" fill="#fff"/><circle r="5" cx="4" cy="6" fill="#fff"/>
        <circle r="5" cx="-4" cy="6" fill="#fff"/><circle r="5" cx="-6" cy="-1" fill="#fff"/><circle r="4" fill="#f2b929"/>
      </g>
    </g>
    <g data-gear="glasses" style="display:none" fill="none" stroke="#c8962e" stroke-width="2.5">
      <circle cx="70" cy="40" r="11" fill="#bfe3ff" fill-opacity=".18"/>
      <path d="M81 38 L88 37 M59 38 L42 34"/>
    </g>
    <g data-gear="beanie" style="display:none">
      <path d="M40 30 C40 8 88 8 88 30 Z" fill="#4f8fc4"/>
      <path d="M48 14 L50 28 M58 10 L58 28 M70 10 L70 28 M80 14 L78 28" stroke="#3b74a5" stroke-width="2.5"/>
      <rect x="37" y="26" width="54" height="9" rx="4.5" fill="#f3e3c0"/>
      <circle cx="64" cy="6" r="7" fill="#f3e3c0"/>
    </g>
    <g data-gear="viking" style="display:none">
      <path d="M42 30 C42 10 86 10 86 30 Z" fill="#9aa3ad"/>
      <rect x="39" y="26" width="50" height="8" rx="3" fill="#7c858f"/>
      <circle cx="52" cy="30" r="1.8" fill="#d7dde3"/><circle cx="64" cy="30" r="1.8" fill="#d7dde3"/><circle cx="76" cy="30" r="1.8" fill="#d7dde3"/>
      <path d="M42 24 C32 22 26 12 28 2 C34 10 38 14 46 16 Z" fill="#f3ead2"/>
      <path d="M86 24 C96 22 102 12 100 2 C94 10 90 14 82 16 Z" fill="#f3ead2"/>
    </g>
    <g data-gear="crown" style="display:none">
      <path d="M46 26 L44 8 L54 16 L64 4 L74 16 L84 8 L82 26 Z" fill="#f2b929" stroke="#c8962e" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="64" cy="18" r="3" fill="#d9534f"/><circle cx="53" cy="21" r="2.2" fill="#4f8fc4"/><circle cx="75" cy="21" r="2.2" fill="#4f9a76"/>
    </g>
  </g>
</svg>`;

export class Munin {
  constructor(root) {
    this.root = root;
    this.queue = [];
    this.hideTimer = null;
    this.enabled = true;
    root.innerHTML = `
      <div class="munin-bubble" role="status" aria-live="polite" hidden>
        <button class="bubble-close" aria-label="Lukk">×</button>
        <p class="bubble-text"></p>
        <div class="bubble-actions"></div>
      </div>
      <button class="munin-bird" aria-label="Munin-ravnen – trykk for en melding">${RAVEN_SVG}</button>`;
    this.bubble = root.querySelector('.munin-bubble');
    this.textEl = root.querySelector('.bubble-text');
    this.actionsEl = root.querySelector('.bubble-actions');
    this.bird = root.querySelector('.munin-bird');
    root.querySelector('.bubble-close').addEventListener('click', () => this.hide());
    this._blinkLoop();
    this._followPointer();
  }

  /** Vis utstyret med disse id-ene (resten skjules). */
  setGear(ids = []) {
    this.root.querySelectorAll('[data-gear]').forEach(g => {
      g.style.display = ids.includes(g.dataset.gear) ? '' : 'none';
    });
  }

  setEnabled(on) {
    this.enabled = on;
    this.root.hidden = !on;
    if (!on) this.hide();
  }

  /**
   * Show a message. actions: [{label, onClick, primary}]
   * mood: 'happy' | 'curious' | 'calm' | 'party'
   */
  say(text, { actions = [], mood = 'happy', duration = 12000 } = {}) {
    if (!this.enabled) return;
    // Don't let small talk replace a question that is waiting for an answer.
    if (!actions.length && !this.bubble.hidden && this.actionsEl.children.length) return;
    clearTimeout(this.hideTimer);
    this.textEl.textContent = text;
    this.actionsEl.innerHTML = '';
    for (const a of actions) {
      const b = document.createElement('button');
      b.textContent = a.label;
      if (a.primary) b.className = 'primary';
      b.addEventListener('click', () => { this.hide(); a.onClick?.(); });
      this.actionsEl.appendChild(b);
    }
    this.bubble.hidden = false;
    this.bubble.classList.remove('pop'); void this.bubble.offsetWidth; this.bubble.classList.add('pop');
    this.react(mood);
    if (duration && !actions.length) this.hideTimer = setTimeout(() => this.hide(), duration);
  }

  hide() {
    clearTimeout(this.hideTimer);
    this.bubble.hidden = true;
  }

  react(mood) {
    const cls = { happy: 'hop', party: 'dance', curious: 'tilt', calm: 'breathe' }[mood] || 'hop';
    this.bird.classList.remove('hop', 'dance', 'tilt', 'breathe');
    void this.bird.offsetWidth;
    this.bird.classList.add(cls);
  }

  onTap(fn) { this.bird.addEventListener('click', fn); }

  _blinkLoop() {
    const blink = () => {
      this.bird.classList.add('blink');
      setTimeout(() => this.bird.classList.remove('blink'), 160);
      setTimeout(blink, 2500 + Math.random() * 4000);
    };
    setTimeout(blink, 1500);
  }

  // The eye follows the pointer a little – a classic helper trick.
  _followPointer() {
    const pupil = this.root.querySelector('.rv-pupil');
    window.addEventListener('pointermove', (e) => {
      const r = this.bird.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width * 0.58);
      const dy = e.clientY - (r.top + r.height * 0.31);
      const d = Math.hypot(dx, dy) || 1;
      pupil.setAttribute('cx', (70 + (dx / d) * 2.6).toFixed(2));
      pupil.setAttribute('cy', (40 + (dy / d) * 2.6).toFixed(2));
    }, { passive: true });
  }
}
