/**
 * VAANILAI24 — script.js  v3.0
 * UI/UX Pro Max Design Intelligence Engine
 * "Your World. Your Weather. Your Moment."
 */
'use strict';

/* ═══════════════════════════════════════
   API CONFIGURATION
═══════════════════════════════════════ */
const GEO_API  = 'https://geocoding-api.open-meteo.com/v1/search';
const WTHR_API = 'https://api.open-meteo.com/v1/forecast';

/** WMO Weather Codes & Classification */
const WMO = {
  0:  { label: 'Clear Sky',                 theme: 'sunny',  icon: 'sun' },
  1:  { label: 'Mainly Clear',              theme: 'sunny',  icon: 'sun' },
  2:  { label: 'Partly Cloudy',             theme: 'cloudy', icon: 'cloud-sun' },
  3:  { label: 'Overcast',                  theme: 'cloudy', icon: 'cloud' },
  45: { label: 'Foggy',                     theme: 'cloudy', icon: 'fog' },
  48: { label: 'Icy Fog',                   theme: 'cloudy', icon: 'fog' },
  51: { label: 'Light Drizzle',             theme: 'rainy',  icon: 'rain-light' },
  53: { label: 'Drizzle',                   theme: 'rainy',  icon: 'rain' },
  55: { label: 'Heavy Drizzle',             theme: 'rainy',  icon: 'rain-heavy' },
  56: { label: 'Freezing Drizzle',          theme: 'snowy',  icon: 'snow' },
  57: { label: 'Heavy Freezing Drizzle',    theme: 'snowy',  icon: 'snow' },
  61: { label: 'Light Rain',               theme: 'rainy',  icon: 'rain-light' },
  63: { label: 'Rain',                      theme: 'rainy',  icon: 'rain' },
  65: { label: 'Heavy Rain',               theme: 'rainy',  icon: 'rain-heavy' },
  66: { label: 'Freezing Rain',             theme: 'snowy',  icon: 'snow' },
  67: { label: 'Heavy Freezing Rain',       theme: 'snowy',  icon: 'snow' },
  71: { label: 'Light Snow',               theme: 'snowy',  icon: 'snow' },
  73: { label: 'Snow',                      theme: 'snowy',  icon: 'snow' },
  75: { label: 'Heavy Snow',               theme: 'snowy',  icon: 'snow' },
  77: { label: 'Snow Grains',              theme: 'snowy',  icon: 'snow' },
  80: { label: 'Light Showers',            theme: 'rainy',  icon: 'rain-light' },
  81: { label: 'Showers',                  theme: 'rainy',  icon: 'rain' },
  82: { label: 'Violent Showers',          theme: 'rainy',  icon: 'rain-heavy' },
  85: { label: 'Light Snow Showers',       theme: 'snowy',  icon: 'snow' },
  86: { label: 'Heavy Snow Showers',       theme: 'snowy',  icon: 'snow' },
  95: { label: 'Thunderstorm',             theme: 'stormy', icon: 'thunder' },
  96: { label: 'Thunderstorm w/ Hail',     theme: 'stormy', icon: 'thunder' },
  99: { label: 'Thunderstorm, Heavy Hail', theme: 'stormy', icon: 'thunder' },
};

const WIND_DIRS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];

const LS = {
  recent:     'v24_recent',
  favs:       'v24_favs',
  unit:       'v24_unit',
  theme:      'v24_theme',
  userEmail:  'v24_user_email',
  alertsOn:   'v24_alerts_enabled',
  sentAlerts: 'v24_sent_alerts',
};

/**
 * Optional EmailJS configuration for automatic background Gmail delivery
 * (Create a free account at https://www.emailjs.com/ and paste your IDs below)
 */
const EMAILJS_CONFIG = {
  SERVICE_ID:  '',
  TEMPLATE_ID: '',
  PUBLIC_KEY:  '',
};

/* ═══════════════════════════════════════
   APPLICATION STATE
═══════════════════════════════════════ */
const state = {
  unit:          localStorage.getItem(LS.unit)  || 'C',
  theme:         localStorage.getItem(LS.theme) || 'light',
  recent:        JSON.parse(localStorage.getItem(LS.recent) || '[]'),
  favs:          JSON.parse(localStorage.getItem(LS.favs)   || '[]'),
  userEmail:     localStorage.getItem(LS.userEmail) || '',
  alertsEnabled: localStorage.getItem(LS.alertsOn) !== 'false',
  lastData:      null,
  lastCity:      null,
  lastAlert:     null,
  clockTick:     null,
  sugDebounce:   null,
};

/* ═══════════════════════════════════════
   DOM UTILITIES
═══════════════════════════════════════ */
const el = (id) => document.getElementById(id);

function setText(id, v) {
  const e = el(id);
  if (e) e.textContent = (v != null && v !== '') ? v : '—';
}

/* ═══════════════════════════════════════
   VECTOR WEATHER ICONS GENERATOR
   (Adheres to UI/UX Pro Max rule: "No Emoji as Structural Icons")
═══════════════════════════════════════ */
function getWeatherSvg(iconType, isDay = true, size = 'sm') {
  const isLg = size === 'lg';
  const w = isLg ? 84 : 28;
  const h = isLg ? 84 : 28;

  if (!isDay && (iconType === 'sun' || iconType === 'cloud-sun')) {
    return `
      <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
        <path d="M42 32A16 16 0 1 1 24 14a20 20 0 1 0 18 18z" fill="url(#moonGrad)"/>
        <circle cx="48" cy="16" r="2" fill="#E2E8F0" opacity=".8"/>
        <circle cx="54" cy="28" r="1.5" fill="#E2E8F0" opacity=".6"/>
        <defs>
          <linearGradient id="moonGrad" x1="16" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop stop-color="#EDE9FE"/>
            <stop offset="100%" stop-color="#A78BFA"/>
          </linearGradient>
        </defs>
      </svg>
    `;
  }

  switch (iconType) {
    case 'sun':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="14" fill="url(#sunCoreGrad)" filter="drop-shadow(0 0 10px rgba(251,191,36,0.5))"/>
          <g class="svg-sun-rays" stroke="url(#sunRayGrad)" stroke-width="3" stroke-linecap="round">
            <line x1="32" y1="8" x2="32" y2="14"/>
            <line x1="32" y1="50" x2="32" y2="56"/>
            <line x1="8" y1="32" x2="14" y2="32"/>
            <line x1="50" y1="32" x2="56" y2="32"/>
            <line x1="15" y1="15" x2="19.2" y2="19.2"/>
            <line x1="44.8" y1="44.8" x2="49" y2="49"/>
            <line x1="15" y1="49" x2="19.2" y2="44.8"/>
            <line x1="44.8" y1="19.2" x2="49" y2="15"/>
          </g>
          <defs>
            <linearGradient id="sunCoreGrad" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
              <stop stop-color="#FDE68A"/>
              <stop offset="100%" stop-color="#F59E0B"/>
            </linearGradient>
            <linearGradient id="sunRayGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop stop-color="#FBBF24"/>
              <stop offset="100%" stop-color="#D97706"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    case 'cloud-sun':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <circle cx="40" cy="22" r="10" fill="url(#sunCoreGrad)"/>
          <path class="svg-cloud-motion" d="M20 48h26a12 12 0 0 0 0-24 16 16 0 0 0-30-2A10 10 0 0 0 20 48z" fill="url(#cloudGrad)" filter="drop-shadow(0 4px 12px rgba(139,92,246,0.2))"/>
          <defs>
            <linearGradient id="cloudGrad" x1="10" y1="20" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stop-color="#FFFFFF"/>
              <stop offset="100%" stop-color="#DDD6FE"/>
            </linearGradient>
            <linearGradient id="sunCoreGrad" x1="30" y1="12" x2="50" y2="32" gradientUnits="userSpaceOnUse">
              <stop stop-color="#FDE68A"/><stop offset="100%" stop-color="#F59E0B"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    case 'cloud':
    case 'fog':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <path class="svg-cloud-motion" d="M18 46h30a11 11 0 0 0 0-22 15 15 0 0 0-28-2A10 10 0 0 0 18 46z" fill="url(#pureCloudGrad)" filter="drop-shadow(0 4px 12px rgba(100,116,139,0.2))"/>
          ${iconType === 'fog' ? `
            <line x1="14" y1="52" x2="50" y2="52" stroke="#A78BFA" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>
            <line x1="18" y1="57" x2="46" y2="57" stroke="#A78BFA" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>
          ` : ''}
          <defs>
            <linearGradient id="pureCloudGrad" x1="10" y1="18" x2="50" y2="46" gradientUnits="userSpaceOnUse">
              <stop stop-color="#F8FAFC"/>
              <stop offset="100%" stop-color="#CBD5E1"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    case 'rain-light':
    case 'rain':
    case 'rain-heavy':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <path d="M18 38h28a10 10 0 0 0 0-20 14 14 0 0 0-26-2A9 9 0 0 0 18 38z" fill="url(#rainCloudGrad)"/>
          <g stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round">
            <line class="svg-drop-1" x1="22" y1="44" x2="19" y2="52"/>
            <line class="svg-drop-2" x1="32" y1="44" x2="29" y2="52"/>
            <line class="svg-drop-3" x1="42" y1="44" x2="39" y2="52"/>
          </g>
          <defs>
            <linearGradient id="rainCloudGrad" x1="12" y1="16" x2="48" y2="40" gradientUnits="userSpaceOnUse">
              <stop stop-color="#E2E8F0"/><stop offset="100%" stop-color="#94A3B8"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    case 'thunder':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <path d="M18 36h28a10 10 0 0 0 0-20 14 14 0 0 0-26-2A9 9 0 0 0 18 36z" fill="url(#darkCloudGrad)"/>
          <path d="M34 34L26 46h7l-3 10 12-14h-7l4-8z" fill="url(#boltGrad)" filter="drop-shadow(0 0 8px rgba(251,191,36,0.8))"/>
          <defs>
            <linearGradient id="darkCloudGrad" x1="12" y1="14" x2="48" y2="38" gradientUnits="userSpaceOnUse">
              <stop stop-color="#475569"/><stop offset="100%" stop-color="#1E293B"/>
            </linearGradient>
            <linearGradient id="boltGrad" x1="26" y1="34" x2="42" y2="56" gradientUnits="userSpaceOnUse">
              <stop stop-color="#FDE047"/><stop offset="100%" stop-color="#F59E0B"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    case 'snow':
      return `
        <svg class="svg-weather-icon ${isLg ? 'icon-lg' : 'icon-sm'}" width="${w}" height="${h}" viewBox="0 0 64 64" fill="none">
          <path d="M18 38h28a10 10 0 0 0 0-20 14 14 0 0 0-26-2A9 9 0 0 0 18 38z" fill="url(#snowCloudGrad)"/>
          <circle cx="22" cy="46" r="2.5" fill="#BAE6FD"/>
          <circle cx="32" cy="51" r="2.5" fill="#BAE6FD"/>
          <circle cx="42" cy="46" r="2.5" fill="#BAE6FD"/>
          <defs>
            <linearGradient id="snowCloudGrad" x1="12" y1="16" x2="48" y2="40" gradientUnits="userSpaceOnUse">
              <stop stop-color="#F0F9FF"/><stop offset="100%" stop-color="#BAE6FD"/>
            </linearGradient>
          </defs>
        </svg>
      `;

    default:
      return `<i data-lucide="sun-medium" class="${isLg ? 'icon-2xl' : 'icon-sm'}"></i>`;
  }
}

