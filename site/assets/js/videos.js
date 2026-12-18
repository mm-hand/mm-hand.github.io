// One entry per clip, shared by the English and Chinese pages.
// Add a verified Bilibili embed as bilibili: { bvid: '…', page: 1, cid: '…' } (cid is optional).
const isChinese = document.documentElement.lang.startsWith('zh');
const videos = {
  'promotional-film': { youtube: 'AgaGLTgmuiM', bilibili: { bvid: 'BV1fbCqzFEwq', page: 1 } },
  'teleoperation-1': { youtube: '5gD8neGELpE', bilibili: { bvid: 'BV1fbCqzFE3Y', page: 1 } },
  'teleoperation-2': { youtube: 'T_N73eXVC64', bilibili: { bvid: 'BV1E4CqzaE6N', page: 1 } },
  'teleoperation-3': { youtube: 'KXA_4oH7z9o', bilibili: { bvid: 'BV1E4CqzaES7', page: 1 } },
  'teleoperation-4': { youtube: 'ocsFoof8kQs', bilibili: { bvid: 'BV1f4CqzhE2M', page: 1 } },
  'winch-end-knot': { youtube: '1FA_jOTAT4M', bilibili: { bvid: 'BV1TryNzdEqQ', page: 1 } },
  'heat-set-inserts': { youtube: '9tH3kKlRbXg', bilibili: { bvid: 'BV1AJCqzTEab', page: 1 } },
  'dip-pip-assembly': { youtube: 'lFFs9tbzXIM', bilibili: { bvid: 'BV1NdCqzkEv5', page: 1 } },
  'pip-mcp-assembly': { youtube: 'JfSH233NS0g', bilibili: { bvid: 'BV1WjCqzuEZe', page: 1 } },
  'mcp-joint-tendon-routing': { youtube: 'Ciqr_1-deO8', bilibili: { bvid: 'BV1N5Cqz6Eq1', page: 1 } },
  'finger-base-assembly': { youtube: 'Mu6bpvDZWh8', bilibili: { bvid: 'BV1bUCqz7EVc', page: 1 } },
  'thumb-base-assembly': { youtube: 'XlYVvbB1a9g', bilibili: { bvid: 'BV1U2CqzmEdj', page: 1 } },
  'return-spring-installation': { youtube: 'nEauG5vvQkA', bilibili: { bvid: 'BV1PjCqzuEZx', page: 1 } },
  'encoder-installation': { youtube: 'x3vk7juLeNw', bilibili: { bvid: 'BV1S2CqzmEu6', page: 1 } },
  'hand-and-thumb-installation': { youtube: 'aJ5MluSaISM', bilibili: { bvid: 'BV1wJCqzTEQw', page: 1 } },
  'palm-tendon-routing': { youtube: '70C4wd-y7Ak', bilibili: { bvid: 'BV1N5Cqz6ENg', page: 1 } },
  'motor-hub-assembly': { youtube: 'Skl4Uj7qJ04', bilibili: { bvid: 'BV1P5Cqz6EfT', page: 1 } },
  'tactile-sensor-installation': { youtube: 'LE9ihu3Wagc', bilibili: { bvid: 'BV1S2CqzmEva', page: 1 } },
};

const labels = isChinese ? {
  source: '视频线路', auto: '自动', bilibili: 'B 站', youtube: 'YouTube', missing: '未提供',
  ready: '滚动到此处后加载播放器。', checking: '正在选择视频线路…',
  unavailable: '此线路暂无可播放的视频，请选择其他可用线路。',
} : {
  source: 'Video source', auto: 'Auto', bilibili: 'Bilibili', youtube: 'YouTube', missing: 'unavailable',
  ready: 'The player loads as you scroll here.', checking: 'Selecting a video source…',
  unavailable: 'This source is unavailable for this video. Select another available source below.',
};

const preferenceKey = 'mm-hand:video-source';
const regionKey = 'mm-hand:video-region';
const isSource = value => value === 'youtube' || value === 'bilibili';
let preference = 'auto';
try {
  const saved = localStorage.getItem(preferenceKey);
  if (isSource(saved)) preference = saved;
} catch { /* Playback still works if browser storage is blocked. */ }

// undefined = not resolved. Bilibili is the fallback when the region cannot be detected.
let automatic;
let detected = false;
let lookup;
const active = new Set();

