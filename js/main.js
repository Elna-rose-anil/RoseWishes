/* =========================================================
   main.js — routing, card rendering, creator & sharing
   ========================================================= */

import {
  initPetals,
  setAmbient,
  startShower,
  clearPetals,
  rainConfetti,
  burstConfetti,
  floatHearts,
  audio,
  initSparkleTrail,
  shootStar,
  showWishBubble,
  toggleMusicNotes,
  initPetalClick,
  createFloatingSparkles
} from './party.js';
import { createCake } from './cake.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const CARD_PATH = /^\/c\/([a-f0-9]{12})$/;
const CREATED_PATH = /^\/created\/([a-f0-9]{12})$/;
const VIEWS = ['landingView', 'creatorView', 'sentView', 'cardView', 'loadingView', 'errorView'];
const FONTS = ['caveat', 'dancing', 'playfair', 'quicksand', 'courier'];
const THEMES = [
  'cream-garden',
  'pastel-scrapbook',
  'lavender-bloom',
  'retro-polaroid',
  'warm-gold',
  'midnight',
  'blush',
  'lavender',
  'mint',
  'peach',
  'sky'
];
const DEFAULT_THEME = 'lavender-bloom';
const FONT_FAMILIES = {
  caveat: 'var(--font-hand)',
  dancing: 'var(--font-script)',
  playfair: '"Playfair Display", Georgia, serif',
  quicksand: '"Quicksand", "Trebuchet MS", sans-serif',
  courier: '"Courier Prime", "Courier New", monospace'
};
const MAX_PHOTOS = 6;
const MAX_TOTAL_PHOTO_CHARS = 3_000_000;

const state = {
  card: null,
  cakeCtl: null,
  sent: null,
  lastCreated: null
};

const lightboxState = { photos: [], caption: '', index: 0 };

const creator = {
  ready: false,
  theme: 'lavender-bloom',
  font: 'caveat',
  candles: 5,
  photos: []
};

let routeToken = 0;
let toastTimer = 0;

/* ---------- demo card ---------- */