/* ═══════════════════════════════════════
   TOAST NOTIFICATION
═══════════════════════════════════════ */
let _toastTimer;
function toast(msg, type = 'info', ms = 3600) {
  const t = el('toast');
  if (!t) return;
  clearTimeout(_toastTimer);
  t.textContent = msg;
  t.className = `toast show ${type}`;
  _toastTimer = setTimeout(() => t.className = 'toast', ms);
}

function showLoading() { el('loading-overlay')?.classList.remove('hidden'); }
function hideLoading() { el('loading-overlay')?.classList.add('hidden'); }

/* ═══════════════════════════════════════
   TEMPERATURE CONVERSION
═══════════════════════════════════════ */
function toCel(c) { return c == null ? null : Math.round(c); }
function toFah(c) { return c == null ? null : Math.round(c * 9/5 + 32); }
function toDisp(c) { return state.unit === 'F' ? toFah(c) : toCel(c); }
function fmtTemp(c) {
  const v = toDisp(c);
  return v == null ? '—' : `${v}°${state.unit}`;
}

/* ═══════════════════════════════════════
   FORMATTING HELPERS
═══════════════════════════════════════ */
function windDir(deg) {
  if (deg == null) return '—';
  return WIND_DIRS[Math.round(deg / 22.5) % 16];
}

function uvInfo(uv) {
  if (uv == null) return { text: '—', cls: '' };
  if (uv <= 2)  return { text: 'Low',      cls: 'uv-low' };
  if (uv <= 5)  return { text: 'Moderate', cls: 'uv-moderate' };
  if (uv <= 7)  return { text: 'High',     cls: 'uv-high' };
  if (uv <= 10) return { text: 'V. High',  cls: 'uv-very-high' };
  return              { text: 'Extreme',  cls: 'uv-extreme' };
}

function greet(h) {
  if (h < 5)  return 'Good Night 🌙';
  if (h < 12) return 'Good Morning ☀️';
  if (h < 17) return 'Good Afternoon 🌤️';
  if (h < 20) return 'Good Evening 🌆';
  return 'Good Night 🌙';
}

function fmtTime(isoStr) {
  if (!isoStr) return '—';
  try {
    const t = isoStr.split('T')[1] || '';
    const [hh, mm] = t.split(':');
    const h = parseInt(hh, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${mm} ${ampm}`;
  } catch { return '—'; }
}

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function fmtDayShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
}

function fmtDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

function countryFlag(code) {
  if (!code || code.length !== 2) return '🌍';
  try {
    return String.fromCodePoint(...[...code.toUpperCase()].map(c => 127397 + c.charCodeAt(0)));
  } catch { return '🌍'; }
}

function localHour(utcOffSec) {
  const ms = Date.now() + (utcOffSec || 0) * 1000;
  return new Date(ms).getUTCHours();
}

function currentHourIdx(times, utcOffSec) {
  if (!times?.length) return 0;
  const lms = Date.now() + (utcOffSec || 0) * 1000;
  const ld  = new Date(lms);
  const prefix = `${ld.getUTCFullYear()}-${String(ld.getUTCMonth()+1).padStart(2,'0')}-${String(ld.getUTCDate()).padStart(2,'0')}T${String(ld.getUTCHours()).padStart(2,'0')}:00`;
  const idx = times.findIndex(t => t.startsWith(prefix));
  return Math.max(idx, 0);
}

/* ═══════════════════════════════════════
   LIVE CLOCK TICKER
═══════════════════════════════════════ */
function startClock(utcOffSec) {
  clearInterval(state.clockTick);
  state.clockTick = setInterval(() => {
    const lms = Date.now() + (utcOffSec || 0) * 1000;
    const d   = new Date(lms);
    const h   = d.getUTCHours();
    const m   = String(d.getUTCMinutes()).padStart(2,'0');
    const s   = String(d.getUTCSeconds()).padStart(2,'0');
    const ap  = h >= 12 ? 'PM' : 'AM';
    setText('cw-time', `${h % 12 || 12}:${m}:${s} ${ap}`);
  }, 1000);
}

/* ═══════════════════════════════════════
   THEME SWITCHER
═══════════════════════════════════════ */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  state.theme = t;
  localStorage.setItem(LS.theme, t);
  el('theme-toggle')?.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
}
function toggleTheme() { applyTheme(state.theme === 'light' ? 'dark' : 'light'); }

/* ═══════════════════════════════════════
   UNIT SWITCHER
═══════════════════════════════════════ */
function applyUnit(u) {
  state.unit = u;
  localStorage.setItem(LS.unit, u);
  el('unit-c')?.classList.toggle('active', u === 'C');
  el('unit-c')?.classList.toggle('is-active', u === 'C');
  el('unit-c')?.setAttribute('aria-checked', u === 'C' ? 'true' : 'false');
  el('unit-f')?.classList.toggle('active', u === 'F');
  el('unit-f')?.classList.toggle('is-active', u === 'F');
  el('unit-f')?.setAttribute('aria-checked', u === 'F' ? 'true' : 'false');
  if (state.lastData) renderWeather(state.lastData, state.lastCity);
}
function toggleUnit() { applyUnit(state.unit === 'C' ? 'F' : 'C'); }

function syncHeroDropdownState() {
  const dd = el('hero-search-dropdown');
  if (!dd) return;
  const hasSug = el('nav-suggestions')?.classList.contains('visible');
  const hasRec = el('recent-searches')?.classList.contains('visible');
  const hasFav = el('fav-cities-hero')?.classList.contains('visible');
  dd.classList.toggle('has-items', Boolean(hasSug || hasRec || hasFav));
}

/* ═══════════════════════════════════════
   RECENT SEARCHES STORAGE
═══════════════════════════════════════ */
function saveRecent(name) {
  if (!name) return;
  state.recent = [name, ...state.recent.filter(c => c.toLowerCase() !== name.toLowerCase())].slice(0, 8);
  localStorage.setItem(LS.recent, JSON.stringify(state.recent));
  renderRecent();
}
function removeRecent(name) {
  state.recent = state.recent.filter(c => c !== name);
  localStorage.setItem(LS.recent, JSON.stringify(state.recent));
  renderRecent();
}
function clearRecent() {
  state.recent = [];
  localStorage.setItem(LS.recent, '[]');
  renderRecent();
}
function renderRecent() {
  const wrap = el('recent-searches');
  const list = el('recent-tags');
  if (!wrap || !list) return;
  if (!state.recent.length) {
    wrap.classList.remove('visible');
    syncHeroDropdownState();
    return;
  }
  wrap.classList.add('visible');
  list.innerHTML = state.recent.map(c =>
    `<button type="button" class="chip" data-city="${c}" aria-label="Search ${c}">
       ${c}<span class="chip-remove" aria-label="Remove ${c}">×</span>
     </button>`
  ).join('');
  list.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', e => {
      if (e.target.classList.contains('chip-remove')) {
        e.stopPropagation();
        removeRecent(btn.dataset.city);
      } else {
        searchCity(btn.dataset.city);
        el('nav-search-wrap')?.classList.remove('is-open');
        el('nav-search-trigger')?.setAttribute('aria-expanded', 'false');
      }
    });
  });
  syncHeroDropdownState();
}

/* ═══════════════════════════════════════
   FAVOURITES STORAGE
═══════════════════════════════════════ */
function isFav(name) {
  return state.favs.some(f => f.toLowerCase() === name.toLowerCase());
}
function toggleFav(name) {
  if (isFav(name)) {
    state.favs = state.favs.filter(f => f.toLowerCase() !== name.toLowerCase());
    toast(`${name} removed from favourites`, 'info');
  } else {
    state.favs = [...state.favs, name].slice(0, 10);
    toast(`${name} saved to favourites`, 'success');
  }
  localStorage.setItem(LS.favs, JSON.stringify(state.favs));
  renderFavs();
  updateFavBtn(name);
}
function updateFavBtn(name) {
  const btn = el('btn-favourite');
  const ico = el('fav-icon-el');
  if (!btn || !ico) return;
  const fav = isFav(name);
  btn.classList.toggle('active', fav);
  btn.setAttribute('aria-label', fav ? `Remove ${name} from favourites` : `Save ${name} to favourites`);
  ico.setAttribute('fill', fav ? '#FBBF24' : 'none');
  ico.style.color = fav ? '#FBBF24' : '';
}
function renderFavs() {
  const wrap = el('fav-cities-hero');
  const list = el('fav-tags-hero');
  if (!wrap || !list) return;
  if (!state.favs.length) {
    wrap.classList.remove('visible');
    syncHeroDropdownState();
    return;
  }
  wrap.classList.add('visible');
  list.innerHTML = state.favs.map(c =>
    `<button type="button" class="chip" data-city="${c}" aria-label="Search ${c}">${c}</button>`
  ).join('');
  list.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      searchCity(btn.dataset.city);
      el('nav-search-wrap')?.classList.remove('is-open');
      el('nav-search-trigger')?.setAttribute('aria-expanded', 'false');
    });
  });
  syncHeroDropdownState();
}

/* ═══════════════════════════════════════
   SEARCH AUTO-SUGGESTIONS (Geocoding API)
═══════════════════════════════════════ */
async function fetchSuggestions(q) {
  if (!q || q.length < 2) return [];
  try {
    const r = await fetch(`${GEO_API}?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
    if (!r.ok) return [];
    return (await r.json()).results || [];
  } catch { return []; }
}

function renderSuggestions(results, dropEl, onSelect) {
  if (!dropEl) return;
  if (!results.length) {
    dropEl.classList.remove('visible');
    syncHeroDropdownState();
    return;
  }
  dropEl.innerHTML = results.map(r =>
    `<div class="suggestion-item" tabindex="0" role="option"
       data-name="${r.name}" data-country="${r.country || ''}"
       data-lat="${r.latitude}" data-lon="${r.longitude}">
       <span class="sug-flag">${countryFlag(r.country_code || '')}</span>
       <span class="sug-name">${r.name}${r.admin1 ? ', ' + r.admin1 : ''}</span>
       <span class="sug-country">${r.country || ''}</span>
     </div>`
  ).join('');
  dropEl.classList.add('visible');
  syncHeroDropdownState();
  dropEl.querySelectorAll('.suggestion-item').forEach(item => {
    const go = () => {
      dropEl.classList.remove('visible');
      syncHeroDropdownState();
      onSelect({ name: item.dataset.name, country: item.dataset.country, lat: item.dataset.lat, lon: item.dataset.lon });
    };
    item.addEventListener('click', go);
    item.addEventListener('keydown', e => e.key === 'Enter' && go());
  });
}

function wireSearch(inputEl, dropEl, onSelect) {
  if (!inputEl || !dropEl) return;
  inputEl.addEventListener('input', () => {
    clearTimeout(state.sugDebounce);
    const q = inputEl.value.trim();
    if (!q) {
      dropEl.classList.remove('visible');
      syncHeroDropdownState();
      return;
    }
    state.sugDebounce = setTimeout(async () => {
      const r = await fetchSuggestions(q);
      renderSuggestions(r, dropEl, city => { inputEl.value = city.name; onSelect(city); });
    }, 280);
  });
  inputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      dropEl.classList.remove('visible');
      syncHeroDropdownState();
      const q = inputEl.value.trim();
      if (q) {
        searchCity(q);
        el('nav-search-wrap')?.classList.remove('is-open');
        el('nav-search-trigger')?.setAttribute('aria-expanded', 'false');
      }
    }
    if (e.key === 'Escape') {
      dropEl.classList.remove('visible');
      syncHeroDropdownState();
    }
  });
  document.addEventListener('click', e => {
    if (!inputEl.contains(e.target) && !dropEl.contains(e.target)) {
      dropEl.classList.remove('visible');
      syncHeroDropdownState();
    }
  });
}

