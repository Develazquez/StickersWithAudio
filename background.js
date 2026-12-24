const WA_URL = 'https://web.whatsapp.com/';
const pendingOpen = new Set();

const ALLOWED_MEDIA_HOSTS = new Set([
  'i.imgflip.com',
  'www.myinstants.com',
  'api.memegen.link',
]);

function isAllowedMediaHost(hostname) {
  if (ALLOWED_MEDIA_HOSTS.has(hostname)) return true;
  if (hostname === 'giphy.com' || hostname.endsWith('.giphy.com')) return true;
  if (hostname === 'tenor.com' || hostname.endsWith('.tenor.com')) return true;
  return false;
}

let memesCache = { data: null, ts: 0 };
const MEMES_TTL_MS = 5 * 60 * 1000;

async function togglePanelIn(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { scs: 'togglePanel' });
  } catch {
    await chrome.tabs.reload(tabId);
    pendingOpen.add(tabId);
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  if (tab && tab.url && tab.url.startsWith(WA_URL)) {
    return togglePanelIn(tab.id);
  }
  const [waTab] = await chrome.tabs.query({ url: WA_URL + '*' });
  if (waTab) {
    await chrome.tabs.update(waTab.id, { active: true });
    await chrome.windows.update(waTab.windowId, { focused: true });
    return togglePanelIn(waTab.id);
  }
  const created = await chrome.tabs.create({ url: WA_URL });
  pendingOpen.add(created.id);
});

async function fetchMemes() {
  const now = Date.now();
  if (memesCache.data && now - memesCache.ts < MEMES_TTL_MS) {
    return { memes: memesCache.data, total: memesCache.data.length };
  }
  const [imgflipRes, memegenRes] = await Promise.allSettled([
    fetch('https://api.imgflip.com/get_memes').then((r) => (r.ok ? r.json() : null)),
    fetch('https://api.memegen.link/templates/').then((r) => (r.ok ? r.json() : null)),
  ]);
  const list = [];
  if (imgflipRes.status === 'fulfilled' && imgflipRes.value?.success) {
    for (const m of imgflipRes.value.data?.memes || []) {
      list.push({ id: `imgflip-${m.id}`, name: m.name, url: m.url, source: 'Imgflip' });
    }
  }
  if (memegenRes.status === 'fulfilled' && Array.isArray(memegenRes.value)) {
    for (const m of memegenRes.value) {
      if (m && m.blank) list.push({ id: `memegen-${m.id}`, name: m.name || m.id, url: m.blank, source: 'Memegen' });
    }
  }
  const seen = new Set();
  const combined = [];
  for (const item of list) {
    const k = (item.name || '').trim().toLowerCase();
    if (!item.url || seen.has(k)) continue;
    seen.add(k);
    combined.push(item);
  }
  if (!combined.length) throw new Error('No se pudieron cargar las plantillas de memes');
  memesCache = { data: combined, ts: now };
  return { memes: combined, total: combined.length };
}