function makeDemoPhoto({ sky, hillA, hillB, sun, glyph }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/>
      <stop offset="0.52" stop-color="${sky[1]}"/>
      <stop offset="1" stop-color="${sky[2]}"/>
    </linearGradient>
    <linearGradient id="hillA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${hillA[0]}"/>
      <stop offset="1" stop-color="${hillA[1]}"/>
    </linearGradient>
    <linearGradient id="hillB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${hillB[0]}"/>
      <stop offset="1" stop-color="${hillB[1]}"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#sky)"/>
  <circle cx="${sun.x}" cy="${sun.y}" r="44" fill="${sun.color}" opacity="0.95"/>
  <circle cx="${sun.x}" cy="${sun.y}" r="78" fill="${sun.color}" opacity="0.22"/>
  <path d="M0 430 Q150 344 316 414 T600 398 V600 H0Z" fill="url(#hillA)"/>
  <path d="M0 484 Q206 398 404 486 T600 468 V600 H0Z" fill="url(#hillB)"/>
  <text x="300" y="348" text-anchor="middle" font-family="Georgia, serif" font-size="126" fill="#fffaf4" opacity="0.9">${glyph}</text>
  <path d="M104 206c0-15 12-27 27-27 10 0 19 6 24 14 5-8 14-14 24-14 15 0 27 12 27 27 0 22-17 39-51 62-34-23-51-40-51-62Z" fill="#fffaf4" opacity="0.9"/>
  <path d="M414 282c0-11 9-20 20-20 8 0 14 4 18 10 4-6 10-10 18-10 11 0 20 9 20 20 0 16-13 29-38 46-25-17-38-30-38-46Z" fill="#fffaf4" opacity="0.75"/>
  <g fill="#fffaf4" opacity="0.7">
    <circle cx="150" cy="120" r="3"/>
    <circle cx="196" cy="150" r="2.2"/>
    <circle cx="348" cy="98" r="2.6"/>
    <circle cx="520" cy="230" r="2.2"/>
  </g>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const demoPhotos = [
  makeDemoPhoto({
    sky: ['#ffd9c8', '#f7b9c9', '#cbb8e9'],
    hillA: ['#e2a6bd', '#c98aa7'],
    hillB: ['#b29ad6', '#9382bd'],
    sun: { x: 444, y: 146, color: '#fff1bd' },
    glyph: '♡'
  }),
  makeDemoPhoto({
    sky: ['#dff7ea', '#b9e8d4', '#a9d9e8'],
    hillA: ['#8fcbb0', '#6cb296'],
    hillB: ['#7fb3c9', '#6a9fb8'],
    sun: { x: 152, y: 132, color: '#fff6c9' },
    glyph: '✿'
  }),
  makeDemoPhoto({
    sky: ['#e6d9fb', '#cdb9ef', '#f3c6dc'],
    hillA: ['#b6a0dc', '#9c83c6'],
    hillB: ['#d19ab8', '#b982a5'],
    sun: { x: 318, y: 118, color: '#fff1cf' },
    glyph: '✦'
  })
];

const DEMO_CARD = {
  id: 'demo',
  name: 'Maya',
  age: 23,
  from: 'Sam',
  message:
    'Happy birthday to the person who makes ordinary Tuesdays feel like something worth remembering. Thank you for the terrible jokes, the long talks, and the way you always know when someone needs a little extra love.\n\nI hope this year is gentle with you. I hope it brings you slow mornings, good news, and at least one ridiculous adventure. And I hope you always know how deeply you are loved.\n\nNow make a wish — a good one.',
  font: 'caveat',
  theme: 'lavender-bloom',
  candles: 5,
  caption: 'us, always',
  photos: demoPhotos,
  music: true
};

/* ---------- boot ---------- */

initPetals();
initSparkleTrail();
initPetalClick();

const overlay = document.createElement('div');
overlay.id = 'pageTransition';
overlay.className = 'page-transition';
document.body.appendChild(overlay);

wireNavigation();
wireLightbox();
wireShareButtons();
route();

/* ---------- routing ---------- */

async function route() {
  const token = ++routeToken;
  const path = normalizePath(location.pathname);

  teardownCard();
  closeLightbox();
  hideFormError();

  const overlay = document.getElementById('pageTransition');
  if (overlay) overlay.classList.add('is-active');

  if (path === '/') {
    showView('landingView');
    setAmbient(true);
    clearPetals();
    rainConfetti(0);
    document.title = 'Rose Wishes — birthday cards that feel like a hug';
    scrollToTop();
    if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    if (location.hash) {
      const target = safeQuery(location.hash);
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
      }
    }
    return;
  }

  if (path === '/create') {
    showView('creatorView');
    setAmbient(false);
    clearPetals();
    initCreator();
    document.title = 'make a birthday card · Rose Wishes';
    scrollToTop();
    if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    return;
  }

  if (path === '/demo') {
    showView('cardView');
    setAmbient(false);
    clearPetals();
    audio.disable();
    toggleMusicNotes(false);
    document.title = 'a sample birthday card · Rose Wishes';
    scrollToTop();
    renderCard({ ...DEMO_CARD }, { demo: true });
    if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    return;
  }

  if (path === '/sent') {
    showView('landingView');
    setAmbient(true);
    scrollToTop();
    if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    return;
  }

  const createdMatch = path.match(CREATED_PATH);
  if (createdMatch) {
    const id = createdMatch[1];
    if (state.lastCreated && state.lastCreated.id === id) {
      const card = state.lastCreated;
      setAmbient(true);
      showSent(card, id);
      return;
    }
    setAmbient(false);
    clearPetals();
    showView('loadingView');
    try {
      const card = await getCard(id);
      if (token !== routeToken) return;
      if (!card) {
        showError(
          'This card got lost in the mail.',
          'The link may be mistyped, or the card has floated away. You can still make one full of love.'
        );
        return;
      }
      setAmbient(true);
      showSent(card, id);
      if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    } catch {
      if (token !== routeToken) return;
      showError(
        'We couldn’t reach the card cupboard.',
        'Something went wrong loading this card. Please check your connection and try again.'
      );
    }
    return;
  }

  const cardMatch = path.match(CARD_PATH);
  if (cardMatch) {
    const id = cardMatch[1];
    setAmbient(false);
    clearPetals();
    showView('loadingView');
    scrollToTop();
    try {
      const card = await getCard(id);
      if (token !== routeToken) return;
      if (!card) {
        showError(
          'This card got lost in the mail.',
          'The link may be mistyped, or the card has floated away. You can still make one full of love.'
        );
        return;
      }
      showView('cardView');
      renderCard(card, { demo: false });
      if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
    } catch {
      if (token !== routeToken) return;
      showError(
        'We couldn’t reach the card cupboard.',
        'Something went wrong loading this card. Please check your connection and try again.'
      );
    }
    return;
  }

  showError(
    'This page floated away.',
    'The link might be mistyped. But there are still birthday cards to make, and people to love.'
  );
  if (overlay) setTimeout(() => overlay.classList.remove('is-active'), 450);
}

function normalizePath(pathname) {
  const path = decodeURIComponent(pathname).replace(/\/+$/, '');
  return path || '/';
}

function safeQuery(hash) {
  try {
    return document.querySelector(hash);
  } catch {
    return null;
  }
}

function showView(id) {
  for (const viewId of VIEWS) {
    const view = document.getElementById(viewId);
    if (view) view.hidden = viewId !== id;
  }
}

function showError(title, text) {
  showView('errorView');
  const titleEl = $('#errorTitle');
  const textEl = $('#errorText');
  if (titleEl) titleEl.textContent = title;
  if (textEl) textEl.textContent = text;
  document.title = 'oops · Rose Wishes';
  scrollToTop();
}

function scrollToTop() {
  window.scrollTo(0, 0);
}

function teardownCard() {
  if (state.cakeCtl) {
    state.cakeCtl.destroy();
    state.cakeCtl = null;
  }
  state.card = null;
  document.body.classList.remove('is-intro');
  audio.disable();
  const mount = $('#cardMount');
  if (mount) mount.innerHTML = '';
}

