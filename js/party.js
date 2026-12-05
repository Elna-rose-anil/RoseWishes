/* =========================================================
   party.js — rose petals, confetti, hearts & birthday audio
   ========================================================= */

const petalPalette = ['#f8b9c9', '#f3a1b8', '#e98aa5', '#ffd0dc', '#f7c5d5', '#eca9c0'];
const confettiPalette = ['#f7a8bc', '#f9c7d3', '#ffd9a8', '#b9e3d2', '#c9b8ec', '#ffe9a8', '#ffb9c9'];
const heartPalette = ['#dd7f99', '#e894ab', '#c58bb0', '#e7a6b8', '#b9a0d8'];

const reduceMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- petals (canvas) ---------- */

let canvas = null;
let ctx = null;
let width = 0;
let height = 0;
let dpr = 1;
let petals = [];
let started = false;
let rafId = 0;
let lastFrame = 0;
let ambient = false;
let showerUntil = 0;
let spawnAcc = 0;

export function initPetals() {
  if (started) return;
  canvas = document.getElementById('petalCanvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  if (!ctx) return;
  started = true;
  resizePetals();
  window.addEventListener('resize', resizePetals, { passive: true });
  rafId = requestAnimationFrame(petalFrame);
}

function resizePetals() {
  if (!canvas || !ctx) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function makePetal(atTop) {
  const size = 4.5 + Math.random() * 7.5;
  return {
    x: Math.random() * width,
    y: atTop ? Math.random() * height * 0.9 - height * 0.55 : -30 - Math.random() * 40,
    size,
    vy: 38 + Math.random() * 62,
    vx: -14 + Math.random() * 28,
    rot: Math.random() * Math.PI * 2,
    vr: -1.3 + Math.random() * 2.6,
    sway: 6 + Math.random() * 16,
    swaySpeed: 0.6 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.45 + Math.random() * 0.5,
    color: petalPalette[(Math.random() * petalPalette.length) | 0]
  };
}

function petalFrame(now) {
  rafId = requestAnimationFrame(petalFrame);
  if (!ctx) return;
  if (!lastFrame) lastFrame = now;
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  if (!reduceMotion()) {
    const active = performance.now() < showerUntil;
    const rate = (ambient ? 7 : 0) + (active ? 26 : 0);
    spawnAcc += rate * dt;
    while (spawnAcc >= 1) {
      spawnAcc -= 1;
      if (petals.length < 220) petals.push(makePetal(false));
    }
  }

  ctx.clearRect(0, 0, width, height);

  for (let i = petals.length - 1; i >= 0; i -= 1) {
    const p = petals[i];
    p.phase += p.swaySpeed * dt;
    p.y += p.vy * dt;
    p.x += (p.vx + Math.sin(p.phase) * p.sway) * dt;
    p.rot += p.vr * dt;

    if (p.y > height + 50 || p.x < -70 || p.x > width + 70) {
      petals.splice(i, 1);
      continue;
    }

    drawPetal(p);
  }
}

function drawPetal(p) {
  const s = p.size;
  ctx.save();
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.92, -s * 0.78, s * 0.98, s * 0.46, 0, s);
  ctx.bezierCurveTo(-s * 0.98, s * 0.46, -s * 0.92, -s * 0.78, 0, -s);
  ctx.fill();
  ctx.globalAlpha = p.alpha * 0.5;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.7);
  ctx.quadraticCurveTo(s * 0.18, 0, 0, s * 0.74);
  ctx.stroke();
  ctx.restore();
}

export function startShower({ count = 70, duration = 9000 } = {}) {
  if (!started) initPetals();
  if (!started || reduceMotion()) return;
  showerUntil = performance.now() + duration;
  const fresh = Math.min(count, 160);
  for (let i = 0; i < fresh; i += 1) {
    if (petals.length >= 230) break;
    petals.push(makePetal(true));
  }
}

export function setAmbient(on) {
  ambient = Boolean(on);
  if (ambient) startPetals();
}

function startPetals() {
  if (!started) initPetals();
}

export function clearPetals() {
  petals = [];
  if (ctx) ctx.clearRect(0, 0, width, height);
}

/* ---------- confetti ---------- */

function confettiLayer() {
  return document.getElementById('confettiLayer');
}