async function fetchGifs({ q = '', offset = 0, tenorPos = '', giphyKey = '', tenorKey = '' }) {
  const configured = { giphy: Boolean(giphyKey), tenor: Boolean(tenorKey) };
  if (!configured.giphy && !configured.tenor) {
    return { gifs: [], hasNext: false, tenorPos: '', nextOffset: 0, configured };
  }
  const perProvider = configured.giphy && configured.tenor ? 12 : 24;

  const giphyTask = configured.giphy
    ? (async () => {
        const ep = q ? 'https://api.giphy.com/v1/gifs/search' : 'https://api.giphy.com/v1/gifs/trending';
        const u = new URL(ep);
        u.searchParams.set('api_key', giphyKey);
        u.searchParams.set('limit', String(perProvider));
        u.searchParams.set('offset', String(offset));
        u.searchParams.set('rating', 'pg-13');
        if (q) u.searchParams.set('q', q);
        const r = await fetch(u.toString());
        if (!r.ok) throw new Error(`GIPHY HTTP ${r.status}`);
        const j = await r.json();
        const items = (j.data || []).map((g) => ({
          id: `giphy-${g.id}`,
          title: g.title || 'GIF',
          previewUrl: g.images?.fixed_width_small?.url || g.images?.fixed_width?.url || g.images?.original?.url,
          gifUrl: g.images?.downsized_medium?.url || g.images?.fixed_width?.url || g.images?.original?.url,
          source: 'GIPHY',
        }));
        return { items, hasNext: offset + items.length < (j.pagination?.total_count || 0) };
      })()
    : Promise.resolve({ items: [], hasNext: false });

  const tenorTask = configured.tenor
    ? (async () => {
        const ep = q ? 'https://tenor.googleapis.com/v2/search' : 'https://tenor.googleapis.com/v2/featured';
        const u = new URL(ep);
        u.searchParams.set('key', tenorKey);
        u.searchParams.set('client_key', 'sticker_con_sonido');
        u.searchParams.set('limit', String(perProvider));
        u.searchParams.set('media_filter', 'gif,tinygif');
        if (q) u.searchParams.set('q', q);
        if (tenorPos) u.searchParams.set('pos', tenorPos);
        const r = await fetch(u.toString());
        if (!r.ok) throw new Error(`Tenor HTTP ${r.status}`);
        const j = await r.json();
        const items = (j.results || []).map((g) => ({
          id: `tenor-${g.id}`,
          title: g.content_description || g.title || 'GIF',
          previewUrl: g.media_formats?.tinygif?.url || g.media_formats?.gif?.url,
          gifUrl: g.media_formats?.gif?.url || g.media_formats?.tinygif?.url,
          source: 'Tenor',
        }));
        return { items, nextPos: j.next || '' };
      })()
    : Promise.resolve({ items: [], nextPos: '' });

  const [gRes, tRes] = await Promise.allSettled([giphyTask, tenorTask]);
  const gData = gRes.status === 'fulfilled' ? gRes.value : { items: [], hasNext: false };
  const tData = tRes.status === 'fulfilled' ? tRes.value : { items: [], nextPos: '' };
  const warnings = [];
  if (gRes.status === 'rejected') warnings.push(gRes.reason?.message || 'Error GIPHY');
  if (tRes.status === 'rejected') warnings.push(tRes.reason?.message || 'Error Tenor');

  const gifs = [];
  const maxLen = Math.max(gData.items.length, tData.items.length);
  for (let i = 0; i < maxLen; i++) {
    if (gData.items[i]) gifs.push(gData.items[i]);
    if (tData.items[i]) gifs.push(tData.items[i]);
  }
  return {
    gifs,
    hasNext: Boolean(gData.hasNext || tData.nextPos),
    nextOffset: offset + gData.items.length,
    tenorPos: tData.nextPos || '',
    configured,
    warning: warnings.join(' · '),
  };
}

async function fetchSounds({ q = '', page = 1 }) {
  const u = new URL('https://www.myinstants.com/api/v1/instants/');
  u.searchParams.set('format', 'json');
  u.searchParams.set('page', String(Math.max(1, Number(page) || 1)));
  if (q.trim()) u.searchParams.set('name', q.trim());
  const r = await fetch(u.toString());
  if (!r.ok) throw new Error(`MyInstants HTTP ${r.status}`);
  const j = await r.json();
  const sounds = (j.results || [])
    .filter((item) => item && item.sound)
    .map((item) => ({
      name: item.name || 'Sonido',
      slug: item.slug || '',
      sound: item.sound,
    }));
  return { sounds, hasNext: Boolean(j.next), count: j.count || sounds.length };
}

async function fetchMediaBase64(urlStr) {
  const target = new URL(urlStr);
  if (target.protocol !== 'https:' || !isAllowedMediaHost(target.hostname)) {
    throw new Error('Dominio no permitido');
  }
  const r = await fetch(target.toString());
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const mime = r.headers.get('content-type') || 'application/octet-stream';
  const buf = new Uint8Array(await r.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < buf.length; i += chunkSize) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunkSize));
  }
  return { b64: btoa(binary), mime };
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return false;

  if (msg.scs === 'pageReady' && sender.tab && pendingOpen.has(sender.tab.id)) {
    pendingOpen.delete(sender.tab.id);
    chrome.tabs.sendMessage(sender.tab.id, { scs: 'togglePanel' }).catch(() => {});
    return false;
  }

  if (msg.scs === 'api') {
    (async () => {
      try {
        let data;
        if (msg.action === 'memes') data = await fetchMemes();
        else if (msg.action === 'gifs') data = await fetchGifs(msg.params || {});
        else if (msg.action === 'sounds') data = await fetchSounds(msg.params || {});
        else if (msg.action === 'media') data = await fetchMediaBase64(msg.params?.url || '');
        else throw new Error('Acción desconocida');
        sendResponse({ ok: true, data });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }

  return false;
});