async function getCard(id) {
  const response = await fetch(`/api/cards/${id}`, {
    headers: { Accept: 'application/json' }
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Card request failed');
  return response.json();
}

/* ---------- card rendering ---------- */

function renderCard(card, { demo = false } = {}) {
  state.card = card;
  const mount = $('#cardMount');
  if (!mount) return;
  mount.innerHTML = '';
  closeLightbox();

  const template = $('#cardTemplate');
  const fragment = template.content.cloneNode(true);
  mount.appendChild(fragment);

  const page = mount.querySelector('#cardPage');
  const theme = THEMES.includes(card.theme) ? card.theme : DEFAULT_THEME;
  if (page) page.classList.add(`theme-${theme}`, 'card-glass');
  createFloatingSparkles(page, 18);

  /* ---- light / dark theme toggle ---- */
  const themeToggle = mount.querySelector('#themeToggle');
  const lightTheme = theme === 'midnight' ? DEFAULT_THEME : theme;
  let isDark = theme === 'midnight';

  const paintThemeToggle = () => {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('.theme-icon');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
    themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    themeToggle.title = isDark ? 'Light mode' : 'Dark mode';
  };

  if (themeToggle) {
    paintThemeToggle();
    themeToggle.addEventListener('click', () => {
      isDark = !isDark;
      for (const name of THEMES) page.classList.remove(`theme-${name}`);
      page.classList.add(isDark ? 'theme-midnight' : `theme-${lightTheme}`);
      paintThemeToggle();
    });
  }

  const name = card.name || 'you';
  const from = card.from || '';
  const message = card.message || '';
  const photos = (Array.isArray(card.photos) ? card.photos : card.photo ? [card.photo] : [])
    .filter((src) => typeof src === 'string' && src.length > 0)
    .slice(0, MAX_PHOTOS);
  const caption = card.caption || (photos.length ? 'a little memory' : 'us, being us');
  const candles = Number.isFinite(Number(card.candles)) ? Number(card.candles) : 5;

  setText(mount, '#introName', name);
  setText(mount, '#introFrom', from ? `from ${from}, with love` : 'with love, from someone');
  setText(mount, '#cardName', name);
  setText(
    mount,
    '#cardFrom',
    from ? `from ${from}, with a ridiculous amount of love` : 'with a ridiculous amount of love'
  );
  setText(mount, '#letterToName', name);
  setText(mount, '#letterFromName', from || 'someone who loves you');
  setText(mount, '#photoCaption', caption);

  const introNote = mount.querySelector('#introNote');
  if (introNote) {
    introNote.textContent = card.music
      ? 'sound on for the full effect · petals inside'
      : 'petals inside · tap to open';
  }

  const agePill = mount.querySelector('#agePill');
  if (agePill) {
    if (card.age) {
      agePill.textContent = `turning ${card.age}`;
      agePill.hidden = false;
    } else {
      agePill.hidden = true;
    }
  }

  const letterMessage = mount.querySelector('#letterMessage');
  if (letterMessage) {
    letterMessage.textContent = message;
    const font = FONTS.includes(card.font) ? card.font : 'caveat';
    applyLetterFont(letterMessage, font);
  }

  if (demo) {
    const banner = document.createElement('p');
    banner.className = 'demo-banner';
    banner.innerHTML =
      '<span aria-hidden="true">✿</span> this is a sample card — <a href="/create" data-link>make one for someone you love</a>';
    const hero = mount.querySelector('.card-hero');
    if (hero) hero.appendChild(banner);
  }

  /* photos + lightbox */
  const photoButton = mount.querySelector('#photoButton');
  const photoImage = mount.querySelector('#cardPhoto');
  const photoPlaceholder = mount.querySelector('#cardPhotoPlaceholder');
  const photoCount = mount.querySelector('#photoCount');
  const photoThumbs = mount.querySelector('#photoThumbs');
  const photoAlt = (index) =>
    caption
      ? `Photo ${index + 1} of ${photos.length}: ${caption}`
      : photos.length > 1
        ? `Photo ${index + 1} of ${photos.length}`
        : `A photo of ${name}`;

  if (photos.length && photoImage && photoPlaceholder) {
    photoImage.src = photos[0];
    photoImage.alt = photoAlt(0);
    photoImage.hidden = false;
    photoPlaceholder.hidden = true;
    if (photoButton) {
      photoButton.disabled = false;
      photoButton.setAttribute(
        'aria-label',
        photos.length > 1 ? 'Open the polaroid photo gallery' : 'Open the polaroid photo'
      );
      photoButton.addEventListener('click', () => openLightbox(photos, 0, caption));
    }
    if (photoCount && photos.length > 1) {
      photoCount.textContent = `${photos.length} photos`;
      photoCount.hidden = false;
    }
    if (photoThumbs && photos.length > 1) {
      photos.slice(1).forEach((src, offset) => {
        const index = offset + 1;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'photo-thumb';
        button.setAttribute('aria-label', `Open photo ${index + 1} of ${photos.length}`);
        const img = document.createElement('img');
        img.src = src;
        img.alt = photoAlt(index);
        img.loading = 'lazy';
        button.appendChild(img);
        button.addEventListener('click', () => openLightbox(photos, index, caption));
        photoThumbs.appendChild(button);
      });
      photoThumbs.hidden = false;
    }
  } else if (photoButton) {
    photoButton.disabled = true;
    photoButton.setAttribute('aria-disabled', 'true');
  }

  /* music */
  const musicToggle = mount.querySelector('#musicToggle');
  const musicLabel = mount.querySelector('#musicLabel');

  const updateMusicUI = (on) => {
    if (!musicToggle) return;
    musicToggle.setAttribute('aria-pressed', String(on));
    musicToggle.setAttribute('aria-label', on ? 'Turn birthday music off' : 'Turn birthday music on');
    if (musicLabel) musicLabel.textContent = on ? 'music on' : 'music off';
  };

  if (!card.music && musicToggle) {
    musicToggle.hidden = true;
  } else if (musicToggle) {
    updateMusicUI(false);
    musicToggle.addEventListener('click', async () => {
      if (audio.isEnabled) {
        audio.disable();
        toggleMusicNotes(false);
        updateMusicUI(false);
        return;
      }
      const ok = await audio.enable();
      if (ok) toggleMusicNotes(true);
      updateMusicUI(ok);
      if (!ok) toast('your browser muted this card — try tapping again');
    });
  }

  /* intro */
  const intro = mount.querySelector('#introOverlay');
  const content = mount.querySelector('#cardContent');
  const openButton = mount.querySelector('#openCardBtn');

  if (content) {
    content.inert = true;
    content.setAttribute('aria-hidden', 'true');
  }
  document.body.classList.add('is-intro');

  let opened = false;
  if (openButton && intro && content) {
    openButton.addEventListener('click', async () => {
      if (opened) return;
      opened = true;
      intro.classList.add('is-closing');
      document.body.classList.remove('is-intro');
      if (page) page.classList.add('is-open');
      content.inert = false;
      content.removeAttribute('aria-hidden');

      startShower({ count: 120, duration: 11000 });
      rainConfetti(70);

      setTimeout(() => {
        intro.hidden = true;
      }, 760);

      if (card.music) {
        const ok = await audio.enable();
        updateMusicUI(ok);
        if (ok) audio.playChime();
      } else {
        audio.playChime();
      }
    });
  }

  /* cake */
  const cakeCtl = createCake({
    candles,
    els: {
      cake: mount.querySelector('#cake'),
      cakeStage: mount.querySelector('#cakeStage'),
      candlesWrap: mount.querySelector('#candles'),
      statusEl: mount.querySelector('#cakeStatus'),
      cakeHint: mount.querySelector('#cakeHint'),
      cakeActions: mount.querySelector('#cakeActions'),
      blowBtn: mount.querySelector('#blowBtn'),
      micBtn: mount.querySelector('#micBtn'),
      micHud: mount.querySelector('#micHud'),
      micLevel: mount.querySelector('#micLevel'),
      micCancel: mount.querySelector('#micCancel'),
      shakeBtn: mount.querySelector('#shakeBtn'),
      knife: mount.querySelector('#knife'),
      cutRow: mount.querySelector('#cutRow'),
      cutBtn: mount.querySelector('#cutBtn'),
      sliceNote: mount.querySelector('#sliceNote')
    },
    onWish: () => {
      rainConfetti(80);
      shootStar();
      const cakeEl = mount.querySelector('#cake');
      const box = cakeEl.getBoundingClientRect();
      showWishBubble(box.left + box.width / 2, box.top - 10, 'your wish is on its way ✦');
      floatHearts(box.left + box.width / 2, box.top + box.height * 0.3, 10);
    },
    onCut: () => {
      rainConfetti(45);
      burstConfetti(window.innerWidth * 0.5, window.innerHeight * 0.52, 18);
    },
    onMicError: (message) => toast(message)
  });
  state.cakeCtl = cakeCtl;

  /* wrapped gift — open to release balloons + teddy & chocolates + animated wish */
  const giftOpenBtn = mount.querySelector('#giftOpenBtn');
  const giftBox = mount.querySelector('#giftBox');
  const giftInner = mount.querySelector('#giftInner');
  const giftBalloons = mount.querySelector('#giftBalloons');
  const giftMessage = mount.querySelector('#giftMessage');
  const giftTreat = mount.querySelector('#giftTreat');
  const giftHint = mount.querySelector('#giftHint');

  if (giftOpenBtn && giftBox && giftInner) {
    let giftOpened = false;
    const openGift = () => {
      if (giftOpened) return;
      giftOpened = true;
      giftBox.classList.add('is-opened');
      if (giftHint) giftHint.hidden = true;
      giftOpenBtn.hidden = true;
      giftInner.hidden = false;
      if (giftTreat) giftTreat.classList.add('is-revealed');
      setTimeout(() => { flyGiftBalloons(); }, 220);
      setTimeout(() => {
        giftMessage.hidden = false;
        animateHappyBirthday();
      }, 700);
      rainConfetti(90);
      shootStar();
      floatHearts(window.innerWidth / 2, window.innerHeight * 0.42, 14);
      audio.playChime();
    };

    const flyGiftBalloons = () => {
      const colors = ['#ff5a8a', '#ffb3c1', '#ffd3b6', '#b5ead7', '#c7ceea', '#ffb7b2', '#e4c1f9'];
      const count = 6;
      for (let i = 0; i < count; i += 1) {
        const b = document.createElement('div');
        b.className = 'gift-balloon';
        b.style.background = colors[i % colors.length];
        const dx = (i - (count - 1) / 2) * 46 + (Math.random() * 20 - 10);
        const dy = -260 - Math.random() * 130;
        const rot = Math.random() * 20 - 10;
        b.style.setProperty('--dx', `${dx}px`);
        b.style.setProperty('--dy', `${dy}px`);
        b.style.setProperty('--rot', `${rot}deg`);
        b.style.setProperty('--delay', `${i * 0.09}s`);
        giftBalloons.appendChild(b);
        setTimeout(() => b.remove(), 3400);
      }
    };

    const animateHappyBirthday = () => {
      const title = giftMessage.querySelector('.gift-title');
      if (!title) return;
      const text = title.textContent.trim();
      title.textContent = '';
      [...text].forEach((ch, i) => {
        const span = document.createElement('span');
        span.className = 'gift-letter';
        span.textContent = ch === ' ' ? '\u00a0' : ch;
        span.style.transitionDelay = `${0.15 + i * 0.055}s`;
        title.appendChild(span);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          span.style.opacity = '1';
          span.style.transform = 'translateY(0) scale(1)';
        }));
      });
      giftMessage.classList.add('is-shown');
    };

    giftOpenBtn.addEventListener('click', openGift);
    giftOpenBtn.addEventListener('touchstart', (event) => {
      event.preventDefault();
      openGift();
    }, { passive: false });
  }

  /* little love button */
  const loveButton = mount.querySelector('#sendLoveBtn');
  const loveCount = mount.querySelector('#loveCount');
  const loveKey = `roseWishesLove:${demo ? 'demo' : card.id || 'card'}`;
  let loves = readLoveCount(loveKey);

  const paintLove = () => {
    if (!loveCount) return;
    loveCount.textContent =
      loves > 0 ? `${loves} little love${loves === 1 ? '' : 's'} sent so far` : '';
  };
  paintLove();

  if (loveButton) {
    loveButton.addEventListener('click', () => {
      loves += 1;
      writeLoveCount(loveKey, loves);
      paintLove();
      const box = loveButton.getBoundingClientRect();
      floatHearts(box.left + box.width / 2, box.top, 7);
      audio.playChime();
    });
  }

  /* ---- reaction box ---- */
  const reactionRow = mount.querySelector('#reactionRow');
  const reactionNote = mount.querySelector('#reactionNote');
  const reactions = [
    { emoji: '💖', label: 'love' },
    { emoji: '🥳', label: 'celebrate' },
    { emoji: '🥹', label: 'happy tears' },
    { emoji: '🎂', label: 'cake' }
  ];
  if (reactionRow) {
    reactions.forEach((reaction) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'reaction-btn';
      button.innerHTML = `<span aria-hidden="true">${reaction.emoji}</span><span>${reaction.label}</span>`;
      button.addEventListener('click', () => {
        button.classList.add('is-sent');
        const box = button.getBoundingClientRect();
        floatHearts(box.left + box.width / 2, box.top, 6);
        audio.playChime();
        if (reactionNote) {
          reactionNote.textContent = from
            ? `your ${reaction.label} floated back to ${from} ♡`
            : `your ${reaction.label} floated back with love ♡`;
        }
      });
      reactionRow.appendChild(button);
    });
  }

  document.title = `A birthday card for ${name} ♡ | Rose Wishes`;
  scrollToTop();
}