function addConfettiPiece(layer, opts) {
  const span = document.createElement('span');
  span.className = 'confetti-piece' + (opts.round ? ' round' : '');
  span.style.left = `${opts.left}px`;
  span.style.top = `${opts.top}px`;
  span.style.background = opts.color;
  span.style.setProperty('--drift', `${opts.drift}px`);
  span.style.setProperty('--spin', `${opts.spin}deg`);
  span.style.setProperty('--dur', `${opts.duration}s`);
  span.style.setProperty('--delay', `${opts.delay}s`);
  if (opts.width) span.style.width = `${opts.width}px`;
  if (opts.height) span.style.height = `${opts.height}px`;
  span.addEventListener('animationend', () => span.remove(), { once: true });
  layer.appendChild(span);
  setTimeout(() => span.remove(), (opts.duration + opts.delay + 0.6) * 1000);
}

export function rainConfetti(count = 70) {
  if (reduceMotion()) return;
  const layer = confettiLayer();
  if (!layer) return;
  for (let i = 0; i < count; i += 1) {
    addConfettiPiece(layer, {
      left: Math.random() * window.innerWidth,
      top: -24,
      color: confettiPalette[(Math.random() * confettiPalette.length) | 0],
      drift: -110 + Math.random() * 220,
      spin: 360 + Math.random() * 720,
      duration: 2.8 + Math.random() * 2,
      delay: Math.random() * 0.9,
      round: Math.random() > 0.7,
      width: 6 + Math.random() * 6,
      height: 9 + Math.random() * 9
    });
  }
}

export function burstConfetti(x, y, count = 20) {
  if (reduceMotion()) return;
  const layer = confettiLayer();
  if (!layer) return;
  for (let i = 0; i < count; i += 1) {
    addConfettiPiece(layer, {
      left: x + (-46 + Math.random() * 92),
      top: y + (-18 + Math.random() * 36),
      color: confettiPalette[(Math.random() * confettiPalette.length) | 0],
      drift: -160 + Math.random() * 320,
      spin: 300 + Math.random() * 900,
      duration: 1.7 + Math.random() * 1.1,
      delay: Math.random() * 0.14,
      round: Math.random() > 0.65,
      width: 5 + Math.random() * 6,
      height: 8 + Math.random() * 8
    });
  }
}

/* ---------- hearts ---------- */

export function floatHearts(x, y, count = 6) {
  if (reduceMotion()) return;
  const layer = document.getElementById('heartLayer');
  if (!layer) return;
  for (let i = 0; i < count; i += 1) {
    const span = document.createElement('span');
    span.className = 'heart-particle';
    span.textContent = Math.random() > 0.82 ? '✦' : Math.random() > 0.5 ? '♥' : '♡';
    span.style.left = `${x + (-22 + Math.random() * 44)}px`;
    span.style.top = `${y + (-8 + Math.random() * 16)}px`;
    span.style.fontSize = `${12 + Math.random() * 13}px`;
    span.style.color = heartPalette[(Math.random() * heartPalette.length) | 0];
    span.style.setProperty('--dx', `${-44 + Math.random() * 88}px`);
    span.style.animationDelay = `${Math.random() * 0.22}s`;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 2100);
  }
}

/* ---------- audio ---------- */

const NOTE = {
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99
};

const MELODY = [
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
  ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
  ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2],
  ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2]
];

class PartyAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.loopTimer = 0;
    this.nodes = new Set();
    this.beat = 0.52;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
      return null;
    }
    return this.ctx;
  }

  get isEnabled() {
    return this.enabled;
  }

  async enable() {
    const ctx = this.ensure();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') await ctx.resume();
    } catch {
      /* ignore */
    }
    this.enabled = true;
    this.startMelody();
    return true;
  }

  disable() {
    this.enabled = false;
    clearTimeout(this.loopTimer);
    this.loopTimer = 0;
    this.stopNodes();
  }

  stopNodes() {
    for (const node of this.nodes) {
      try {
        node.stop();
      } catch {
        /* already stopped */
      }
    }
    this.nodes.clear();
  }

  scheduleNote(freq, start, duration, volume) {
    const ctx = this.ctx;
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.16, duration * 0.96));
    gain.connect(this.master);

    const main = ctx.createOscillator();
    main.type = 'triangle';
    main.frequency.value = freq;
    main.connect(gain);
    main.start(start);
    main.stop(start + duration + 0.08);
    this.nodes.add(main);
    main.onended = () => {
      this.nodes.delete(main);
      try {
        gain.disconnect();
      } catch {
        /* ignore */
      }
    };

    const warm = ctx.createOscillator();
    warm.type = 'sine';
    warm.frequency.value = freq / 2;
    const warmGain = ctx.createGain();
    warmGain.gain.setValueAtTime(0.0001, start);
    warmGain.gain.linearRampToValueAtTime(volume * 0.32, start + 0.06);
    warmGain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(0.2, duration * 0.9));
    warm.connect(warmGain).connect(this.master);
    warm.start(start);
    warm.stop(start + duration + 0.08);
    this.nodes.add(warm);
    warm.onended = () => {
      this.nodes.delete(warm);
      try {
        warmGain.disconnect();
      } catch {
        /* ignore */
      }
    };
  }

  startMelody() {
    if (!this.enabled || !this.ctx) return;
    clearTimeout(this.loopTimer);
    this.loopTimer = 0;
    this.playLoop();
  }

  playLoop() {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const startAt = ctx.currentTime + 0.25;
    let cursor = startAt;
    let beats = 0;

    for (const [name, length] of MELODY) {
      const freq = NOTE[name];
      const duration = length * this.beat;
      this.scheduleNote(freq, cursor, duration, 0.14);
      this.scheduleNote(freq * 2, cursor, duration, 0.028);
      cursor += duration;
      beats += length;
    }

    const totalMs = (beats * this.beat + 2.4) * 1000;
    this.loopTimer = setTimeout(() => this.playLoop(), totalMs);
  }

  /* short, soft sound effects */

  playPuff() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const seconds = 0.4;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const t = i / data.length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter).connect(gain).connect(this.master || ctx.destination);
    source.start(now);
  }

  playChime() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const notes = [1046.5, 1318.5, 1568.0, 2093.0];
    const now = ctx.currentTime;
    notes.forEach((freq, index) => {
      const start = now + index * 0.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.6);
      gain.connect(this.master || ctx.destination);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + 0.65);
      osc.onended = () => {
        try {
          gain.disconnect();
        } catch {
          /* ignore */
        }
      };
    });
  }
}

export const audio = new PartyAudio();

/* =========================================================
   LIVE / MAGICAL TOUCHES — subtle, mobile-friendly
   ========================================================= */

/* ---------- sparkle cursor trail (mouse only) ---------- */

let sparkleLayer = null;
let sparkleEnabled = false;

export function initSparkleTrail() {
  if (sparkleEnabled || typeof window === 'undefined') return;
  if (window.matchMedia('(pointer: coarse)').matches) return; // skip on touch devices

  sparkleLayer = document.createElement('div');
  sparkleLayer.className = 'sparkle-layer';
  document.body.appendChild(sparkleLayer);

  let last = 0;
  document.addEventListener('mousemove', (event) => {
    const now = performance.now();
    if (now - last < 90) return; // throttle
    last = now;

    const sparkle = document.createElement('span');
    sparkle.className = 'sparkle';
    const size = 4 + Math.random() * 6;
    sparkle.style.width = `${size}px`;
    sparkle.style.height = `${size}px`;
    sparkle.style.left = `${event.clientX}px`;
    sparkle.style.top = `${event.clientY}px`;

    const angle = Math.random() * Math.PI * 2;
    const dist = 18 + Math.random() * 22;
    sparkle.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    sparkle.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);

    const hue = 320 + Math.random() * 40; // pinks
    sparkle.style.background = `hsl(${hue}, 80%, 90%)`;
    sparkle.style.boxShadow = `0 0 8px hsla(${hue}, 80%, 90%, 0.9)`;

    sparkleLayer.appendChild(sparkle);
    setTimeout(() => sparkle.remove(), 1200);
  });

  sparkleEnabled = true;
}

/* ---------- shooting star ---------- */

