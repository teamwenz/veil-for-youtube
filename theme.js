// Applies the chosen colour scheme before the first paint (read from localStorage, written by settings.js).
try { const v = localStorage.getItem("ytv-theme"); if (v === "light" || v === "dark") document.documentElement.dataset.theme = v; } catch { /* system setting */ }