function setText(root, selector, value) {
  const el = root.querySelector(selector);
  if (el) el.textContent = value;
}



function applyLetterFont(element, font) {
  if (!element) return;
  const chosen = FONTS.includes(font) ? font : 'caveat';
  for (const option of FONTS) element.classList.remove(`font-${option}`);
  element.classList.add(`font-${chosen}`);
}

/* ---------- love counts ---------- */

function readLoveCount(key) {
  try {
    const value = Number(window.localStorage.getItem(key));
    return Number.isFinite(value) && value > 0 ? Math.min(value, 99999) : 0;
  } catch {
    return 0;
  }
}

function writeLoveCount(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    /* private mode, no problem */
  }
}

/* ---------- creator ---------- */

function initCreator() {
  if (!creator.ready) {
    creator.ready = true;
    wireCreator();
  }
  syncCreatorPreview();
}

function wireCreator() {
  const nameInput = $('#fieldName');
  const ageInput = $('#fieldAge');
  const fromInput = $('#fieldFrom');
  const messageInput = $('#fieldMessage');
  const captionInput = $('#fieldCaption');
  const photoInput = $('#photoInput');
  const uploadDrop = $('#uploadDrop');
  const form = $('#cardForm');
  const charCount = $('#charCount');

  if (!form) return;

  $$('.theme-option').forEach((button) => {
    button.addEventListener('click', () => {
      creator.theme = button.dataset.theme || 'blush';
      $$('.theme-option').forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      const preview = $('#previewCard');
      if (preview) preview.className = `preview-card theme-${creator.theme}`;
    });
  });

  $$('.font-option').forEach((button) => {
    button.addEventListener('click', () => {
      creator.font = button.dataset.font || 'caveat';
      $$('.font-option').forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      applyLetterFont($('#previewMessage'), creator.font);
      if (messageInput) messageInput.style.fontFamily = FONT_FAMILIES[creator.font];
    });
  });

  const paintCandles = () => {
    const label = $('#candleCount');
    if (label) label.textContent = `${creator.candles} candle${creator.candles === 1 ? '' : 's'}`;
    const minus = $('#candleMinus');
    const plus = $('#candlePlus');
    if (minus) minus.disabled = creator.candles <= 1;
    if (plus) plus.disabled = creator.candles >= 9;
  };

  $('#candleMinus')?.addEventListener('click', () => {
    creator.candles = Math.max(1, creator.candles - 1);
    paintCandles();
  });
  $('#candlePlus')?.addEventListener('click', () => {
    creator.candles = Math.min(9, creator.candles + 1);
    paintCandles();
  });
  paintCandles();

  if (photoInput) {
    photoInput.addEventListener('change', () => {
      if (photoInput.files && photoInput.files.length) handlePhotos(photoInput.files);
    });
  }

  if (uploadDrop) {
    ['dragenter', 'dragover'].forEach((eventName) => {
      uploadDrop.addEventListener(eventName, (event) => {
        event.preventDefault();
        uploadDrop.classList.add('is-dragging');
      });
    });
    ['dragleave', 'dragend', 'drop'].forEach((eventName) => {
      uploadDrop.addEventListener(eventName, (event) => {
        event.preventDefault();
        uploadDrop.classList.remove('is-dragging');
      });
    });
    uploadDrop.addEventListener('drop', (event) => {
      const files = event.dataTransfer && event.dataTransfer.files;
      if (files && files.length) handlePhotos(files);
    });
  }

  [nameInput, ageInput, fromInput, messageInput, captionInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => {
      input.closest('.field')?.classList.remove('has-error');
      hideFormError();
      if (input === messageInput && charCount) {
        charCount.textContent = `${messageInput.value.length} / 1200`;
      }
      syncCreatorPreview();
    });
  });

  form.addEventListener('submit', submitCard);
}