export function shootStar() {
  const existing = document.querySelector('.shooting-star');
  if (existing) existing.remove();

  const star = document.createElement('div');
  star.className = 'shooting-star';
  document.body.appendChild(star);

  requestAnimationFrame(() => {
    star.classList.add('is-shooting');
  });

  setTimeout(() => star.remove(), 1800);
}

/* ---------- wish bubble ---------- */

export function showWishBubble(x, y, text = 'your wish is on its way ✦') {
  const existing = document.querySelector('.wish-bubble');
  if (existing) existing.remove();

  const bubble = document.createElement('div');
  bubble.className = 'wish-bubble';
  bubble.textContent = text;
  bubble.style.left = `${x}px`;
  bubble.style.top = `${y}px`;
  document.body.appendChild(bubble);

  requestAnimationFrame(() => {
    bubble.classList.add('is-showing');
  });

  setTimeout(() => bubble.remove(), 1800);
}

/* ---------- music notes bounce while melody plays ---------- */

let noteInterval = 0;

export function toggleMusicNotes(on) {
  if (noteInterval) {
    clearInterval(noteInterval);
    noteInterval = 0;
  }
  if (!on) return;

  const spawn = () => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const note = document.createElement('span');
    note.className = 'music-note';
    note.textContent = Math.random() > 0.5 ? '♪' : '♫';
    note.style.left = `${8 + Math.random() * 84}%`;
    note.style.top = `55%`;
    note.style.color = ['#dd7f99', '#e894ab', '#c58bb0', '#e7a6b8', '#b9a0d8'][
      Math.floor(Math.random() * 5)
    ];
    note.style.fontSize = `${16 + Math.random() * 10}px`;
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 2400);
  };

  spawn();
  noteInterval = setInterval(spawn, 1500);
}

/* ---------- petal fall on click (card page) ---------- */

export function initPetalClick() {
  if (typeof window === 'undefined') return;
  document.addEventListener('click', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = event.target.closest('button, a, input, textarea, select');
    if (target) return; // don't trigger on interactive elements

    const rect = document.getElementById('petalCanvas')?.getBoundingClientRect();
    if (!rect) return;

    for (let i = 0; i < 4; i += 1) {
      const p = document.createElement('span');
      p.className = 'click-petal';
      p.style.left = `${event.clientX}px`;
      p.style.top = `${event.clientY}px`;
      p.style.setProperty('--c', ['#f8b9c9', '#f3a1b8', '#e98aa5', '#ffd0dc'][i % 4]);
      p.style.setProperty('--tx', `${(Math.random() - 0.5) * 120}px`);
      p.style.setProperty('--ty', `${30 + Math.random() * 40}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  }, { passive: true });
}

const clickPetalStyle = document.createElement('style');
clickPetalStyle.textContent = `
  .click-petal {
    position: fixed;
    width: 8px;
    height: 8px;
    background: var(--c, #f8b9c9);
    border-radius: 50%;
    pointer-events: none;
    z-index: 35;
    opacity: 0.9;
    filter: drop-shadow(0 2px 4px rgba(122, 61, 83, 0.25));
    animation: click-petal-fall 0.9s ease-out forwards;
  }
  @keyframes click-petal-fall {
    0% { transform: translate(0, 0) scale(1) rotate(0deg); opacity: 0.9; }
    100% { transform: translate(var(--tx), var(--ty)) scale(0.6) rotate(720deg); opacity: 0; }
  }
`;
document.head.appendChild(clickPetalStyle);

/* ---------- floating sparkles on card page ---------- */

export function createFloatingSparkles(container, count = 12) {
  if (!container || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const layer = document.createElement('div');
  layer.className = 'card-sparkles';
  container.appendChild(layer);

  const colors = ['#fffaf4', '#ffd9c8', '#f8b9c9', '#e98aa5', '#d7f0e4', '#b9a6e3'];

  for (let i = 0; i < count; i += 1) {
    const s = document.createElement('span');
    s.className = 'card-sparkle';
    s.style.left = `${10 + Math.random() * 80}%`;
    s.style.top = `${10 + Math.random() * 90}%`;
    s.style.background = colors[Math.floor(Math.random() * colors.length)];
    s.style.animationDelay = `${Math.random() * 6}s`;
    s.style.animationDuration = `${5 + Math.random() * 4}s`;
    layer.appendChild(s);
  }
}