/* ═══════════════════════════════════════
   GEOCODING LOOKUP
═══════════════════════════════════════ */
async function geocode(name) {
  const r = await fetch(`${GEO_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`);
  if (!r.ok) throw new Error(`Geocode HTTP ${r.status}`);
  const d = await r.json();
  if (!d.results?.length) return null;
  const g = d.results[0];
  return { name: g.name, country: g.country || '', lat: g.latitude, lon: g.longitude };
}

/* ═══════════════════════════════════════
   WEATHER API FETCH
═══════════════════════════════════════ */
async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat, longitude: lon,
    current: [
      'temperature_2m','relative_humidity_2m','apparent_temperature','is_day',
      'weather_code','surface_pressure','wind_speed_10m','wind_direction_10m',
      'cloud_cover','visibility','precipitation'
    ].join(','),
    hourly: [
      'temperature_2m','weather_code','precipitation_probability',
      'wind_speed_10m','uv_index'
    ].join(','),
    daily: [
      'weather_code','temperature_2m_max','temperature_2m_min',
      'sunrise','sunset','precipitation_probability_max','uv_index_max'
    ].join(','),
    timezone: 'auto', forecast_days: 7, wind_speed_unit: 'kmh',
  });
  const r = await fetch(`${WTHR_API}?${params}`);
  if (!r.ok) throw new Error(`Weather HTTP ${r.status}`);
  return r.json();
}