function syncCreatorPreview() {
  const nameInput = $('#fieldName');
  const ageInput = $('#fieldAge');
  const fromInput = $('#fieldFrom');
  const messageInput = $('#fieldMessage');
  const captionInput = $('#fieldCaption');

  const name = nameInput ? nameInput.value.trim() : '';
  const age = ageInput ? ageInput.value.trim() : '';
  const from = fromInput ? fromInput.value.trim() : '';
  const message = messageInput ? messageInput.value.trim() : '';
  const caption = captionInput ? captionInput.value.trim() : '';

  if (messageInput) {
    messageInput.style.fontFamily = FONT_FAMILIES[creator.font] || FONT_FAMILIES.caveat;
  }

  const previewName = $('#previewName');
  const previewAge = $('#previewAge');
  const previewFrom = $('#previewFrom');
  const previewMessage = $('#previewMessage');
  const previewCaption = $('#previewCaption');
  const previewCard = $('#previewCard');

  if (previewName) previewName.textContent = name || 'maya';
  if (previewAge) previewAge.textContent = age ? `turning ${age}` : 'birthday wishes';
  if (previewFrom) previewFrom.textContent = from || 'sam';
  if (previewCaption) previewCaption.textContent = caption || 'us, being us';
  if (previewMessage) {
    previewMessage.textContent =
      message ||
      'I hope this year is gentle with you, and full of the kind of days you want to remember.';
    applyLetterFont(previewMessage, creator.font);
  }
  if (previewCard) previewCard.className = `preview-card theme-${creator.theme}`;

  const previewPhoto = $('#previewPhoto');
  const previewPlaceholder = $('#previewPhotoPlaceholder');
  const previewCount = $('#previewPhotoCount');
  const firstPhoto = creator.photos[0];

  if (previewPhoto && previewPlaceholder) {
    if (firstPhoto) {
      previewPhoto.src = firstPhoto;
      previewPhoto.hidden = false;
      previewPlaceholder.hidden = true;
    } else {
      previewPhoto.hidden = true;
      previewPhoto.removeAttribute('src');
      previewPlaceholder.hidden = false;
    }
  }
  if (previewCount) {
    if (creator.photos.length > 1) {
      previewCount.textContent = String(creator.photos.length);
      previewCount.hidden = false;
    } else {
      previewCount.hidden = true;
    }
  }

  const charCount = $('#charCount');
  if (charCount && messageInput) {
    charCount.textContent = `${messageInput.value.length} / 1200`;
  }
}

