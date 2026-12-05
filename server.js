'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 5180;
const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data', 'cards');
const INDEX_PATH = path.join(ROOT, 'index.html');

fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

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
const FONTS = ['caveat', 'dancing', 'playfair', 'quicksand', 'courier'];
const MAX_PHOTOS = 6;
const MAX_PHOTO_LENGTH = 600_000;
const MAX_PHOTOS_TOTAL = 3_000_000;
const THEME_COLORS = {
  'cream-garden': '#fdfbf6',
  'pastel-scrapbook': '#fff8f5',
  'lavender-bloom': '#faf5ff',
  'retro-polaroid': '#fbf4ea',
  'warm-gold': '#fdf8ef',
  midnight: '#0a0f1a',
  blush: '#fff4f6',
  lavender: '#f9f4ff',
  mint: '#f3fcf8',
  peach: '#fff8f2',
  sky: '#f4f9ff'
};

const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const limit = 60;
  const entry = hits.get(ip);
  if (!entry || now - entry.start > windowMs) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function validateCard(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Missing card details.' };

  const name = cleanText(raw.name, 40);
  const from = cleanText(raw.from, 40);
  const message = cleanText(raw.message, 2000);
  const caption = cleanText(raw.caption, 60);

  if (!name) return { error: 'Please add the birthday person’s name.' };
  if (!message) return { error: 'Please write a few words for your letter.' };

  let age = null;
  if (raw.age !== null && raw.age !== undefined && String(raw.age).trim() !== '') {
    const n = Number(raw.age);
    if (!Number.isFinite(n) || n < 1 || n > 120) {
      return { error: 'Age should be between 1 and 120.' };
    }
    age = Math.round(n);
  }

  const font = FONTS.includes(raw.font) ? raw.font : 'caveat';
  const theme = THEMES.includes(raw.theme) ? raw.theme : 'lavender-bloom';

  let candles = Number(raw.candles);
  if (!Number.isFinite(candles)) candles = 5;
  candles = Math.max(1, Math.min(9, Math.round(candles)));

  const incoming = Array.isArray(raw.photos)
    ? raw.photos
    : typeof raw.photo === 'string' && raw.photo.length > 0
      ? [raw.photo]
      : [];

  if (incoming.length > MAX_PHOTOS) {
    return { error: `You can add up to ${MAX_PHOTOS} photos.` };
  }

  const photos = [];
  for (const candidate of incoming) {
    if (typeof candidate !== 'string' || !candidate) continue;
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(candidate)) {
      return { error: 'That photo format is not supported.' };
    }
    if (candidate.length > MAX_PHOTO_LENGTH) {
      return { error: 'One of those photos is a little too big. Try a smaller one.' };
    }
    const total = photos.reduce((sum, item) => sum + item.length, 0) + candidate.length;
    if (total > MAX_PHOTOS_TOTAL) {
      return { error: 'Those photos add up to a lot — try one or two fewer.' };
    }
    photos.push(candidate);
  }

  return {
    card: {
      name,
      age,
      from,
      message,
      font,
      theme,
      candles,
      caption,
      photos,
      music: raw.music !== false,
      createdAt: new Date().toISOString()
    }
  };
}

async function readCard(id) {
  if (!/^[a-f0-9]{12}$/.test(id)) return null;
  try {
    const raw = await fsp.readFile(path.join(DATA_DIR, `${id}.json`), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function saveCard(card) {
  const id = crypto.randomBytes(6).toString('hex');
  await fsp.writeFile(path.join(DATA_DIR, `${id}.json`), JSON.stringify(card), 'utf8');
  return id;
}

function serveIndex(res, card) {
  let html;
  try {
    html = fs.readFileSync(INDEX_PATH, 'utf8');
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('index.html is missing.');
    return;
  }

  let title = 'Rose Wishes — birthday cards that feel like a hug';
  let description =
    'Write a letter, add your favourite photos, and send a birthday cake with real candles. One link, a whole lot of love.';
  let themeColor = '#fff7f2';

  if (card) {
    title = `A birthday card for ${card.name} ♡ | Rose Wishes`;
    description = `${
      card.from ? `${card.from} sent` : 'Someone sent'
    } you a birthday card. Open it to make a wish, blow out the candles & cut the cake.`;
    themeColor = THEME_COLORS[card.theme] || themeColor;
  }

  html = html
    .replaceAll('__TITLE__', escapeHtml(title))
    .replaceAll('__DESCRIPTION__', escapeHtml(description))
    .replaceAll('__THEME_COLOR__', themeColor);

  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  res.end(html);
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function serveStatic(pathname, res) {
  const filePath = path.normalize(path.join(ROOT, pathname));
  if (!filePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const stat = await fsp.stat(filePath);
    if (!stat.isFile()) throw new Error('not a file');
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  try {
    if (req.method === 'GET' && pathname === '/health') {
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/cards') {
      const ip =
        req.headers['x-forwarded-for']?.split(',')[0].trim() ||
        req.socket.remoteAddress ||
        'unknown';
      if (rateLimited(ip)) {
        return sendJson(res, 429, { error: 'A little too fast — please try again in a minute.' });
      }

      let raw;
      try {
        const body = await readBody(req, 5_000_000);
        raw = JSON.parse(body);
      } catch (err) {
        return sendJson(res, err.status || 400, {
          error: err.status === 413 ? 'That card is too big — try fewer or smaller photos.' : 'Invalid card data.'
        });
      }

      const result = validateCard(raw);
      if (result.error) return sendJson(res, 400, { error: result.error });

      const id = await saveCard(result.card);
      return sendJson(res, 201, { id });
    }

    const apiMatch = pathname.match(/^\/api\/cards\/([a-f0-9]{12})$/);
    if (req.method === 'GET' && apiMatch) {
      const card = await readCard(apiMatch[1]);
      if (!card) return sendJson(res, 404, { error: 'Card not found.' });
      return sendJson(res, 200, { id: apiMatch[1], ...card });
    }

    if (req.method === 'GET') {
      const cardMatch = pathname.match(/^\/(?:c|created)\/([a-f0-9]{12})$/);
      if (cardMatch) {
        const card = await readCard(cardMatch[1]);
        return serveIndex(res, card);
      }

      if (pathname === '/' || pathname === '/create' || pathname === '/demo' || pathname === '/sent') {
        return serveIndex(res, null);
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Not found.' });
      }

      const ext = path.extname(pathname).toLowerCase();
      if (ext && MIME[ext]) {
        return serveStatic(pathname, res);
      }

      return serveIndex(res, null);
    }

    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    }
    res.end(JSON.stringify({ error: 'Something went wrong.' }));
  }
});

server.listen(PORT, () => {
  console.log(`\n  Rose Wishes is running at http://localhost:${PORT}\n`);
});
