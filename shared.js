// Settings model shared by the content script, the popup and the settings page.
(() => {
  const YTV = {
    DEFAULTS: {
      enabled: true,                             // on, or paused (the status dot in the panel, Alt+Shift+V)
      pausedUntil: 0,                            // while paused: when Veil turns itself back on (ms; 0 = until resumed)
      pauseKind: "",                             // which timed pause: hour | tomorrow (shown in the pause menu)
      keywords: [],                              // typed by hand (loose)
      folders: {},                               // from the topic library: { topicId: { words, whole, removed } }
      recText: false,                            // Content Recognition: text analysis
      recThumb: false,                           // Content Recognition: thumbnail analysis
      recSem: false,                             // Content Recognition: meaning analysis (AI model)
      languages: ["en"],                         // first = primary (also the interface language)
      channels: [],
      scheme: "auto",                            // auto (follows macOS) | light | dark: the settings window only
      mode: "veil",                              // veil (Blur) | dim (Grey) | hide
      openSpeed: "normal",                       // snappy | normal | turtle
      closeSpeed: "normal",
      labelPos: "c",                             // tl | t | tr | l | c | r | bl | b | br
      labelShow: true,                           // show the reason label on veiled cards
      labelHover: true,                          // auto-hide label: shown only while the pointer is over the card
      labelSize: "medium",                       // small | medium | huge
      labelBold: true,
      labelItalic: false,
      blurColor: "default",                      // default | blue | purple | pink | red | orange | yellow | green
      labelColor: "default",
      blurStyle: "frost",                        // frost | motion | ghost
      dataAutoClear: "month",                    // Data: delete the stored caches every week | month | never
    },

    // Reveal (open) and re-veil (close) durations in ms. The close time is also the
    // window in which moving back into the card cancels the re-veil.
    SPEED_MS: {
      open:  { snappy: 300, normal: 600, turtle: 1200 },
      close: { snappy: 400, normal: 800, turtle: 1600 },
    },

    // The colour dots (blur tint, label colour): the accent colours of macOS Appearance settings, with YouTube's red
    // as the red; Graphite = the neutral default. hex: the colour itself (the dot in the panel, labels on dark
    // YouTube); light: a darker shade for labels on light YouTube pages, so they stay readable there.
    COLORS: {
      default: { name: "Graphite", hex: null },
      blue:    { name: "Blue",     hex: "#0A84FF", light: "#0064D1" },
      purple:  { name: "Purple",   hex: "#BF5AF2", light: "#8E3BD6" },
      pink:    { name: "Pink",     hex: "#F74F9E", light: "#C2185B" },
      red:     { name: "Red",      hex: "#FF0033", light: "#D6002B" },
      orange:  { name: "Orange",   hex: "#FF9F0A", light: "#B35900" },
      yellow:  { name: "Yellow",   hex: "#FFD60A", light: "#8A6500" },
      green:   { name: "Green",    hex: "#30D158", light: "#1E7B34" },
    },
    // colours chosen before: the nearest one now
    COLOR_ALIASES: { violet: "purple", indigo: "purple", magenta: "pink", mint: "green" },

    // Broken selectors: per kind of page, whether Veil found YouTube's video cards there (true / false), written by
    // content.js; any false shows the orange "YouTube layout: Not recognised" line in the Status card.
    LAYOUT_KEYS: {
      "/": "ytvLayout:home",
      "/results": "ytvLayout:search",
      "/watch": "ytvLayout:watch",
      "/feed/subscriptions": "ytvLayout:subscriptions",
      "/feed/history": "ytvLayout:history",
    },

  };

  // Turn what the user typed into a list of terms.
  //   "words": spaces, commas, semicolons and new lines separate terms. A "quoted phrase" stays together;
  //            a single "quoted" word keeps its quotes (= that exact word only, see match.js); a leading
  //            minus marks an exception (-warcraft, -"star wars"); /regex/ (spaces inside included) is kept whole.
  //   "list":  only commas, semicolons and new lines separate terms, so names and
  //            phrases with spaces work (channels, specific topics).
  YTV.parseTerms = (text, mode = "words") => {
    if (mode === "list") {
      return text.split(/[\n,;]+/).map((t) => t.trim()).filter(Boolean);
    }
    const re = /[-−]?\/(?:\\.|[^\/\\\n])+\/[a-z]*(?=[\s,;]|$)|[-−]?[“„][^”“]*[”“]|[-−]?«[^»]*»|[-−]?"[^"]*"|[-−]?'[^']*'|[^\s,;]+/gi;
    const out = [];
    for (const m of text.match(re) || []) {
      const neg = /^[-−]./.test(m) ? "-" : "";
      let body = neg ? m.slice(1) : m;
      const q = body.match(/^["'“„«](.*)["'”“»]$/);
      if (q) {
        const inner = q[1].trim();
        if (!inner) continue;
        body = /\s/.test(inner) || neg ? inner : `"${inner}"`;
      }
      // a lone number or roman numeral belongs to the word before it: gta 6*, iphone 17, gta vi
      if (!neg && !q && out.length && /^(\d+|[ivx]{2,4})\*?$/i.test(body) && !/^-|^"|\/$/.test(out[out.length - 1])) {
        out[out.length - 1] += " " + body;
        continue;
      }
      if (body) out.push(neg + body);
    }
    return out;
  };

  // Add new terms to a list, skipping ones already there (case-insensitive).
  YTV.mergeTerms = (existing, added) => {
    const seen = new Set(existing.map((t) => t.toLowerCase()));
    const out = [...existing];
    for (const t of added) {
      const k = t.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(t); }
    }
    return out;
  };

  // Blur styles. Frost is plain CSS; Motion and Ghost use the SVG filters built below.
  YTV.STYLES = [
    { id: "frost",  name: "Frost",  hint: "Soft blur with shimmering dust" },
    { id: "motion", name: "Motion", hint: "A directional smear, like a fast pan" },
    { id: "ghost",  name: "Ghost",  hint: "Long-exposure echoes" },
  ];

  // The CSS `filter` for a style (null = use the stylesheet's default frost blur).
  // --ytv-b is the brightness level set by the stylesheet for light and dark pages.
  YTV.veilFilter = (style) =>
    style === "motion" ? "url(#ytv-motion) grayscale(1) brightness(calc(var(--ytv-b) * 1.5))"
    : style === "ghost" ? "url(#ytv-ghost) grayscale(1) brightness(calc(var(--ytv-b) * 1.5))"
    : null;

  // Hidden <svg> holding the filters. Built with DOM calls (no innerHTML), so it also
  // works on pages that enforce Trusted Types. Sizes are fractions of the filtered
  // element (primitiveUnits="objectBoundingBox"), so one filter fits every card size.
  YTV.buildDefs = () => {
    const NS = "http://www.w3.org/2000/svg";
    const el = (tag, attrs, ...kids) => {
      const e = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
      e.append(...kids);
      return e;
    };
    // units "objectBoundingBox": sizes are fractions of the element (blur scales with the card).
    // Chrome ignores such fractions in feOffset, so Ghost uses plain pixels instead.
    // Filter region: big regions make the browser paint far more pixels per card, which is
    // what made Ghost lag. Cards use a tight region; the tiny settings thumbnails (id ends
    // in "-sm") need a wide one because their parts are only a few pixels across.
    const filter = (id, units, ...kids) =>
      el("filter", {
        id, ...(id.endsWith("-sm") ? { x: "-300%", y: "-100%", width: "700%", height: "300%" }
                                    : { x: "-22%", y: "-12%", width: "144%", height: "124%" }),
        ...(units ? { primitiveUnits: units } : {}), "color-interpolation-filters": "sRGB",
      }, ...kids);
    const fade = (input, a, result) =>
      el("feColorMatrix", { in: input, type: "matrix", result,
        values: `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${a} 0` });

    // Blurring pulls transparent pixels in at the edges, which made a dark rim around the card
    // that the plain-blur pane never had (so it popped in when a re-veil ended). Un-premultiplied
    // alpha is pushed to 1 so the edges keep their true colour.
    const solid = (input) => el("feComponentTransfer", { in: input, result: "veil" },
      el("feFuncA", { type: "linear", slope: "2.2", intercept: "0" }));
    // Each look is a list of primitives whose last result is called "veil".
    // Motion: a strong horizontal smear mixed with a soft all-round blur.
    const motionKids = (k = 1) => [
      el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: `${+(52 * k).toFixed(2)} ${+(1.4 * k).toFixed(2)}`, result: "smear" }),
      el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: `${+(16 * k).toFixed(2)} ${+(2.6 * k).toFixed(2)}`, result: "soft" }),
      el("feComposite", { in: "smear", in2: "soft", operator: "arithmetic", k1: 0, k2: 0.85, k3: 0.25, k4: 0, result: "pre" }),
      solid("pre"),
    ];

    // Ghost: the picture plus fading, drifting echoes of itself, softened together.
    // Tuned for a card about 360 px wide; "-sm" is the same look at 0.3x for the tiny
    // thumbnails in the settings.
    const ghostKids = (k) => {
      const n = (v) => String(+(v * k).toFixed(2));
      const echoes = [[-40, 5, 0.8], [26, -5, 0.8], [54, -11, 0.5]];
      // Each echo is mixed toward the picture by its strength, then "darken"-blended on top,
      // so dark shapes leave trails across light areas even though thumbnails are opaque.
      const steps = [];
      let prev = "b";
      echoes.forEach(([dx, dy, a], i) => {
        steps.push(
          el("feOffset", { in: "b", dx: n(dx), dy: n(dy), result: "o" + i }),
          el("feComposite", { in: "o" + i, in2: "b", operator: "arithmetic", k1: 0, k2: a, k3: +(1 - a).toFixed(2), k4: 0, result: "f" + i }),
          el("feBlend", { in: "f" + i, in2: prev, mode: "darken", result: "m" + i }));
        prev = "m" + i;
      });
      return [
        el("feOffset", { in: "SourceGraphic", dx: "0", dy: "0", result: "b" }),
        ...steps,
        el("feGaussianBlur", { in: prev, stdDeviation: `${n(5)} ${n(2)}`, result: "pre" }),
        solid("pre"),
      ];
    };

    const svg = el("svg", { width: "0", height: "0", "aria-hidden": "true", focusable: "false" },
      el("defs", {},
        filter("ytv-motion", null, ...motionKids()),
        filter("ytv-motion-sm", null, ...motionKids(0.3)),
        filter("ytv-ghost", null, ...ghostKids(1)),
        filter("ytv-ghost-sm", null, ...ghostKids(0.3))));
    svg.id = "ytv-defs";
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    return svg;
  };

  YTV.color = (id) => YTV.COLORS[YTV.COLOR_ALIASES[id] || id] || YTV.COLORS.default;
  // Is Veil on? Off while paused, unless the pause has already run out (the background then switches it back on).
  YTV.isOn = (s, now = Date.now()) => s.enabled !== false || (s.pausedUntil > 0 && now >= s.pausedUntil);

  // CSS custom properties for the chosen colours, for YouTube's dark theme and (suffix -l) its light one;
  // content.css picks the pair that matches the page. null = leave the stylesheet default.
  YTV.looks = (s) => {
    const blur = YTV.color(s.blurColor), label = YTV.color(s.labelColor), out = {};
    for (const [sfx, pick] of [["", (c) => c.hex], ["-l", (c) => c.light || c.hex]]) {
      const b = pick(blur), l = pick(label);
      out["--ytv-u-dot" + sfx] = b ? `color-mix(in srgb, ${b} 85%, transparent)` : null;
      out["--ytv-u-tint" + sfx] = b ? `color-mix(in srgb, ${b} 18%, transparent)` : null;
      out["--ytv-u-label-fg" + sfx] = l;
      out["--ytv-u-label-bg" + sfx] = l ? `color-mix(in srgb, ${l} 22%, var(--ytv-pill-bg))` : null;
    }
    return out;
  };

  // Lists saved before 0.12.2 split "gta 6*" into "gta" + "6*" (and "6*" alone matches any number).
  YTV.joinLoneNumbers = (list) => {
    const out = [];
    for (const k of list || []) {
      if (out.length && /^(\d+|[ivx]{2,4})\*?$/i.test(String(k)) && !/^[-−"/]/.test(out[out.length - 1])) out[out.length - 1] += " " + k;
      else out.push(k);
    }
    return out;
  };

  // Keyword variants: "gta 6" also finds gta6 / gta vi, and a few famous titles that videos often
  // avoid naming have their well-known aliases (GTA 6 → Leonida). Used by the page matcher only.
  const ROMAN = { 1: "i", 2: "ii", 3: "iii", 4: "iv", 5: "v", 6: "vi", 7: "vii", 8: "viii", 9: "ix", 10: "x" };
  const ALIASES = {
    "gta 6": ["gta vi", "gta6", "grand theft auto 6", "grand theft auto vi", "leonida", "project leonida"],
    "gta vi": ["gta 6"],
    "elder scrolls 6": ["elder scrolls vi", "tes 6", "tes vi"],
    "half-life 3": ["half life 3", "hl3"],
  };
  YTV.expandKeyword = (k) => {
    const raw = String(k).trim();
    if (/^[-−/"]/.test(raw)) return [raw];
    const star = raw.endsWith("*") ? "*" : "";
    const base = raw.replace(/\*+$/, "").trim().toLowerCase();
    const out = new Set([raw]);
    const m = base.match(/^(.+?)\s+(\d{1,2}|[ivx]{1,4})$/i);
    if (m) {
      out.add(m[1] + m[2] + star); // gta6
      const n = Object.entries(ROMAN).find(([d, r]) => d === m[2] || r === m[2]);
      if (n) out.add(m[1] + " " + (n[0] === m[2] ? n[1] : n[0]) + star); // 6 ↔ vi
    }
    for (const a of ALIASES[base] || []) out.add(a);
    return [...out];
  };

  // A YouTube channel page (or any page of a channel) → the channel's display name, or null.
  YTV.channelFromHtml = (html) => {
    const js = html.match(/"channelMetadataRenderer":\{"title":"((?:[^"\\]|\\.)*)"/)
      || html.match(/"pageHeaderViewModel":\{"title":\{"dynamicTextViewModel":\{"text":\{"content":"((?:[^"\\]|\\.)*)"/);
    if (js) { try { return JSON.parse(`"${js[1]}"`).trim() || null; } catch { /* fall through */ } }
    const m = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i);
    if (!m) return null;
    return m[1].replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
      .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim() || null;
  };

  globalThis.YTV = YTV;
})();