async function handlePhotos(fileList) {
  const files = Array.from(fileList || []);
  const drop = $('#uploadDrop');
  const uploadText = $('#uploadText');
  if (!files.length) return;

  const room = MAX_PHOTOS - creator.photos.length;
  if (room <= 0) {
    toast(`that’s all ${MAX_PHOTOS} photos — remove one to add another`);
    return;
  }

  const chosen = files.slice(0, room);
  if (files.length > room) {
    toast(`only ${MAX_PHOTOS} photos fit · adding the first ${room}`);
  }

  if (uploadText) uploadText.textContent = 'tucking your photos in…';
  if (drop) drop.classList.add('is-busy');

  let added = 0;
  try {
    for (const file of chosen) {
      if (!file.type || !file.type.startsWith('image/')) {
        toast('please pick photo files ♡');
        continue;
      }
      try {
        const data = await compressImage(file);
        creator.photos.push(data);
        added += 1;
      } catch (error) {
        toast(error.message || 'that photo didn’t work — try another?');
      }
    }
    if (added) {
      renderPhotoPreviews();
      toast(added === 1 ? 'photo tucked in ♡' : `${added} photos tucked in ♡`);
    }
  } finally {
    if (drop) drop.classList.remove('is-busy');
    const input = $('#photoInput');
    if (input) input.value = '';
    paintUploadPrompt();
  }
}