/* ═══════════════════════════════════════
   MAIN SEARCH HANDLER
═══════════════════════════════════════ */
async function searchCity(input, opts = {}) {
  const { silent = false, noScroll = false, skipRecentSave = false } = opts;
  let city;
  setHeroState('loading');

  if (typeof input === 'object' && input.lat) {
    city = input;
  } else {
    const q = String(input || '').trim();
    if (!q) {
      setHeroState(state.lastData ? 'ready' : 'error');
      toast('Please enter a city name', 'error');
      return;
    }
    if (q.length < 2) {
      setHeroState(state.lastData ? 'ready' : 'error');
      toast('City name too short', 'error');
      return;
    }
    if (!silent) showLoading();
    try {
      city = await geocode(q);
    } catch {
      hideLoading();
      setHeroState('error');
      showError('Network Error', 'Unable to reach geocoding service. Please check your internet connection.');
      return;
    }
    if (!city) {
      hideLoading();
      setHeroState('error');
      showError('City Not Found', `We couldn't find "${q}". Please check the spelling or search for a nearby city.`);
      return;
    }
  }

  if (!silent) showLoading();
  try {
    const data = await fetchWeather(city.lat, city.lon);
    hideLoading();
    state.lastData = data;
    state.lastCity = city;
    if (!skipRecentSave) saveRecent(city.name);
    showDashboard();
    renderWeather(data, city);
    if (!noScroll && window.innerWidth < 900) {
      el('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    hideLoading();
    console.error(err);
    setHeroState('error');
    if (!silent) {
      showError('Weather Data Unavailable', 'We located the city but could not retrieve meteorological data. Please try again.');
    }
  }
}

/* ═══════════════════════════════════════
   GEOLOCATION
═══════════════════════════════════════ */
async function useLocation() {
  if (!navigator.geolocation) {
    toast('Geolocation is not supported by your browser', 'error');
    return;
  }
  setHeroState('loading');
  showLoading();
  navigator.geolocation.getCurrentPosition(
    async ({ coords: { latitude: lat, longitude: lon } }) => {
      try {
        const data = await fetchWeather(lat, lon);
        const city = { name: 'My Location', country: '', lat, lon };
        hideLoading();
        state.lastData = data;
        state.lastCity = city;
        showDashboard();
        renderWeather(data, city);
        toast('Weather updated for your current location', 'success');
      } catch {
        hideLoading();
        setHeroState('error');
        showError('Weather Unavailable', 'Could not load weather data for your GPS coordinates.');
      }
    },
    (err) => {
      hideLoading();
      setHeroState(state.lastData ? 'ready' : 'error');
      const msg = {
        1: 'Location permission was denied. Please allow location access in your browser settings.',
        2: 'Current position is unavailable. Please check your device location services.',
        3: 'Location detection request timed out. Please try again.',
      };
      showError('Location Error', msg[err.code] || 'An unknown location error occurred.');
    },
    { timeout: 10000, maximumAge: 60000 }
  );
}

/* ═══════════════════════════════════════
   DASHBOARD VISIBILITY & ERROR DISPLAY
═══════════════════════════════════════ */
function showDashboard() {
  const dash = el('dashboard');
  if (dash) dash.style.display = 'block';
  const err = el('error-state');
  if (err) err.style.display = 'none';
  const wrap = el('current-weather-wrapper');
  if (wrap) wrap.style.display = '';
}

function showError(title, msg) {
  const dash = el('dashboard');
  if (dash) dash.style.display = 'block';
  setText('error-title', title);
  setText('error-message', msg);
  const err = el('error-state');
  if (err) err.style.display = 'flex';
  const wrap = el('current-weather-wrapper');
  if (wrap) wrap.style.display = 'none';
  el('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ═══════════════════════════════════════
   SMART ADVICE & HEALTH INSIGHTS
═══════════════════════════════════════ */
function getSmartAdvice(tempC, rainProb, uv, windSpeed) {
  if (rainProb > 50) return 'Rain expected today — carry an umbrella ☔';
  if (windSpeed > 35) return 'Brisk winds today — secure loose items 💨';
  if (uv >= 8) return 'High UV radiation — wear SPF 30+ & sunglasses 🧴';
  if (tempC > 32) return 'High heat — stay well hydrated and seek shade 💧';
  if (tempC < 10) return 'Chilly atmospheric conditions — layer up warm 🧣';
  if (rainProb < 20 && uv <= 6 && tempC >= 18 && tempC <= 26) {
    return 'Optimal conditions for running & outdoor activities 🏃';
  }
  return 'Stable weather expected throughout the day ✨';
}

/* ═══════════════════════════════════════
   SOLAR DAYLIGHT PROGRESSION ARC
═══════════════════════════════════════ */
function renderDaylightArc(rawSunrise, rawSunset, utcOff) {
  if (!rawSunrise || !rawSunset) return;
  try {
    const sunriseMs = new Date(rawSunrise).getTime();
    const sunsetMs  = new Date(rawSunset).getTime();
    const nowLocalMs = Date.now() + (utcOff || 0) * 1000;

    let pct = (nowLocalMs - sunriseMs) / (sunsetMs - sunriseMs);
    pct = Math.max(0, Math.min(1, pct));

    // Calculate duration
    const diffHours = (sunsetMs - sunriseMs) / (1000 * 60 * 60);
    const h = Math.floor(diffHours);
    const m = Math.round((diffHours - h) * 60);
    setText('daylight-duration', `${h}h ${m}m daylight`);

    // Status text
    const statusEl = el('daylight-status');
    if (statusEl) {
      if (nowLocalMs < sunriseMs) statusEl.textContent = 'Dawn approaching';
      else if (nowLocalMs > sunsetMs) statusEl.textContent = 'Dusk / Night';
      else if (pct >= 0.85) statusEl.textContent = 'Golden Hour';
      else statusEl.textContent = `${Math.round(pct * 100)}% Daylight passed`;
    }

    // Arc path points: A 100 50 from (20, 54) to (220, 54)
    // Parameter t from 0 to 1 along ellipse upper half:
    // angle theta from PI (at t=0) to 0 (at t=1)
    const theta = Math.PI - (pct * Math.PI);
    const cx = 120;
    const cy = 54;
    const rx = 100;
    const ry = 46;
    const sunX = cx + rx * Math.cos(theta);
    const sunY = cy - ry * Math.sin(theta);

    const sunMarker = el('daylight-sun-marker');
    if (sunMarker) {
      sunMarker.setAttribute('cx', sunX.toFixed(1));
      sunMarker.setAttribute('cy', sunY.toFixed(1));
    }
  } catch (err) {
    console.error('Daylight arc render error:', err);
  }
}

/* ═══════════════════════════════════════
   INTERACTIVE 24-HOUR BEZIER TREND CHART
═══════════════════════════════════════ */
function renderTrendChart(hourly, utcOff, startIdx) {
  const svg = el('hourly-trend-svg');
  const areaPath = el('chart-area-path');
  const linePath = el('chart-line-path');
  const pointsGroup = el('chart-points-group');
  const tooltip = el('chart-tooltip');
  if (!svg || !hourly?.temperature_2m) return;

  const count = 24;
  const temps = [];
  const rains = [];
  const times = [];

  for (let i = startIdx; i < Math.min(startIdx + count, hourly.time.length); i++) {
    temps.push(hourly.temperature_2m[i]);
    rains.push(hourly.precipitation_probability?.[i] ?? 0);
    times.push(fmtTime(hourly.time[i]));
  }

  if (temps.length < 2) return;

  const minTemp = Math.min(...temps);
  const maxTemp = Math.max(...temps);
  const tempSpan = Math.max(1, maxTemp - minTemp);

  const w = 800;
  const h = 130;
  const padTop = 22;
  const padBottom = 24;
  const plotH = h - padTop - padBottom;

  const stepX = w / (temps.length - 1);
  const pts = temps.map((t, idx) => {
    const x = idx * stepX;
    const norm = (t - minTemp) / tempSpan;
    const y = padTop + (1 - norm) * plotH;
    return { x, y, temp: t, rain: rains[idx], time: times[idx] };
  });

  // Smooth Bezier Curve Path
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i === 0 ? i : i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  if (linePath) linePath.setAttribute('d', d);
  if (areaPath) {
    const areaD = `${d} L ${w} ${h} L 0 ${h} Z`;
    areaPath.setAttribute('d', areaD);
  }

  // Interactive Points
  if (pointsGroup) {
    pointsGroup.innerHTML = pts.map((p, idx) =>
      `<circle class="chart-point" data-idx="${idx}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/>`
    ).join('');

    pointsGroup.querySelectorAll('.chart-point').forEach(c => {
      const idx = parseInt(c.dataset.idx, 10);
      const pt = pts[idx];
      const showPtTooltip = () => {
        if (!tooltip) return;
        tooltip.innerHTML = `<strong>${pt.time}</strong>: ${fmtTemp(pt.temp)} • 💧 ${pt.rain}%`;
        const containerW = el('trend-chart-container')?.clientWidth || 800;
        const normX = (pt.x / w) * containerW;
        tooltip.style.left = `${normX}px`;
        tooltip.style.opacity = '1';
      };
      c.addEventListener('mouseenter', showPtTooltip);
      c.addEventListener('touchstart', showPtTooltip, { passive: true });
    });
  }

  const container = el('trend-chart-container');
  if (container) {
    container.onmouseleave = () => { if (tooltip) tooltip.style.opacity = '0'; };
  }
}

/* ═══════════════════════════════════════
   RENDER ENTIRE WEATHER DASHBOARD
═══════════════════════════════════════ */
function renderWeather(data, city) {
  const { current, hourly, daily, utc_offset_seconds: utcOff = 0 } = data;

  /* ── Determine Theme & Condition ── */
  const code = current.weather_code ?? 0;
  const wmo  = WMO[code] || { label: 'Clear Sky', theme: 'sunny', icon: 'sun' };
  const isDay = current.is_day === 1;
  const hour  = localHour(utcOff);
  let theme   = wmo.theme;
  if (!isDay && (theme === 'sunny' || theme === 'cloudy')) theme = 'night';

  /* ── Location ── */
  setText('cw-city', city.name);
  setText('cw-country', city.country);

  /* ── Temperature & Condition ── */
  setText('cw-temperature', fmtTemp(current.temperature_2m));
  setText('cw-feels-like',  fmtTemp(current.apparent_temperature));
  setText('cw-temp-max', fmtTemp(daily?.temperature_2m_max?.[0]));
  setText('cw-temp-min', fmtTemp(daily?.temperature_2m_min?.[0]));
  setText('cw-condition', wmo.label);

  const rainRiskMax = daily?.precipitation_probability_max?.[0];
  setText('cw-pop-today', rainRiskMax != null ? `${rainRiskMax}%` : '—');

  /* ── Vector SVG Weather Icon (No Emoji) ── */
  const iconEl = el('cw-weather-icon');
  if (iconEl) {
    iconEl.innerHTML = getWeatherSvg(wmo.icon, isDay, 'lg');
  }

  /* ── Date, Clock, Sunrise/Sunset ── */
  setText('cw-date', fmtDate(daily?.time?.[0]));
  startClock(utcOff);

  const rawSunrise = daily?.sunrise?.[0];
  const rawSunset  = daily?.sunset?.[0];
  setText('cw-sunrise', fmtTime(rawSunrise));
  setText('cw-sunset',  fmtTime(rawSunset));

  /* ── Daylight Progression Solar Arc ── */
  renderDaylightArc(rawSunrise, rawSunset, utcOff);

  /* ── Primary Card Theme ── */
  const card = el('current-weather-card');
  if (card) card.className = `primary-card theme-${theme}`;

  /* ── Background Ambient Particles ── */
  applyAnimation(theme);

  /* ── Time-of-Day Greeting (clean editorial label without emoji) ── */
  const greetText = greet(hour).replace(/\s*[^\w\s]+$/u, '').trim();
  const greetEl = el('greeting-text');
  if (greetEl) greetEl.textContent = `${greetText} · Live Telemetry`;

  /* ── Atmospheric Metrics ── */
  const humidity = current.relative_humidity_2m ?? null;
  const wind     = current.wind_speed_10m != null ? Math.round(current.wind_speed_10m) : null;
  const windDirDeg = current.wind_direction_10m ?? null;
  const pressure = current.surface_pressure != null ? Math.round(current.surface_pressure) : null;
  const vis      = current.visibility != null ? (current.visibility / 1000).toFixed(1) : null;
  const cloud    = current.cloud_cover ?? null;
  const uvMax    = daily?.uv_index_max?.[0] ?? null;
  const hIdx     = currentHourIdx(hourly?.time, utcOff);
  const precip   = hourly?.precipitation_probability?.[hIdx] ?? null;

  setText('detail-humidity',   humidity);
  setText('detail-wind-speed', wind);
  setText('detail-wind-dir',   windDir(windDirDeg));
  setText('detail-wind-deg',   windDirDeg != null ? `${Math.round(windDirDeg)}°` : '—');
  setText('detail-visibility', vis);
  setText('detail-pressure',   pressure);
  setText('detail-cloud',      cloud);
  setText('detail-precip',     precip);

  // Rotate Compass Needle
  const needle = el('compass-needle');
  if (needle && windDirDeg != null) {
    needle.style.transform = `rotate(${Math.round(windDirDeg)}deg)`;
  }

  // Micro Progress Bars
  const setBar = (id, pct) => {
    const e = el(id);
    if (e) e.style.width = `${Math.min(100, Math.max(0, pct || 0))}%`;
  };
  setBar('humidity-fill', humidity);
  setBar('rain-fill',     precip);
  setBar('cloud-fill',    cloud);
  setBar('vis-fill',      vis != null ? Math.min(100, (vis / 15) * 100) : 0);
  setBar('uv-fill',       uvMax != null ? Math.min(100, (uvMax / 11) * 100) : 0);

  // Sub-notes
  if (humidity != null) {
    const hNote = el('humidity-note');
    if (hNote) hNote.textContent = humidity > 70 ? 'High moisture' : (humidity < 35 ? 'Dry air' : 'Comfortable');
  }
  if (cloud != null) {
    const cNote = el('cloud-note');
    if (cNote) cNote.textContent = cloud > 80 ? 'Heavy overcast' : (cloud > 40 ? 'Partly cloudy' : 'Clear skies');
  }
  if (pressure != null) {
    const pNote = el('pressure-note');
    if (pNote) pNote.textContent = pressure > 1013 ? 'High pressure (fair)' : 'Low pressure';
  }

  // UV Index
  const uv = uvInfo(uvMax);
  setText('detail-uv', uvMax != null ? Math.round(uvMax) : '—');
  const uvBadge = el('detail-uv-label');
  if (uvBadge) {
    uvBadge.textContent = uv.text;
    uvBadge.className   = `uv-badge`;
  }
  const uvCard = el('detail-uv')?.closest('.metric-card');
  if (uvCard) uvCard.className = `metric-card ${uv.cls}`;

  // Smart Weather Advice
  const advice = getSmartAdvice(current.temperature_2m, precip || 0, uvMax || 0, wind || 0);
  setText('smart-advice-text', advice);

  // Favourite Button State
  updateFavBtn(city.name);
  const favBtn = el('btn-favourite');
  if (favBtn) favBtn.onclick = () => toggleFav(city.name);

  // Hourly Bezier Trend Chart
  renderTrendChart(hourly, utcOff, hIdx);

  // Hourly Horizontal Track
  renderHourly(hourly, utcOff, hIdx);

  // 7-Day Extended Forecast
  renderWeekly(daily);

  // Sync Hero Floating Cards, Bottom Weather Strip & Full-Page Climate Background
  applyClimateBackground(data);
  renderHeroWeather(data, city);
  setHeroState('ready');
  evaluateWeatherAlerts(data, city);

  // Re-initialise Lucide Icons (for non-hero sections)
  if (window.lucide) lucide.createIcons();
}

/* ═══════════════════════════════════════
   HOURLY FORECAST HORIZONTAL SNAP TRACK
═══════════════════════════════════════ */
function renderHourly(hourly, utcOff, startIdx) {
  const track = el('hourly-forecast-track');
  if (!track || !hourly?.time?.length) return;

  const cards = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, hourly.time.length); i++) {
    const t    = hourly.time[i];
    const temp = hourly.temperature_2m?.[i];
    const code = hourly.weather_code?.[i] ?? 0;
    const rain = hourly.precipitation_probability?.[i];
    const wmo  = WMO[code] || { icon: 'sun' };
    const time = fmtTime(t);
    const isNow = i === startIdx;

    cards.push(`
      <div class="hourly-card${isNow ? ' now' : ''}" role="listitem" aria-label="${time}: ${fmtTemp(temp)}">
        <span class="hourly-time">${isNow ? 'Now' : time}</span>
        <span class="hourly-icon" aria-hidden="true">${getWeatherSvg(wmo.icon, true, 'sm')}</span>
        <span class="hourly-temp">${fmtTemp(temp)}</span>
        <span class="hourly-rain">
          <i data-lucide="cloud-rain" class="icon-xs" aria-hidden="true"></i>
          ${rain ?? '—'}%
        </span>
      </div>
    `);
  }
  track.innerHTML = cards.join('');
}

/* ═══════════════════════════════════════
   7-DAY EXTENDED FORECAST (Clean List Rows)
═══════════════════════════════════════ */
function renderWeekly(daily) {
  const list = el('weekly-forecast-grid');
  if (!list || !daily?.time?.length) return;

  const rows = daily.time.map((iso, i) => {
    const code   = daily.weather_code?.[i] ?? 0;
    const tMax   = daily.temperature_2m_max?.[i];
    const tMin   = daily.temperature_2m_min?.[i];
    const rain   = daily.precipitation_probability_max?.[i];
    const wmo    = WMO[code] || { label: 'Fair', icon: 'sun' };
    const isToday = i === 0;

    return `
      <div class="weekly-row${isToday ? ' today' : ''}" role="listitem">
        <div class="weekly-day-col">
          <span class="weekly-day">${isToday ? 'Today' : fmtDayShort(iso)}</span>
          <span class="weekly-date">${fmtDateShort(iso)}</span>
        </div>
        <div class="weekly-middle">
          <span class="weekly-icon" aria-hidden="true">${getWeatherSvg(wmo.icon, true, 'sm')}</span>
          <span class="weekly-condition">${wmo.label}</span>
        </div>
        <div class="weekly-rain-col">
          <i data-lucide="cloud-rain" class="icon-xs" aria-hidden="true"></i>
          ${rain ?? '—'}%
        </div>
        <div class="weekly-temps">
          <span class="w-max">${fmtTemp(tMax)}</span>
          <span class="w-min">/ ${fmtTemp(tMin)}</span>
        </div>
      </div>
      ${i < daily.time.length - 1 ? '<div class="weekly-sep" aria-hidden="true"></div>' : ''}
    `;
  });
  list.innerHTML = rows.join('');
}

/* ═══════════════════════════════════════
   WEATHER AMBIENT PARTICLES
═══════════════════════════════════════ */
function applyAnimation(theme) {
  const layer = el('weather-animation-layer');
  if (!layer) return;
  layer.innerHTML = '';

  if (theme === 'rainy' || theme === 'stormy') {
    const n = theme === 'stormy' ? 18 : 26;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'w-rain-drop';
      d.style.cssText = `left:${Math.random()*100}%;top:${-Math.random()*120}px;height:${10+Math.random()*20}px;animation-duration:${0.4+Math.random()*0.7}s;animation-delay:${Math.random()*2}s;opacity:${0.3+Math.random()*0.4}`;
      layer.appendChild(d);
    }
    if (theme === 'stormy') {
      const f = document.createElement('div');
      f.className = 'w-lightning';
      layer.appendChild(f);
    }
  }

  if (theme === 'snowy') {
    const flakes = ['❄','❅','❆'];
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('div');
      s.className = 'w-snow-flake';
      s.textContent = flakes[i % 3];
      s.style.cssText = `left:${Math.random()*100}%;top:${-Math.random()*50}px;font-size:${0.6+Math.random()*0.8}rem;animation-duration:${2+Math.random()*3}s;animation-delay:${Math.random()*4}s;opacity:${0.5+Math.random()*0.4}`;
      layer.appendChild(s);
    }
  }

  if (theme === 'night') {
    for (let i = 0; i < 45; i++) {
      const s = document.createElement('div');
      s.className = 'w-star';
      const sz = 1 + Math.random() * 3;
      s.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*100}%;width:${sz}px;height:${sz}px;animation-duration:${1+Math.random()*3}s;animation-delay:${Math.random()*3}s`;
      layer.appendChild(s);
    }
  }

  if (theme === 'sunny') {
    const g = document.createElement('div');
    g.className = 'w-sun-glow';
    layer.appendChild(g);
  }
}

/* ═══════════════════════════════════════
   FULL-PAGE LOSSLESS CLIMATE BACKDROP
═══════════════════════════════════════ */
const CLIMATE_IMAGES = {
  'sunny':         'assets/images/climates/sunny.png',
  'partly-cloudy': 'assets/images/climates/partly-cloudy.png',
  'cloudy':        'assets/images/climates/cloudy.png',
  'rainy':         'assets/images/climates/rainy.png',
  'thunderstorm':  'assets/images/climates/thunderstorm.png',
  'windy':         'assets/images/climates/windy.png',
  'winter':        'assets/images/climates/winter.png',
  'clear-night':   'assets/images/climates/clear-night.png',
};

let activeBackdropLayer = 'a';
let currentClimateKey = '';
let heroRainEnabled = false;

function resolveClimateKey(current) {
  if (!current) return 'sunny';
  const code = Number(current.weather_code ?? 0);
  const isDay = current.is_day === 1;
  const wind = Number(current.wind_speed_10m ?? 0);
  const cloud = Number(current.cloud_cover ?? 0);
  const temp = current.temperature_2m != null ? Number(current.temperature_2m) : 25;

  // 1. Thunderstorm
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm';
  // 2. Snow / Freezing / Winter
  if ([56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(code) || temp <= 2) return 'winter';
  // 3. Rain / Drizzle / Showers
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'rainy';
  // 4. Windy
  if (wind >= 28) return 'windy';
  // 5. Nighttime
  if (!isDay) {
    return cloud >= 80 ? 'cloudy' : 'clear-night';
  }
  // 6. Overcast / Fog
  if ([3, 45, 48].includes(code) || cloud >= 75) return 'cloudy';
  // 7. Partly Cloudy
  if (code === 2 || (code === 1 && cloud >= 25)) return 'partly-cloudy';
  // 8. Sunny / Clear
  return 'sunny';
}

function applyClimateBackground(data) {
  if (!data || !data.current) return;
  const key = resolveClimateKey(data.current);
  const src = CLIMATE_IMAGES[key] || CLIMATE_IMAGES.sunny;

  // Apply per-weather colour shade palette across entire site
  document.body.setAttribute('data-weather', key);

  // Sync SVG trend chart accent colour to active weather shade
  const chartColors = {
    'sunny':         '#FBBF24',
    'partly-cloudy': '#7DD3FC',
    'cloudy':        '#CBD5E1',
    'rainy':         '#60A5FA',
    'thunderstorm':  '#A78BFA',
    'windy':         '#5EEAD4',
    'winter':        '#BAE6FD',
    'clear-night':   '#B9A7FF',
  };
  const accentHex = chartColors[key] || '#B9A7FF';
  const chartLine = el('chart-line-path');
  const chartStop = document.querySelector('#chartGrad stop');
  if (chartLine) chartLine.setAttribute('stroke', accentHex);
  if (chartStop) chartStop.setAttribute('stop-color', accentHex);

  // Enable canvas rain drops only during rainy or thunderstorm climates
  heroRainEnabled = (key === 'rainy' || key === 'thunderstorm');
  if (typeof window.__syncHeroRainState === 'function') {
    window.__syncHeroRainState();
  }

  if (key === currentClimateKey) return;
  currentClimateKey = key;

  // Preload full lossless PNG before crossfading so there is zero flicker
  const preloader = new Image();
  preloader.onload = () => {
    const imgA = el('climate-img-a');
    const imgB = el('climate-img-b');
    if (imgA && imgB) {
      if (activeBackdropLayer === 'a') {
        imgB.src = src;
        imgB.classList.add('is-active');
        imgA.classList.remove('is-active');
        activeBackdropLayer = 'b';
      } else {
        imgA.src = src;
        imgA.classList.add('is-active');
        imgB.classList.remove('is-active');
        activeBackdropLayer = 'a';
      }
    }

    const heroPoster = el('hero-poster-img');
    if (heroPoster) heroPoster.src = src;
  };
  preloader.src = src;
}

/* ═══════════════════════════════════════
   HERO SECTION MODULE (DATA, NAV, MOTION, RAIN CANVAS)
═══════════════════════════════════════ */
function setHeroState(mode) {
  const cards = el('hero-cards');
  const strip = el('hero-strip');
  [cards, strip].forEach(node => {
    if (!node) return;
    node.classList.toggle('is-loading', mode === 'loading');
    node.classList.toggle('is-error', mode === 'error');
  });
  if (mode === 'error') {
    setText('hero-strip-location', 'Data unavailable');
    setText('hero-strip-temp', '—');
    setText('hero-strip-cond', 'Unavailable');
    setText('hero-strip-hilow', '— / —');
    setText('hero-strip-humidity', '—');
    setText('hero-strip-wind', '—');
  }
}

function renderHeroWeather(data, city) {
  if (!data || !data.current) return;
  const { current, hourly, daily, utc_offset_seconds: utcOff = 0 } = data;
  const code = current.weather_code ?? 0;
  const wmo = WMO[code] || { label: 'Clear Sky', icon: 'sun' };
  const isDay = current.is_day === 1;
  const hIdx = currentHourIdx(hourly?.time, utcOff);

  const precipMm = current.precipitation != null ? Number(current.precipitation) : 0;
  const rainProb = hourly?.precipitation_probability?.[hIdx];
  const windSpeed = current.wind_speed_10m != null ? Math.round(current.wind_speed_10m) : null;
  const windDeg = current.wind_direction_10m ?? 0;
  const cloudPct = current.cloud_cover;
  const humidity = current.relative_humidity_2m;

  // Card 1: Rainfall
  const rainAmtEl = el('hero-card-rain-amt');
  if (rainAmtEl) rainAmtEl.innerHTML = `${precipMm.toFixed(1)} <small>mm</small>`;
  setText('hero-card-rain-prob', rainProb != null ? `${rainProb}%` : '0%');

  // Card 2: Temperature
  setText('hero-card-temp', fmtTemp(current.temperature_2m));
  setText('hero-card-cond', wmo.label);
  setText('hero-card-feels', fmtTemp(current.apparent_temperature));
  const tempIconEl = el('hero-card-temp-icon');
  if (tempIconEl) tempIconEl.innerHTML = getWeatherSvg(wmo.icon, isDay, 'sm');

  // Card 3: Wind
  const windEl = el('hero-card-wind-speed');
  if (windEl) windEl.innerHTML = `${windSpeed ?? '—'} <small>km/h</small>`;
  setText('hero-card-wind-dir', windDir(windDeg));
  const arrowEl = el('hero-card-wind-arrow');
  if (arrowEl) arrowEl.style.transform = `rotate(${Math.round(windDeg)}deg)`;

  // Card 4: Cloud Coverage
  const cloudEl = el('hero-card-cloud');
  if (cloudEl) cloudEl.innerHTML = `${cloudPct ?? '—'}<small>%</small>`;
  const cloudDesc = cloudPct == null
    ? wmo.label
    : (cloudPct >= 80 ? 'Dense overcast' : cloudPct >= 45 ? 'Scattered clouds' : cloudPct >= 15 ? 'Light cloud cover' : 'Clear atmosphere');
  setText('hero-card-cloud-cond', cloudDesc);

  // Bottom Weather Strip
  const locText = `${city?.name || 'Location'}${city?.country ? ', ' + city.country : ''}`;
  setText('hero-strip-location', locText);
  setText('hero-strip-temp', fmtTemp(current.temperature_2m));
  setText('hero-strip-cond', wmo.label);
  setText('hero-strip-hilow', `${fmtTemp(daily?.temperature_2m_max?.[0])} / ${fmtTemp(daily?.temperature_2m_min?.[0])}`);
  setText('hero-strip-humidity', humidity != null ? `${humidity}%` : '—%');
  setText('hero-strip-wind', windSpeed != null ? `${windSpeed} km/h` : '— km/h');
}

function onScroll() {
  const nav = el('navbar');
  const btn = el('back-to-top');
  const y   = window.scrollY;
  if (nav) nav.classList.toggle('is-scrolled', y > 24);
  if (btn) btn.classList.toggle('visible', y > 380);
}

function setupNavHighlight() {
  const links = document.querySelectorAll('.hero__nav-link[data-section]');
  if (!links.length) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(l => l.classList.toggle('is-active', l.dataset.section === e.target.id));
      }
    });
  }, { threshold: 0.25, rootMargin: '-84px 0px 0px 0px' });
  ['hero','dashboard','forecast-section','weekly-section','about'].forEach(id => {
    const s = el(id); if (s) obs.observe(s);
  });
}

function getFocusable(container) {
  return [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(node => node.offsetParent !== null);
}

function setupHeroMobileMenu() {
  const burger = el('hamburger');
  const panel  = el('hero-mobile-menu');
  if (!burger || !panel) return;

  const setOpen = (isOpen) => {
    panel.classList.toggle('open', isOpen);
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    panel.setAttribute('aria-hidden', String(!isOpen));
    if (isOpen) {
      const first = getFocusable(panel)[0];
      if (first) setTimeout(() => first.focus(), 30);
    } else {
      burger.focus();
    }
  };

  burger.addEventListener('click', () => {
    setOpen(!panel.classList.contains('open'));
  });

  panel.querySelectorAll('.hero__mobile-link').forEach(a => {
    a.addEventListener('click', () => {
      panel.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      panel.setAttribute('aria-hidden', 'true');
    });
  });

  // Focus trap & Esc to close
  document.addEventListener('keydown', e => {
    if (!panel.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [burger, ...getFocusable(panel)];
      if (!focusables.length) return;
      const first = focusables[0];
      const last  = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

function setupHeroSearchExpand() {
  const wrap     = el('nav-search-wrap');
  const trigger  = el('nav-search-trigger');
  const closeBtn = el('nav-search-close');
  const input    = el('nav-search-input');
  if (!wrap || !trigger) return;

  const open = () => {
    wrap.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    syncHeroDropdownState();
    setTimeout(() => input?.focus(), 40);
  };
  const close = () => {
    wrap.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  };

  trigger.addEventListener('click', open);
  closeBtn?.addEventListener('click', close);
  input?.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      close();
      trigger.focus();
    }
  });
  document.addEventListener('click', e => {
    if (wrap.classList.contains('is-open') && !wrap.contains(e.target)) close();
  });
}

/* ═══════════════════════════════════════
   REAL-TIME WEATHER ALERTS & GMAIL DELIVERY
═══════════════════════════════════════ */
function buildActiveWeatherAlert(data, city) {
  if (!data || !data.current) return null;
  const { current, hourly, daily, utc_offset_seconds: utcOff = 0 } = data;
  const code = Number(current.weather_code ?? 0);
  const temp = Number(current.temperature_2m ?? 25);
  const wind = Number(current.wind_speed_10m ?? 0);
  const visKm = current.visibility != null ? current.visibility / 1000 : 10;
  const uvMax = Number(daily?.uv_index_max?.[0] ?? 0);
  const hIdx = currentHourIdx(hourly?.time, utcOff);
  const rainProb = Number(hourly?.precipitation_probability?.[hIdx] ?? 0);
  const loc = `${city?.name || 'Your City'}${city?.country ? ', ' + city.country : ''}`;

  if ([95, 96, 99].includes(code)) {
    return { key: 'storm', level: 'Severe', title: `Thunderstorm Warning in ${loc}`, message: `Active thunderstorm conditions (${fmtTemp(temp)}). Stay indoors and avoid open areas.` };
  }
  if ([55, 63, 65, 81, 82].includes(code) || rainProb >= 70) {
    return { key: 'heavy-rain', level: 'Warning', title: `Heavy Rain Alert for ${loc}`, message: `Rain probability is ${rainProb}% (${fmtTemp(temp)}). Carry rain gear and allow extra travel time.` };
  }
  if ([51, 53, 61, 80].includes(code) || rainProb >= 45) {
    return { key: 'rain', level: 'Advisory', title: `Rain Expected in ${loc}`, message: `Light rain / drizzle with ${rainProb}% chance of precipitation (${fmtTemp(temp)}).` };
  }
  if (temp >= 36) {
    return { key: 'heat', level: 'Warning', title: `High Heat Advisory in ${loc}`, message: `Temperature has reached ${fmtTemp(temp)}. Stay hydrated and limit direct sun exposure.` };
  }
  if (temp <= 2 || [56, 57, 66, 67, 71, 73, 75, 77, 85, 86].includes(code)) {
    return { key: 'freeze', level: 'Warning', title: `Cold / Frost Advisory in ${loc}`, message: `Freezing or snowy conditions (${fmtTemp(temp)}). Dress in warm layers and watch for slick roads.` };
  }
  if (uvMax >= 8) {
    return { key: 'uv', level: 'Advisory', title: `High UV Radiation in ${loc}`, message: `Peak UV index is ${Math.round(uvMax)}. Apply SPF 30+ sunscreen and wear UV sunglasses.` };
  }
  if (wind >= 35) {
    return { key: 'wind', level: 'Advisory', title: `Strong Wind Advisory in ${loc}`, message: `Wind speeds reaching ${Math.round(wind)} km/h. Secure loose outdoor items.` };
  }
  if (visKm <= 2.5) {
    return { key: 'fog', level: 'Advisory', title: `Low Visibility Alert in ${loc}`, message: `Visibility is reduced to ${visKm.toFixed(1)} km. Drive carefully with fog lights.` };
  }
  return null;
}

function buildAlertEmailBody(alertObj, data, city) {
  const c = data?.current || {};
  const wmo = WMO[c.weather_code ?? 0] || { label: 'Weather Update' };
  const loc = `${city?.name || 'Location'}${city?.country ? ', ' + city.country : ''}`;
  return [
    `VAANILAI24 Real-Time Weather Alert`,
    `----------------------------------`,
    `Alert: ${alertObj.title}`,
    `Severity: ${alertObj.level}`,
    `Details: ${alertObj.message}`,
    ``,
    `Live Telemetry for ${loc}:`,
    `- Condition: ${wmo.label}`,
    `- Temperature: ${fmtTemp(c.temperature_2m)} (Feels like ${fmtTemp(c.apparent_temperature)})`,
    `- Humidity: ${c.relative_humidity_2m ?? '—'}%`,
    `- Wind Speed: ${c.wind_speed_10m != null ? Math.round(c.wind_speed_10m) : '—'} km/h`,
    `- Updated: ${new Date().toLocaleString()}`,
  ].join('\n');
}

function openGmailComposeFallback(toEmail, alertObj, data, city) {
  const subject = `[VAANILAI24 ${alertObj.level}] ${alertObj.title}`;
  const body = buildAlertEmailBody(alertObj, data, city);
  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(toEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.open(gmailUrl, '_blank', 'noopener,noreferrer');
}

async function sendGmailWeatherAlert(alertObj, data, city, { manual = false } = {}) {
  if (!state.userEmail) {
    toast('Sign in with your Gmail first to receive alerts', 'info');
    el('hero-signin-btn')?.click();
    return;
  }
  if (!state.alertsEnabled && !manual) return;

  const activeAlert = alertObj || {
    key: 'live-update',
    level: 'Live Update',
    title: `Live Weather Report for ${city?.name || 'Your City'}`,
    message: `Current condition: ${WMO[data?.current?.weather_code ?? 0]?.label || 'Clear'} at ${fmtTemp(data?.current?.temperature_2m)}.`,
  };

  // Deduplicate automatic background alerts for the same city + alert key within 1 hour
  const dedupeKey = `${(city?.name || '').toLowerCase()}:${activeAlert.key}`;
  const sentMap = JSON.parse(localStorage.getItem(LS.sentAlerts) || '{}');
  const lastSentAt = sentMap[dedupeKey] || 0;
  if (!manual && Date.now() - lastSentAt < 3600000) return;

  // Browser Notification (if granted)
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(activeAlert.title, { body: activeAlert.message });
    } catch {}
  }

  const hasEmailJs = Boolean(EMAILJS_CONFIG.SERVICE_ID && EMAILJS_CONFIG.TEMPLATE_ID && EMAILJS_CONFIG.PUBLIC_KEY);
  if (hasEmailJs) {
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_CONFIG.SERVICE_ID,
          template_id: EMAILJS_CONFIG.TEMPLATE_ID,
          user_id: EMAILJS_CONFIG.PUBLIC_KEY,
          template_params: {
            to_email: state.userEmail,
            city: `${city?.name || 'City'}${city?.country ? ', ' + city.country : ''}`,
            alert_level: activeAlert.level,
            alert_title: activeAlert.title,
            alert_message: activeAlert.message,
            temperature: fmtTemp(data?.current?.temperature_2m),
            condition: WMO[data?.current?.weather_code ?? 0]?.label || '—',
            humidity: `${data?.current?.relative_humidity_2m ?? '—'}%`,
            wind_speed: `${data?.current?.wind_speed_10m != null ? Math.round(data.current.wind_speed_10m) : '—'} km/h`,
          },
        }),
      });
      if (!res.ok) throw new Error(`EmailJS HTTP ${res.status}`);
      sentMap[dedupeKey] = Date.now();
      localStorage.setItem(LS.sentAlerts, JSON.stringify(sentMap));
      toast(`Weather alert sent to ${state.userEmail}`, 'success');
      return;
    } catch (err) {
      console.error('EmailJS alert error:', err);
      toast(`Auto-email failed; opening Gmail draft for ${state.userEmail}`, 'info');
      if (manual) openGmailComposeFallback(state.userEmail, activeAlert, data, city);
      return;
    }
  }

  // No EmailJS keys configured yet: notify in-app & open Gmail compose on manual click
  sentMap[dedupeKey] = Date.now();
  localStorage.setItem(LS.sentAlerts, JSON.stringify(sentMap));
  if (manual) {
    openGmailComposeFallback(state.userEmail, activeAlert, data, city);
    toast(`Opened Gmail alert draft for ${state.userEmail}`, 'success');
  } else {
    toast(`${activeAlert.title} — Alert ready for ${state.userEmail}`, 'info', 4500);
  }
}

function evaluateWeatherAlerts(data, city) {
  const alertObj = buildActiveWeatherAlert(data, city);
  state.lastAlert = alertObj;

  const banner = el('weather-alert-banner');
  if (banner) {
    if (alertObj) {
      setText('weather-alert-badge', alertObj.level);
      setText('weather-alert-title', alertObj.title);
      setText('weather-alert-desc', alertObj.message);
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  if (alertObj && state.userEmail && state.alertsEnabled) {
    sendGmailWeatherAlert(alertObj, data, city, { manual: false });
  }
}

function setupHeroAuthModal() {
  const modal       = el('hero-auth-modal');
  const openBtns    = [el('hero-signin-btn'), el('hero-mobile-signin')].filter(Boolean);
  const closeBtn    = el('hero-auth-close');
  const backdrop    = el('hero-auth-backdrop');
  const form        = el('hero-auth-form');
  const emailInp    = el('hero-auth-email');
  const alertsOpt   = el('hero-auth-alerts-opt');
  const signedOutEl = el('auth-signed-out');
  const signedInEl  = el('auth-signed-in');
  const userEmailEl = el('auth-user-email');
  const statusText  = el('auth-alert-status-text');
  const toggleBtn   = el('auth-toggle-alerts-btn');
  const sendTestBtn = el('auth-send-test-btn');
  const signoutBtn  = el('auth-signout-btn');
  if (!modal || !openBtns.length) return;

  const syncAuthUI = () => {
    const isSignedIn = Boolean(state.userEmail);
    if (signedOutEl) signedOutEl.hidden = isSignedIn;
    if (signedInEl) signedInEl.hidden = !isSignedIn;
    if (isSignedIn) {
      const handle = state.userEmail.split('@')[0].slice(0, 14);
      openBtns.forEach(b => { b.textContent = handle; });
      if (userEmailEl) userEmailEl.textContent = state.userEmail;
      if (statusText) {
        statusText.textContent = state.alertsEnabled
          ? 'Real-time weather alerts enabled'
          : 'Weather alerts paused';
      }
      if (toggleBtn) {
        toggleBtn.textContent = state.alertsEnabled ? 'Pause Alerts' : 'Resume Alerts';
      }
    } else {
      openBtns.forEach(b => { b.textContent = 'Sign in'; });
    }
  };

  let lastFocus = null;
  const openModal = (srcBtn) => {
    lastFocus = srcBtn || document.activeElement;
    syncAuthUI();
    modal.hidden = false;
    setTimeout(() => {
      if (state.userEmail) sendTestBtn?.focus();
      else emailInp?.focus();
    }, 30);
  };
  const closeModal = () => {
    modal.hidden = true;
    lastFocus?.focus?.();
  };

  openBtns.forEach(btn => btn.addEventListener('click', () => openModal(btn)));
  closeBtn?.addEventListener('click', closeModal);
  backdrop?.addEventListener('click', closeModal);

  form?.addEventListener('submit', e => {
    e.preventDefault();
    const email = emailInp?.value?.trim();
    if (!email || !email.includes('@')) {
      toast('Please enter a valid Gmail address', 'error');
      return;
    }
    state.userEmail = email;
    state.alertsEnabled = alertsOpt ? alertsOpt.checked : true;
    localStorage.setItem(LS.userEmail, state.userEmail);
    localStorage.setItem(LS.alertsOn, String(state.alertsEnabled));

    if (state.alertsEnabled && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    syncAuthUI();
    closeModal();
    toast(`Signed in with ${email} — real-time alerts active`, 'success');

    if (state.lastData && state.lastCity) {
      evaluateWeatherAlerts(state.lastData, state.lastCity);
    }
  });

  toggleBtn?.addEventListener('click', () => {
    state.alertsEnabled = !state.alertsEnabled;
    localStorage.setItem(LS.alertsOn, String(state.alertsEnabled));
    syncAuthUI();
    toast(state.alertsEnabled ? 'Real-time Gmail alerts resumed' : 'Gmail alerts paused', 'info');
  });

  sendTestBtn?.addEventListener('click', () => {
    if (!state.lastData || !state.lastCity) {
      toast('Search for a city first to send a live weather alert', 'info');
      return;
    }
    sendGmailWeatherAlert(state.lastAlert, state.lastData, state.lastCity, { manual: true });
  });

  signoutBtn?.addEventListener('click', () => {
    state.userEmail = '';
    localStorage.removeItem(LS.userEmail);
    localStorage.removeItem(LS.sentAlerts);
    if (emailInp) emailInp.value = '';
    syncAuthUI();
    closeModal();
    toast('Signed out of Gmail alerts', 'info');
  });

  // Alert banner buttons
  el('alert-send-gmail-btn')?.addEventListener('click', () => {
    sendGmailWeatherAlert(state.lastAlert, state.lastData, state.lastCity, { manual: true });
  });
  el('alert-dismiss-btn')?.addEventListener('click', () => {
    const banner = el('weather-alert-banner');
    if (banner) banner.hidden = true;
  });

  syncAuthUI();

  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    } else if (e.key === 'Tab') {
      const focusables = getFocusable(modal);
      if (!focusables.length) return;
      const first = focusables[0];
      const last  = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}

function setupHeroMedia() {
  const video = el('hero-bg-video');
  if (!video) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    video.pause();
    return;
  }
  const markReady = () => video.classList.add('is-ready');
  video.addEventListener('canplay', markReady, { once: true });
  video.addEventListener('error', () => video.remove(), { once: true });
}

function setupHeroRainCanvas() {
  const heroEl = el('hero');
  const canvas = el('hero-rain-canvas');
  if (!heroEl || !canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isLowEnd = window.innerWidth < 640 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  if (isLowEnd) heroEl.classList.add('hero--low-power');
  if (prefersReduced) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const maxDrops = isLowEnd ? 70 : 185;
  let width = 0;
  let height = 0;
  let drops = [];
  let rafId = null;
  let isInView = true;

  const resetDrop = (d, randomY = false) => {
    d.x = Math.random() * width;
    d.y = randomY ? Math.random() * height : -20 - Math.random() * 120;
    d.len = 12 + Math.random() * 18;
    d.speed = 9 + Math.random() * 9;
    d.wind = -1.6 - Math.random() * 0.8;
    d.alpha = 0.14 + Math.random() * 0.28;
    d.width = 0.8 + Math.random() * 0.8;
  };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1 : 1.5);
    width = heroEl.clientWidth;
    height = heroEl.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!drops.length) {
      drops = Array.from({ length: maxDrops }, () => {
        const d = {};
        resetDrop(d, true);
        return d;
      });
    }
  };

  const step = () => {
    if (document.hidden || !isInView || !heroRainEnabled) {
      if (!heroRainEnabled) ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      ctx.strokeStyle = `rgba(210, 224, 240, ${d.alpha})`;
      ctx.lineWidth = d.width;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.wind, d.y + d.len);
      ctx.stroke();

      d.x += d.wind * 0.65;
      d.y += d.speed;
      if (d.y > height + 20 || d.x < -20) resetDrop(d, false);
    }
    rafId = requestAnimationFrame(step);
  };

  const start = () => {
    if (!rafId && !document.hidden && isInView && heroRainEnabled) {
      rafId = requestAnimationFrame(step);
    } else if (!heroRainEnabled) {
      ctx.clearRect(0, 0, width, height);
    }
  };

  window.__syncHeroRainState = start;

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      isInView = entries[0]?.isIntersecting ?? true;
      if (isInView) start();
    }, { threshold: 0.05 });
    io.observe(heroEl);
  }
  start();
}

function setupHeroParallaxAndTilt() {
  const heroEl = el('hero');
  if (!heroEl) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (prefersReduced || isCoarse) return;

  const layers = heroEl.querySelectorAll('[data-parallax]');
  let targetX = 0;
  let targetY = 0;
  let rafScheduled = false;

  const applyParallax = () => {
    rafScheduled = false;
    const scrollOffset = Math.min(window.scrollY, heroEl.offsetHeight) * 0.03;
    layers.forEach(layer => {
      const factor = parseFloat(layer.dataset.parallax || '0.03');
      const px = Math.max(-12, Math.min(12, targetX * factor * 320));
      const py = Math.max(-12, Math.min(12, targetY * factor * 320 - scrollOffset * factor * 12));
      layer.style.setProperty('--px', `${px.toFixed(1)}px`);
      layer.style.setProperty('--py', `${py.toFixed(1)}px`);
      if (!layer.classList.contains('hero__media')) {
        layer.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
      }
    });
  };

  heroEl.addEventListener('mousemove', e => {
    const rect = heroEl.getBoundingClientRect();
    targetX = ((e.clientX - rect.left) / rect.width) - 0.5;
    targetY = ((e.clientY - rect.top) / rect.height) - 0.5;
    if (!rafScheduled) {
      rafScheduled = true;
      requestAnimationFrame(applyParallax);
    }
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!rafScheduled && window.scrollY < heroEl.offsetHeight) {
      rafScheduled = true;
      requestAnimationFrame(applyParallax);
    }
  }, { passive: true });

  // Subtle card 3D tilt
  heroEl.querySelectorAll('.hero__card[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) - 0.5;
      const ny = ((e.clientY - r.top) / r.height) - 0.5;
      card.style.setProperty('--rx', `${(-ny * 8).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${(nx * 8).toFixed(2)}deg`);
    }, { passive: true });
    card.addEventListener('mouseleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
}

function setupHeroNavigationActions() {
  const ensureDashboardAndScroll = (targetId) => {
    if (state.lastData) {
      showDashboard();
    } else {
      searchCity(state.recent[0] || 'Chennai', { noScroll: true });
    }
    const target = el(targetId);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  document.querySelectorAll('.hero__nav-link, .hero__mobile-link, #hero-cta-live, #hero-cta-forecast').forEach(link => {
    link.addEventListener('click', e => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const targetId = href.slice(1);
      if (targetId === 'dashboard' || targetId === 'forecast-section' || targetId === 'weekly-section') {
        e.preventDefault();
        ensureDashboardAndScroll(targetId);
      }
    });
  });
}

/* ═══════════════════════════════════════
   EVENT LISTENERS & BINDINGS
═══════════════════════════════════════ */
function wireAll() {
  // Nav Search Flyout
  wireSearch(el('nav-search-input'), el('nav-suggestions'), city => {
    searchCity(city);
    el('nav-search-wrap')?.classList.remove('is-open');
    el('nav-search-trigger')?.setAttribute('aria-expanded', 'false');
  });

  // Mobile Search
  const mInp = el('mobile-search-input');
  el('mobile-search-btn')?.addEventListener('click', () => {
    const q = mInp?.value?.trim();
    if (q) {
      searchCity(q);
      el('hero-mobile-menu')?.classList.remove('open');
      el('hamburger')?.classList.remove('open');
    } else {
      toast('Please enter a city name', 'error');
    }
  });
  mInp?.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const q = mInp.value.trim();
      if (q) {
        searchCity(q);
        el('hero-mobile-menu')?.classList.remove('open');
        el('hamburger')?.classList.remove('open');
      }
    }
  });

  // Location Triggers
  ['nav-location-btn', 'mobile-location-btn'].forEach(id => {
    el(id)?.addEventListener('click', () => {
      useLocation();
      el('hero-mobile-menu')?.classList.remove('open');
      el('hamburger')?.classList.remove('open');
    });
  });

  // Unit Switches
  el('unit-c')?.addEventListener('click', () => applyUnit('C'));
  el('unit-f')?.addEventListener('click', () => applyUnit('F'));

  // Error Retry
  el('retry-btn')?.addEventListener('click', () => {
    el('error-state').style.display = 'none';
    el('dashboard').style.display   = 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    el('nav-search-trigger')?.click();
  });

  // Back to Top
  el('back-to-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Hourly Scroll Track Buttons
  const track = el('hourly-forecast-track');
  el('hourly-scroll-left')?.addEventListener('click', () => track?.scrollBy({ left: -280, behavior: 'smooth' }));
  el('hourly-scroll-right')?.addEventListener('click', () => track?.scrollBy({ left: 280, behavior: 'smooth' }));

  // Clear Recents
  el('clear-recent-btn')?.addEventListener('click', clearRecent);

  // Window Scroll
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ═══════════════════════════════════════
   APPLICATION INITIALISATION
═══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.theme);
  applyUnit(state.unit);

  const fy = el('footer-year');
  if (fy) fy.textContent = new Date().getFullYear();

  const h = new Date().getHours();
  const greetText = greet(h).replace(/\s*[^\w\s]+$/u, '').trim();
  const greetEl = el('greeting-text');
  if (greetEl) greetEl.textContent = `${greetText} · Live Telemetry`;

  wireAll();
  setupHeroMobileMenu();
  setupHeroSearchExpand();
  setupHeroAuthModal();
  setupHeroMedia();
  setupHeroRainCanvas();
  setupHeroParallaxAndTilt();
  setupHeroNavigationActions();
  setupNavHighlight();

  renderRecent();
  renderFavs();

  if (window.lucide) lucide.createIcons();

  // Dismiss splash promptly so skeleton shimmer & hero reveal are visible
  setTimeout(hideLoading, 350);

  // Hydrate hero cards, bottom strip & dashboard with live Open-Meteo data
  searchCity(state.recent[0] || 'Chennai', { silent: true, noScroll: true, skipRecentSave: true });

  onScroll();
});

/* Global Error Catchers */
window.addEventListener('error', e => console.error('VAANILAI24:', e.error));
window.addEventListener('unhandledrejection', e => {
  console.error('VAANILAI24 rejection:', e.reason);
  hideLoading();
});
