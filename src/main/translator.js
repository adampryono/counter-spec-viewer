const { app } = require('electron');
const fs = require('fs');
const https = require('https');
const path = require('path');

const CACHE_FILE = path.join(app.getPath('userData'), 'translation-cache.json');
let translationCache = {};

try {
  if (fs.existsSync(CACHE_FILE)) {
    translationCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  }
} catch { translationCache = {}; }

function saveCache() {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(translationCache), 'utf-8');
  } catch { /* ignore cache write errors */ }
}

function httpGetJson(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 8000 }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        resolve(null);
        return;
      }
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.on('timeout', () => { req.destroy(); resolve(null); });
  });
}

async function translateSingleFallback(text) {
  const c5Url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ko&tl=en&q=${encodeURIComponent(text)}`;
  const c5 = await httpGetJson(c5Url);
  if (Array.isArray(c5) && typeof c5[0] === 'string' && c5[0].trim()) {
    return c5[0].trim();
  }

  const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=ko|en`;
  const mm = await httpGetJson(mmUrl);
  if (mm?.responseData?.translatedText) {
    return mm.responseData.translatedText.trim();
  }

  return text;
}

async function translateChunk(batch) {
  if (batch.length === 1) {
    return [await translateSingleFallback(batch[0])];
  }

  const DELIM = '\n[[[SEP]]]\n';
  const joined = batch.join(DELIM);
  if (joined.length > 3500) {
    const mid = Math.ceil(batch.length / 2);
    const [left, right] = await Promise.all([
      translateChunk(batch.slice(0, mid)),
      translateChunk(batch.slice(mid)),
    ]);
    return [...left, ...right];
  }

  const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ko&tl=en&q=${encodeURIComponent(joined)}`;
  const res = await httpGetJson(url);
  if (Array.isArray(res) && typeof res[0] === 'string') {
    const parts = res[0].split(/\s*\[\[\[SEP\]\]\]\s*/);
    if (parts.length === batch.length) {
      return parts.map(p => p.trim());
    }
  }

  const out = [];
  for (const t of batch) {
    out.push(await translateSingleFallback(t));
  }
  return out;
}

/**
 * Batch-translate an array of Korean strings to English,
 * using persistent disk cache and chunked API requests.
 */
async function translateBatch(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return {};

  const results = {};
  const toFetch = [];

  for (const t of texts) {
    if (!t || typeof t !== 'string') continue;
    if (translationCache[t]) {
      results[t] = translationCache[t];
    } else {
      toFetch.push(t);
    }
  }

  const BATCH_SIZE = 15;
  for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
    const batch = toFetch.slice(i, i + BATCH_SIZE);
    const translatedBatch = await translateChunk(batch);
    batch.forEach((orig, idx) => {
      const en = translatedBatch[idx];
      results[orig] = en || orig;
      if (en && en !== orig) {
        translationCache[orig] = en;
      }
    });
  }

  if (toFetch.length > 0) saveCache();
  return results;
}

module.exports = { translateBatch };