function renderPhotoPreviews() {
  const list = $('#photoPreviewList');
  if (!list) return;
  list.innerHTML = '';

  creator.photos.forEach((src, index) => {
    const chip = document.createElement('div');
    chip.className = 'photo-chip';

    const img = document.createElement('img');
    img.src = src;
    img.alt = `Photo ${index + 1} of ${creator.photos.length}`;

    const number = document.createElement('span');
    number.className = 'photo-chip-number';
    number.textContent = String(index + 1);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove-photo';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Remove photo ${index + 1}`);
    remove.addEventListener('click', () => removePhoto(index));

    chip.append(img, number, remove);
    list.appendChild(chip);
  });

  list.hidden = creator.photos.length === 0;
  paintUploadPrompt();
  syncCreatorPreview();
}

function paintUploadPrompt() {
  const drop = $('#uploadDrop');
  const uploadText = $('#uploadText');
  const hint = $('#uploadHint');
  const count = creator.photos.length;

  if (drop) drop.hidden = count >= MAX_PHOTOS;
  if (uploadText) {
    uploadText.textContent = count ? 'add another photo' : 'choose photos from your gallery';
  }
  if (hint) {
    if (count >= MAX_PHOTOS) {
      hint.textContent = `that’s all ${MAX_PHOTOS} — remove one to swap it out`;
    } else if (count > 0) {
      hint.textContent = `${count} of ${MAX_PHOTOS} added · drag more in or choose again`;
    } else {
      hint.textContent = `up to ${MAX_PHOTOS} photos · JPG, PNG or WebP · we’ll resize them nicely`;
    }
  }
}

function removePhoto(index) {
  if (index < 0 || index >= creator.photos.length) return;
  creator.photos.splice(index, 1);
  renderPhotoPreviews();
  toast('photo removed');
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('that image format isn’t supported — try a JPG or PNG'));
    };
    image.src = url;
  });
}

async function compressImage(file) {
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('that photo is very large — try one under 20 MB');
  }

  const image = await loadImageFile(file);
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  if (!sourceWidth || !sourceHeight) {
    throw new Error('that photo looks empty — try another?');
  }

  const maxDimension = 1000;
  const maxLength = 380_000;
  const ratio = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
  let targetWidth = Math.max(1, Math.round(sourceWidth * ratio));
  let targetHeight = Math.max(1, Math.round(sourceHeight * ratio));
  let quality = 0.82;
  let data = '';

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fffaf6';
    context.fillRect(0, 0, targetWidth, targetHeight);
    context.drawImage(image, 0, 0, targetWidth, targetHeight);
    data = canvas.toDataURL('image/jpeg', quality);

    if (data.length <= maxLength) break;

    if (quality > 0.6) {
      quality -= 0.08;
    } else {
      targetWidth = Math.max(1, Math.round(targetWidth * 0.82));
      targetHeight = Math.max(1, Math.round(targetHeight * 0.82));
      quality = 0.7;
    }
  }

  if (data.length > maxLength) {
    throw new Error('that photo is still a little heavy — try a smaller one');
  }

  return data;
}

function markFieldError(selector, message) {
  const input = $(selector);
  if (input) {
    input.closest('.field')?.classList.add('has-error');
    input.focus();
  }
  showFormError(message);
}

function showFormError(message) {
  const error = $('#formError');
  if (!error) return;
  error.textContent = message;
  error.hidden = false;
}

function hideFormError() {
  const error = $('#formError');
  if (error) error.hidden = true;
}

async function submitCard(event) {
  event.preventDefault();
  hideFormError();

  const nameInput = $('#fieldName');
  const ageInput = $('#fieldAge');
  const fromInput = $('#fieldFrom');
  const messageInput = $('#fieldMessage');
  const captionInput = $('#fieldCaption');
  const musicInput = $('#fieldMusic');
  const submitButton = $('#createBtn');
  const submitLabel = $('#createBtnLabel');

  const name = nameInput ? nameInput.value.trim() : '';
  const from = fromInput ? fromInput.value.trim() : '';
  const message = messageInput ? messageInput.value.trim() : '';
  const caption = captionInput ? captionInput.value.trim() : '';
  const ageRaw = ageInput ? ageInput.value.trim() : '';

  if (!name) {
    markFieldError('#fieldName', 'please add the birthday person’s name ♡');
    return;
  }

  let age = null;
  if (ageRaw) {
    const parsed = Number(ageRaw);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 120) {
      markFieldError('#fieldAge', 'age should be a whole number between 1 and 120');
      return;
    }
    age = parsed;
  }

  if (!message) {
    markFieldError('#fieldMessage', 'a few words for the letter, please — even one line counts');
    return;
  }

  const photoChars = creator.photos.reduce((total, photo) => total + photo.length, 0);
  if (photoChars > MAX_TOTAL_PHOTO_CHARS) {
    showFormError('those photos add up to a lot — try removing one or two');
    return;
  }

  const payload = {
    name,
    age,
    from,
    message,
    font: creator.font,
    theme: creator.theme,
    candles: creator.candles,
    caption,
    photos: [...creator.photos],
    music: musicInput ? musicInput.checked : true
  };

  if (submitButton) submitButton.disabled = true;
  if (submitLabel) submitLabel.textContent = 'sealing it with a kiss…';

  try {
    const response = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });

    let data = {};
    try {
      data = await response.json();
    } catch {
      /* keep the fallback message */
    }

    if (!response.ok) {
      throw new Error(data.error || 'something went wrong while sealing the card');
    }

    const created = { id: data.id, ...payload };
    state.lastCreated = created;

    const seal = document.createElement('div');
    seal.className = 'envelope-seal';
    seal.textContent = '♡';
    document.body.appendChild(seal);
    requestAnimationFrame(() => seal.classList.add('is-sealing'));
    setTimeout(() => seal.remove(), 1300);

    history.pushState({}, '', `/created/${data.id}`);
    showSent(created, data.id);
  } catch (error) {
    showFormError(error.message || 'something went wrong — please try again ♡');
  } finally {
    if (submitButton) submitButton.disabled = false;
    if (submitLabel) submitLabel.textContent = 'seal it & get my link';
  }
}