async function detectSource() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(regionKey));
    if (isSource(cached?.source) && cached.expires > Date.now()) return { source: cached.source, detected: cached.detected !== false };
  } catch { /* Ignore blocked storage and invalid entries. */ }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch('https://api.ip.sb/geoip', {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: controller.signal,
    });
    if (!response.ok) return { source: 'bilibili', detected: false };
    const { country_code: code } = await response.json();
    if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'ZZ') {
      return { source: 'bilibili', detected: false };
    }
    const source = code === 'CN' ? 'bilibili' : 'youtube';
    try {
      sessionStorage.setItem(regionKey, JSON.stringify({ source, detected: true, expires: Date.now() + 30 * 60 * 1000 }));
    } catch { /* Do not cache if session storage is blocked. */ }
    return { source, detected: true };
  } catch {
    // Offline, blocked by a content blocker, or timed out: play Bilibili rather than nothing.
    return { source: 'bilibili', detected: false };
  } finally {
    clearTimeout(timeout);
  }
}

function embedUrl(video, source) {
  if (source === 'youtube' && video.youtube) return `https://www.youtube.com/embed/${video.youtube}?playsinline=1`;
  if (source !== 'bilibili' || !video.bilibili) return '';
  const { bvid, page = 1, cid } = video.bilibili;
  const params = new URLSearchParams({ bvid, p: page, autoplay: '0', danmaku: '0', isOutside: 'true' });
  if (cid) params.set('cid', cid);
  return `https://player.bilibili.com/player.html?${params}`;
}

// A clip can be missing from one platform. Fall back to the other one rather than
// showing an empty frame, even when the visitor's region is unknown.
function sourceFor(video, source) {
  if (video[source]) return source;
  const other = source === 'bilibili' ? 'youtube' : 'bilibili';
  return video[other] ? other : source;
}

function refresh() {
  if (active.size && preference === 'auto' && automatic === undefined && !lookup) {
    lookup = detectSource().then(result => {
      automatic = result.source;
      detected = result.detected;
      lookup = null;
      refresh();
    });
  }
  const chosen = preference === 'auto' ? automatic : preference;
  for (const player of players.values()) {
    player.select.value = preference;
    player.select.options[0].textContent = detected ? `${labels.auto} · ${labels[automatic]}` : labels.auto;
    const source = chosen === undefined ? undefined : sourceFor(player.video, chosen);
    const picking = automatic === undefined && preference === 'auto';
    const url = embedUrl(player.video, source);
    if (!active.has(player)) {
      const mounted = player.frame.querySelector('iframe');
      if (mounted && mounted.getAttribute('src') !== url) {
        player.status.textContent = labels.ready;
        player.frame.replaceChildren(player.status);
      }
      continue;
    }
    if (url) {
      if (player.frame.firstElementChild?.getAttribute('src') === url) continue;
      const iframe = document.createElement('iframe');
      iframe.title = player.title;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow = 'encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.loading = 'lazy';
      iframe.src = url;
      player.frame.replaceChildren(iframe);
    } else {
      player.status.textContent = picking ? labels.checking : labels.unavailable;
      if (!player.status.isConnected) player.frame.replaceChildren(player.status);
    }
  }
}

const players = new Map();
for (const slot of document.querySelectorAll('[data-video]')) {
  const video = videos[slot.dataset.video];
  const frame = slot.querySelector('.video-frame');
  if (!video || !frame) continue;
  const title = slot.dataset.videoTitle;
  const status = document.createElement('p');
  status.className = 'video-message';
  status.setAttribute('role', 'status');
  status.textContent = labels.ready;
  frame.replaceChildren(status);

  const label = document.createElement('label');
  label.className = 'video-source';
  label.textContent = labels.source;
  const select = document.createElement('select');
  select.setAttribute('aria-label', `${labels.source} — ${title}`);
  select.add(new Option(labels.auto, 'auto'));
  for (const kind of ['bilibili', 'youtube']) {
    const option = new Option(video[kind] ? labels[kind] : `${labels[kind]} (${labels.missing})`, kind);
    option.disabled = !video[kind];
    select.add(option);
  }
  select.value = preference;
  label.append(select);
  slot.append(label);
  const player = { frame, title, status, select, video };
  players.set(slot, player);
  select.addEventListener('change', () => {
    preference = select.value;
    try {
      if (preference === 'auto') localStorage.removeItem(preferenceKey);
      else localStorage.setItem(preferenceKey, preference);
    } catch { /* Keep the current page's choice even without storage. */ }
    if (preference === 'auto') automatic = undefined;
    active.add(player);
    refresh();
  });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    let changed = false;
    for (const entry of entries) {
      const player = players.get(entry.target);
      if (entry.isIntersecting) {
        active.add(player);
        changed = true;
      } else {
        active.delete(player);
      }
    }
    if (changed) refresh();
  }, { rootMargin: document.querySelector('.hand-model') ? '0px' : '240px 0px' });
  for (const slot of players.keys()) observer.observe(slot);
} else if (players.size) {
  for (const player of players.values()) active.add(player);
  refresh();
}
