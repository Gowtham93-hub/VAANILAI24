/**
 * VAANILAI24 — Configuration File
 * ─────────────────────────────────────────────────────────────────
 * Paste your free OpenWeatherMap API key below (openweathermap.org).
 * If left blank, VAANILAI24 automatically uses the Open-Meteo free
 * pipeline — no key required, 100% live global data, works instantly.
 * ─────────────────────────────────────────────────────────────────
 */
const CONFIG = {
  /* ── OpenWeatherMap ──────────────────────────── */
  OPENWEATHER_API_KEY:  "",        // ← Paste your 32-char key here
  OW_CURRENT_URL:  "https://api.openweathermap.org/data/2.5/weather",
  OW_FORECAST_URL: "https://api.openweathermap.org/data/2.5/forecast",

  /* ── Open-Meteo (free, zero key) ────────────── */
  OM_GEO_URL:     "https://geocoding-api.open-meteo.com/v1/search",
  OM_WEATHER_URL: "https://api.open-meteo.com/v1/forecast",

  /* ── App Defaults ────────────────────────────── */
  DEFAULT_CITY:         "Chennai",
  DEFAULT_UNIT:         "metric",   // "metric" | "imperial"
  AUTO_REFRESH_MINUTES: 10
};

window.VAANILAI_CONFIG = CONFIG;