/* ---------- sent / share ---------- */

function showSent(card, id) {
  showView('sentView');
  state.sent = { card, id };

  const sentName = $('#sentName');
  if (sentName) sentName.textContent = card.name || 'them';

  const url = `${location.origin}/c/${id}`;
  const shareLink = $('#shareLink');
  if (shareLink) shareLink.value = url;

  const openLink = $('#openCardLink');
  if (openLink) openLink.href = url;

  const whatsapp = $('#whatsappLink');
  if (whatsapp) {
    whatsapp.href = `https://wa.me/?text=${encodeURIComponent(
      `I made you a little birthday card ♡ open it here: ${url}`
    )}`;
  }

  const nativeButton = $('#nativeShareBtn');
  if (nativeButton) nativeButton.hidden = !navigator.share;

  document.title = `your card for ${card.name || 'someone'} ♡ | Rose Wishes`;
  scrollToTop();
  rainConfetti(45);
  toast('your card is ready to send ♡');
}

function wireShareButtons() {
  const copyButton = $('#copyLinkBtn');
  const shareLink = $('#shareLink');
  const nativeButton = $('#nativeShareBtn');

  copyButton?.addEventListener('click', async () => {
    if (!shareLink) return;
    const text = shareLink.value;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        shareLink.focus();
        shareLink.select();
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
    }
    toast(copied ? 'link copied — go make someone’s day ♡' : 'copy it by hand — sorry about that!');
  });

  nativeButton?.addEventListener('click', async () => {
    if (!shareLink || !navigator.share) return;
    try {
      await navigator.share({
        title: 'a little birthday card for you ♡',
        text: 'open this birthday card — there are candles to blow out ♡',
        url: shareLink.value
      });
    } catch {
      /* they cancelled, that's okay */
    }
  });
}

/* ---------- lightbox ---------- */

function wireLightbox() {
  const lightbox = $('#lightbox');
  const closeButton = $('#lightboxClose');
  closeButton?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  $('#lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
  $('#lightboxNext')?.addEventListener('click', () => stepLightbox(1));
  document.addEventListener('keydown', (event) => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    else if (event.key === 'ArrowLeft') stepLightbox(-1);
    else if (event.key === 'ArrowRight') stepLightbox(1);
  });
}

function openLightbox(photos, index = 0, caption = '') {
  const list = (Array.isArray(photos) ? photos : photos ? [photos] : []).filter(Boolean);
  const lightbox = $('#lightbox');
  if (!lightbox || !list.length) return;

  lightboxState.photos = list;
  lightboxState.caption = caption || '';
  lightboxState.index = Math.max(0, Math.min(index, list.length - 1));

  paintLightbox();
  lightbox.hidden = false;
  document.body.classList.add('is-locked');
  $('#lightboxClose')?.focus();
}

function paintLightbox() {
  const { photos, caption, index } = lightboxState;
  const image = $('#lightboxImg');
  const captionEl = $('#lightboxCaption');
  const counter = $('#lightboxCounter');
  const prev = $('#lightboxPrev');
  const next = $('#lightboxNext');
  if (!image || !photos.length) return;

  image.src = photos[index];
  image.alt = caption
    ? `Photo ${index + 1} of ${photos.length}: ${caption}`
    : `Photo ${index + 1} of ${photos.length}`;
  if (captionEl) captionEl.textContent = caption;
  if (counter) {
    counter.textContent = `${index + 1} / ${photos.length}`;
    counter.hidden = photos.length < 2;
  }
  if (prev) prev.hidden = photos.length < 2;
  if (next) next.hidden = photos.length < 2;
}

function stepLightbox(delta) {
  const count = lightboxState.photos.length;
  if (count < 2) return;
  lightboxState.index = (lightboxState.index + delta + count) % count;
  paintLightbox();
}

function closeLightbox() {
  const lightbox = $('#lightbox');
  lightboxState.photos = [];
  lightboxState.caption = '';
  lightboxState.index = 0;
  if (!lightbox || lightbox.hidden) {
    document.body.classList.remove('is-locked');
    return;
  }
  lightbox.hidden = true;
  const image = $('#lightboxImg');
  if (image) image.removeAttribute('src');
  document.body.classList.remove('is-locked');
}

/* ---------- nav & toasts ---------- */

function wireNavigation() {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    if (link.target === '_blank' || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin) return;

    event.preventDefault();
    if (url.pathname === location.pathname && url.search === location.search) {
      if (url.hash) {
        const target = safeQuery(url.hash);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
    route();
  });

  window.addEventListener('popstate', () => route());
}

function toast(message) {
  const element = $('#toast');
  if (!element) return;
  clearTimeout(toastTimer);
  element.textContent = message;
  element.classList.add('is-visible');
  toastTimer = setTimeout(() => element.classList.remove('is-visible'), 3400);
}
