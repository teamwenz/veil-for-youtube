(() => {
  const api = globalThis.browser ?? globalThis.chrome;

  // ---- Every YouTube-specific selector lives here. When YouTube changes, fix it here. ----
  const SEL = {
    card: [
      "ytd-rich-item-renderer",
      "ytd-video-renderer",
      "ytd-compact-video-renderer",
      "ytd-grid-video-renderer",
      "yt-lockup-view-model",
      "ytm-shorts-lockup-view-model",
    ].join(","),
    title: [
      "#video-title",
      ".ytLockupMetadataViewModelTitle",            // 2026 lockups (camelCase classes)
      ".yt-lockup-metadata-view-model__title",
      ".yt-lockup-metadata-view-model-wiz__title",
      "h3",
    ].join(","),
    // The channel is the first text of the first metadata row ("Veritasium" / "46M views · 5 yr ago").
    // YouTube renamed these classes to camelCase in 2026; the old names stay for older layouts.
    channel: [
      "ytd-channel-name #text",
      "ytd-channel-name",
      "#channel-name",
      ".ytContentMetadataViewModelMetadataRow:first-child .ytContentMetadataViewModelMetadataText",
      ".yt-content-metadata-view-model__metadata-row:first-child .yt-content-metadata-view-model__metadata-text",
      ".yt-content-metadata-view-model-wiz__metadata-row:first-child .yt-content-metadata-view-model-wiz__metadata-text",
      'a[href^="/@"]',
    ].join(","),
    snippet: "#description-text, .metadata-snippet-text, yt-formatted-string.metadata-snippet-text",
    clickable: 'a[href], button, [role="button"]',
    videoLink: 'a[href^="/watch"], a[href^="/shorts"], a[href*="watch?v="]',
  };

  const DEFAULTS = YTV.DEFAULTS; // from shared.js
  let state = { kw: () => null, ch: () => null, mode: "veil", labelPos: "c", lang: "en" };
  let timing = { open: 600, close: 800 }; // ms, set from the speed settings
  // What each card element has shown unveiled (title|channel). Evidence that arrives later (a slow model
  // answer, a fingerprint learned from another card) never veils or hides that card again: that would be a
  // flash. New content in the element, or a change of the user's filters (load()), starts over.
  let shownAs = new WeakMap();
  const idAt = new WeakMap(); // card → the video it was examined with (YouTube reuses card elements)
  let filterSig = "";
  const waitSince = new WeakMap(); // card → since when it waits for an answer
  let waitTick = 0;
  let ready = false; // settings loaded: until then cards stay hidden (see content.css)

  // ---------------------------------------------------------------- matching
  // match.js (YTVMatch): keywords match whole words and their forms in eight languages; channels match
  // text anywhere in the channel name. Both return the term that matched (the label) or null.

  // First non-empty match in selector order (querySelector would take the first in page order, which in
  // some layouts is an empty or hidden copy).
  const CH_SELS = SEL.channel.split(/,(?![^(]*\))/);
  function channelOf(card) {
    for (const sel of CH_SELS) {
      for (const el of card.querySelectorAll(sel)) {
        const t = el.textContent.trim();
        if (t) return t;
      }
    }
    return "";
  }

  function evaluate(card) {
    const title = card.querySelector(SEL.title)?.textContent.trim() ?? "";
    const channel = channelOf(card);
    if (!title) return; // not rendered yet; try again on the next pass

    // YouTube recycles card elements: when the content changes, start veiled again.
    const sig = title + "|" + channel;
    const same = card.dataset.ytvSig === sig;
    if (!same) {
      card.dataset.ytvSig = sig;
      resetReveal(card);
    }

    // Already shown unveiled: nothing learned later veils or hides it again (no flash); a filter change resets this.
    const flagged = card.classList.contains("ytv-flagged");
    const seenBefore = !flagged && shownAs.get(card) === sig;
    let reason = null;
    // Until its meaning / preview is checked, a card stays invisible (never a frame of something that gets veiled).
    let wait = false;
    let semPts = null; // kept for the picture check: title and picture evidence add up there
    if (!seenBefore) {
      idAt.set(card, { id: videoId(card), pic: picId(card) });
      const kw = state.kw(title);
      const ch = kw ? null : state.ch(channel);
      reason = kw || ch || null; // the label is just the matched term, e.g. "russia"
      // Content Recognition: the title (and the search snippet) read as a whole → the topic's name
      // (the channel's name counts too: "WarFronts", "Casino Daddy")
      if (!reason && state.text) {
        reason = state.text(title + ". " + (card.querySelector(SEL.snippet)?.textContent.trim() ?? "") + ". " + channel);
        if (reason) stat("text", sig);
      }
      // Meaning analysis (AI): the model reads the title; its confidence becomes topic points
      if (!reason && state.sem) {
        const r = semResult(title); // the model was trained on titles (adding the channel made it worse)
        if (r === WAIT) wait = true;
        else if (r) {
          semPts = semPoints(r);
          reason = state.topics.meaning(title + ". " + (card.querySelector(SEL.snippet)?.textContent.trim() ?? "") + ". " + channel, semPts);
          if (reason) stat("sem", sig);
        }
      }
      // ... and the preview: what was veiled above teaches the thumbnail check what to look for
      if (state.thumb) {
        const id = videoId(card);
        if (id) {
          if (reason) thumbSeed(id, reason);
          else if (wait) { if (!hashes.has(id)) askHash(id); } // read the preview while the meaning is checked
          else {
            reason = thumbMatch(id, title + ". " + channel, semPts);
            wait = reason === WAIT;
            if (wait) reason = null;
            else if (reason) stat("thumb", id);
          }
        }
      }
    }
    // a veiled card checked again (same content, e.g. a forgotten answer) stays veiled meanwhile: no blink
    if (wait && flagged && same) { wait = false; reason = card.dataset.ytvReason || reason; }
    // 20 s at most in all: then the card is shown as it is (and, shown once, never veiled later)
    if (wait) {
      const t0 = waitSince.get(card), now = performance.now();
      if (t0 === undefined || !same) waitSince.set(card, now);
      else if (now - t0 > 20000) wait = false;
      if (!waitTick) waitTick = setTimeout(() => { waitTick = 0; scan(); }, 1000);
    } else waitSince.delete(card);
    if (card.hasAttribute("data-ytv-wait") && !wait) {
      // Cards that become ready together fade in one after another, a few dozen ms apart
      const now = performance.now();
      if (now - revealAt > 140) revealN = 0;
      revealAt = now;
      const delay = Math.min(revealN++, 9) * 45;
      card.style.setProperty("--ytv-delay", delay + "ms");
      card.classList.add("ytv-fadein");
      setTimeout(() => { card.classList.remove("ytv-fadein"); card.style.removeProperty("--ytv-delay"); }, 260 + delay);
    }
    card.toggleAttribute("data-ytv-wait", wait);

    // Idempotent on purpose: safe to re-apply on every pass.
    if (reason) {
      card.classList.add("ytv-flagged");
      card.dataset.ytvMode = state.mode;
      card.dataset.ytvReason = reason;
      access(card);
    } else {
      resetReveal(card);
      card.classList.remove("ytv-flagged", "ytv-hover");
      delete card.dataset.ytvMode;
      delete card.dataset.ytvReason;
      access(card); // no longer veiled: YouTube's own keyboard and screen-reader behaviour comes back
      if (!wait) shownAs.set(card, sig);
    }
  }

  // ---------------------------------------------------------- Content Recognition
  // Text analysis: the user's topics (folders, plus the topics of library words typed as keywords) with ALL
  // their words and those of their sibling topics. A title is veiled when it reads like the topic: two
  // different words of it, or one plus siblings (each sibling word counts half). Removed words never count.
  // What Apple Vision (Safari) may name on a thumbnail → the library topic it supports. Identifiers are
  // matched by whole parts ("gun" = gun, hand_gun; not gunshot). Strong labels count 1, weaker ones ½.
  const VISUAL = {
    "war.military": ["military", "soldier", "army", "weapon", "gun", "rifle", "firearm", "tank", "missile", "rocket", "warship", "fighter_jet", "aircraft_carrier", "camouflage", "artillery", "ammunition", "grenade"],
    "war.battles": ["explosion", "battle", "war", "bomb", "rubble", "ruins"],
    "politics.protests": ["protest", "demonstration", "rally", "riot", "banner"],
    "politics.government": ["parliament", "capitol", "government", "podium"],
    "crime.police": ["police", "handcuffs", "prison", "jail", "police_car"],
    "crime.violence": ["blood", "knife", "handgun", "fight"],
    "crime.truecrime": ["crime_scene", "police_tape", "mugshot"],
    "tragedy.disasters": ["fire", "flood", "tornado", "hurricane", "earthquake", "wildfire", "volcano", "lava", "storm"],
    "tragedy.accidents": ["crash", "car_crash", "wreck", "accident", "collision"],
    "tragedy.death": ["coffin", "funeral", "cemetery", "grave", "tombstone", "memorial"],
    "tragedy.health": ["hospital", "ambulance", "surgery", "syringe", "stretcher"],
    "gambling.casino": ["casino", "poker", "roulette", "slot_machine", "playing_card", "dice", "gambling", "poker_chip"],
    "gambling.crypto": ["bitcoin", "cryptocurrency"],
    "gambling.richquick": ["money", "banknote", "cash", "currency", "dollar", "gold_bar"],
    "adult.suggestive": ["swimwear", "bikini", "lingerie", "underwear", "swimsuit", "brassiere"],
    "adult.explicit": ["nude", "nudity"],
    "celebrity.stars": ["red_carpet", "celebrity"],
    "celebrity.royals": ["crown", "tiara", "royalty"],
    "spoilers.sports": ["sport", "stadium", "soccer", "football", "basketball", "tennis", "hockey", "racing", "trophy", "scoreboard"],
    "spoilers.games": ["video_game", "videogame", "gaming"],
    "spoilers.screen": ["movie", "cinema", "film", "movie_theater"],
  };
  const partMatch = (id, stem) => id === stem || id.startsWith(stem + "_") || id.endsWith("_" + stem) || id.includes("_" + stem + "_");
  function visualPoints(vis) {
    const out = new Map();
    for (const [label, conf] of vis?.labels || []) {
      const id = String(label).toLowerCase().replace(/[\s-]+/g, "_");
      const pts = conf >= 0.6 ? 1 : conf >= 0.35 ? 0.5 : 0;
      if (!pts) continue;
      for (const [tp, stems] of Object.entries(VISUAL)) if (stems.some((st) => partMatch(id, st))) out.set(tp, Math.min(2, (out.get(tp) || 0) + pts));
    }
    return out;
  }
  // Picture model (background.js): its confidence that a thumbnail belongs to a global topic → points for
  // the followed topic of that global the title points to most (the model knows globals, not specific
  // topics). It only ever supports the title: at most 1 point, and a veil needs 1.5. Calibrated on the real
  // hand-labelled test set: 0.9 / 0.3 adds 12 topic videos caught for 2 everyday ones veiled.
  const IMG = Object.assign({ STRONG: 0.9, MID: 0.3 }, globalThis.__ytvImgT || {});
  function picturePoints(cls, followed, pts, per) {
    const out = new Map();
    for (const [g, p] of Array.isArray(cls) ? cls : []) {
      const v = p >= IMG.STRONG ? 1 : p >= IMG.MID ? 0.5 : 0;
      if (!v || g === "neutral") continue;
      let best = null, bs = -1;
      for (const id of followed) {
        if (!(g.includes(".") ? id === g : id.startsWith(g + "."))) continue;
        const s = (pts?.get(id) || 0) + (per.get(id) || 0);
        if (s > bs) { bs = s; best = id; }
      }
      if (best) out.set(best, Math.max(out.get(best) || 0, v));
    }
    return out;
  }

  // The user's topics (folders, plus the topics of library words typed as keywords) with ALL their words
  // and those of their sibling topics. A title reads like a topic with two different words of it, or one
  // plus a word of a sibling topic (siblings count half; 1.5 is enough). Removed words never count. Used by both recognition switches.
  function buildTopics(s, langs, prefer) {
    const followed = new Set(Object.keys(s.folders || {}));
    for (const w of s.keywords || []) { const id = YTV.libTopicOf(String(w).replace(/^"|"$/g, "")); if (id) followed.add(id); }
    if (!followed.size) return null;
    const removed = new Set(Object.values(s.folders || {}).flatMap((f) => (f.removed || []).map(YTV.libKey)));
    const globals = new Set([...followed].map((id) => id.split(".")[0]));
    const topicOf = new Map(), ctxOf = new Map(), words = [];
    for (const g of YTV.LIBRARY) if (globals.has(g.id)) for (const tp of g.topics) for (const { word } of YTV.libWords(tp, langs)) {
      const k = YTV.libKey(word);
      if (removed.has(k) || topicOf.has(k)) continue;
      topicOf.set(k, tp.id); words.push(word);
    }
    const ctx = [];
    for (const { word, global } of YTV.libContext(langs)) {
      const k = YTV.libKey(word);
      if (!globals.has(global) || topicOf.has(k) || ctxOf.has(k)) continue;
      ctxOf.set(k, global); ctx.push(word);
    }
    // phrases first, so "police chase" claims its words before "police" does
    words.sort((a, b) => b.split(/[\s-]+/).length - a.split(/[\s-]+/).length);
    const m = YTVMatch.compile([...words, ...ctx], { prefer });
    // games, fiction, toys, recipes, "no spoilers": a title naming one never counts towards that global topic
    const cancelOf = new Map(), cancelWords = [];
    for (const { word, global } of YTV.libCancel ? YTV.libCancel() : []) {
      const k = YTV.libKey(word);
      if (!cancelOf.has(k)) { cancelOf.set(k, new Set()); cancelWords.push(word); }
      cancelOf.get(k).add(global);
    }
    const mc = cancelWords.length ? YTVMatch.compile(cancelWords, { prefer }) : null;
    const hitCache = new Map();
    // per topic: a word 1, a phrase of the topic 1.25 (needs only a little support);
    // per global: context words ½ each, at most 1 — they only ever support a real topic word
    const hitsOf = (text) => {
      if (!text) return { per: new Map(), ctx: new Map(), cancel: new Set() };
      let r = hitCache.get(text);
      if (r) return r;
      r = { per: new Map(), ctx: new Map(), cancel: new Set() };
      if (mc) for (const label of mc.all(text)) for (const g of cancelOf.get(YTV.libKey(label)) || []) r.cancel.add(g);
      for (const label of m.all(text)) {
        const k = YTV.libKey(label);
        const id = topicOf.get(k);
        if (id) { r.per.set(id, (r.per.get(id) || 0) + (/[\s-]/.test(label.trim()) ? 1.25 : 1)); continue; }
        const g = ctxOf.get(k);
        if (g) r.ctx.set(g, Math.min(1, (r.ctx.get(g) || 0) + 0.5));
      }
      if (hitCache.size > 3000) hitCache.clear();
      hitCache.set(text, r);
      return r;
    };
    const pick = ({ per, ctx, cancel }) => {
      let best = null, top = 0;
      for (const id of followed) {
        const own = per.get(id) || 0;
        if (!own) continue;
        const g = id.split(".")[0];
        if (cancel && cancel.has(g)) continue;
        let sib = 0;
        for (const [k, v] of per) if (k !== id && k.startsWith(g + ".")) sib += v;
        const score = own + 0.5 * sib + (ctx.get(g) || 0);
        if (score >= 1.5 && score > top) { top = score; best = id; }
      }
      return best;
    };
    const name = (id) => { const tp = YTV.libTopic(id)?.t; return tp ? tp.name[langs[0]] || tp.name.en : null; };
    return {
      followed,
      // the title (+ snippet) alone
      text: (text) => { const id = pick(hitsOf(text)); return id && name(id); },
      // the AI model's points (topic → 0.5…1.5) together with the words of the title: the model has to
      // contribute to the winning topic, so this never fires on words alone (that is the text switch)
      meaning: (text, pts) => {
        if (!pts || !pts.size) return null;
        const t0 = hitsOf(text);
        const per = new Map(t0.per);
        for (const [k, v] of pts) per.set(k, (per.get(k) || 0) + v);
        const id = pick({ per, ctx: t0.ctx, cancel: t0.cancel });
        if (!id) return null;
        const g = id.split(".")[0] + ".";
        return [...pts.keys()].some((k) => k.startsWith(g)) ? name(id) : null;
      },
      // does the title (its words + the AI model's points) already point half-way to a followed topic?
      leans: (text, pts) => {
        const { per, cancel } = hitsOf(text);
        for (const id of followed) {
          if (cancel.has(id.split(".")[0])) continue;
          if ((per.get(id) || 0) + (pts?.get(id) || 0) >= 0.5) return true;
        }
        return false;
      },
      // the thumbnail's own evidence (its words, what Vision sees, what the picture model sees) together
      // with the title's (its words and the AI model's points); the picture has to contribute, so this never
      // fires on the title alone
      image: (title, ocr, vis, cls, pts) => {
        const o = hitsOf(ocr);
        // the caption on a thumbnail is its headline: a topic word there weighs 1.5
        const img = new Map([...o.per].map(([k, v]) => [k, v * 1.5]));
        for (const [k, v] of visualPoints(vis)) img.set(k, (img.get(k) || 0) + v);
        const t0 = hitsOf(title);
        for (const [k, v] of picturePoints(cls, followed, pts, t0.per)) img.set(k, Math.max(img.get(k) || 0, v));
        if (!img.size) return null;
        const per = new Map(t0.per);
        if (pts) for (const [k, v] of pts) per.set(k, (per.get(k) || 0) + v);
        for (const [k, v] of img) per.set(k, (per.get(k) || 0) + v);
        const ctx = new Map(t0.ctx);
        for (const [k, v] of o.ctx) ctx.set(k, Math.min(1, (ctx.get(k) || 0) + v));
        const id = pick({ per, ctx, cancel: new Set([...t0.cancel, ...o.cancel]) });
        if (!id) return null;
        const g = id.split(".")[0] + ".";
        return [...img.keys()].some((k) => k.startsWith(g)) ? name(id) : null;
      },
    };
  }

  // Thumbnail analysis: the background worker turns a preview into a 64-bit picture hash + reliability mask (and its text,
  // where the browser can read it). Previews of videos veiled by keywords, channels or text become
  // "seeds"; a preview within a few bits of a seed is the same picture (reupload, clip, re-captioned
  // copy, the same studio shot) and is veiled with the seed's label. Seeds are kept between visits.
  let revealAt = 0, revealN = 0; // fade-in cascade (evaluate)
  const WAIT = {}; // thumbMatch: "not known yet"
  // Safety nets: a broken or stuck worker must not keep the page empty. Requests are answered in turn, so the
  // clock runs from the last answer: when nothing at all has come back for `ms`, every request still open is
  // given up (no answer). A card also waits 20 s at most in all (evaluate): a backstop only, since a slow but
  // working model keeps answering (the cards on screen were asked first; the long waits are further down).
  function watchdog(ms, giveUp) {
    const open = new Set();
    let t = 0;
    const arm = () => { clearTimeout(t); t = open.size ? setTimeout(() => { const all = [...open]; open.clear(); giveUp(all); }, ms) : 0; };
    return { add(x) { open.add(x); if (open.size === 1) arm(); }, done(x) { if (open.delete(x)) arm(); } };
  }
  const rescanSoon = (ms) => { clearTimeout(rescan); rescan = setTimeout(scan, ms); };
  const hashes = new Map(); // video id → {h, bits, text} | null
  const asked = new Set();
  let seeds = new Map(); // video id → {h, reason}
  let seedSave = 0, rescan = 0;
  // ---------------------------------------------------------- Meaning analysis (AI) client
  // Titles go to the background in batches; results are kept per text. Model confidence for a global topic
  // becomes points for the user's best-matching followed topic in it: ≥ STRONG decides alone, MID needs a
  // little support from the title's words (a related word), LOW needs a real topic word.
  // Calibrated end to end on 521 hand-labelled real YouTube titles in nine languages, channels never seen in
  // training, all topics followed. 0.2.1 model (retrained on licence-clean data only):
  // 0.95 / 0.9 / 0.8 → 71 % of topic videos caught, 2.3 % of everyday videos veiled; with the picture model
  // 78 % / 2.6 % (0.14 model at 0.95 / 0.85 / 0.8: 71 % / 2.6 % and 77 % / 3.2 %; 0.13 model: 51 % / 2.6 %).
  const SEM = Object.assign({ STRONG: 0.95, MID: 0.9, LOW: 0.8 }, globalThis.__ytvSemT || {}); // __ytvSemT: test harness only
  const semRes = new Map(); // text → {g, s} | null (failed)
  const semQueue = new Set(), semAsked = new Set(); // waiting to be sent / sent, no answer yet
  const semDog = watchdog(6000, (batches) => { for (const b of batches) for (const t of b) if (!semRes.has(t)) semRes.set(t, null); rescanSoon(0); });
  let semMeta = null, semTimer = 0;
  function semResult(text) {
    if (semRes.has(text)) return semRes.get(text);
    if (!semQueue.has(text) && !semAsked.has(text)) { // asked once, however often the card is looked at meanwhile
      semQueue.add(text);
      if (!semTimer) semTimer = setTimeout(semFlush, 16);
    }
    return WAIT;
  }
  function semFlush() {
    semTimer = 0;
    const texts = [...semQueue].slice(0, 12); // small batches: the cards on screen (queued first) come back first
    texts.forEach((t) => { semQueue.delete(t); semAsked.add(t); });
    if (semQueue.size) semTimer = setTimeout(semFlush, 16);
    semDog.add(texts);
    send({ type: "ytv-sem", texts })
      .then((x) => {
        if (!x || !x.results) throw 0;
        semMeta = semMeta || x.meta;
        x.results.forEach((r, i) => semRes.set(texts[i], r || null));
      })
      .catch(() => { texts.forEach((t) => { if (!semRes.get(t)) semRes.set(t, null); }); })
      .finally(() => {
        semDog.done(texts);
        texts.forEach((t) => semAsked.delete(t));
        trim(semRes, 6000);
        rescanSoon(0);
      });
  }
  function semPoints(r) {
    const pts = new Map();
    if (!semMeta || !r) return pts;
    // a model class is a global topic ("politics") or, where it has its own class, a specific one ("spoilers.games")
    semMeta.globals.forEach((g, gi) => {
      if (g === "neutral") return;
      const pg = r.g[gi];
      const v = pg >= SEM.STRONG ? 1.5 : pg >= SEM.MID ? 1 : pg >= SEM.LOW ? 0.5 : 0;
      if (!v) return;
      let best = null, bp = -1;
      for (const id of state.topics.followed) {
        if (!(g.includes(".") ? id === g : id.startsWith(g + "."))) continue;
        const p = r.s[semMeta.specifics.indexOf(id)] ?? 0;
        if (p > bp) { bp = p; best = id; }
      }
      if (best && v > (pts.get(best) || 0)) pts.set(best, v);
    });
    return pts;
  }
  // The background loads the model while YouTube is still starting, and is kept awake while you browse.
  let semAwake = 0;
  function semKeepAwake(on) {
    clearInterval(semAwake);
    if (!on) return;
    const ping = (type) => { try { Promise.resolve(api.runtime.sendMessage({ type })).catch(() => {}); } catch { /* reloading */ } };
    ping("ytv-sem-warm");
    semAwake = setInterval(() => { if (document.visibilityState === "visible") ping("ytv-sem-ping"); }, 20000);
  }

  const counted = new Set();
  function stat(kind, key) {
    if (counted.has(kind + key)) return;
    counted.add(kind + key);
    send({ type: "ytv-stat", kind, key }).catch(() => {});
  }
  function videoId(card) {
    const href = card.querySelector(SEL.videoLink)?.getAttribute("href") || "";
    const m = href.match(/[?&]v=([\w-]{11})/) || href.match(/\/shorts\/([\w-]{11})/);
    return m ? m[1] : null;
  }
  // the video of the preview picture (i.ytimg.com/vi/ID/…), once it has loaded
  function picId(card) {
    return /\/vi(?:_webp)?\/([\w-]{11})\//.exec(card.querySelector('img[src*="/vi"]')?.getAttribute("src") || "")?.[1] || null;
  }
  // After an update or reload of the extension this old copy keeps running in open tabs, and sendMessage
  // throws at once: treat that like "no answer" (null), never as an error that stops a pass half-way.
  const send = (m) => { try { return Promise.resolve(api.runtime.sendMessage(m)); } catch (e) { return Promise.reject(e); } };
  const hashDog = watchdog(4000, (ids) => { for (const id of ids) if (!hashes.has(id)) hashes.set(id, null); rescanSoon(0); });
  function askHash(id) {
    if (asked.has(id)) return;
    asked.add(id);
    hashDog.add(id);
    send({ type: "ytv-thumb", id })
      .then((x) => { hashes.set(id, x && x.h ? x : null); })
      .catch(() => { if (!hashes.get(id)) hashes.set(id, null); })
      .finally(() => { hashDog.done(id); trim(hashes, 8000, asked); rescanSoon(40); });
  }
  // Picture model (background): what a thumbnail shows, asked only when the title already leans towards a
  // topic — the picture adds at most 1 point and a veil needs 1.5, so for other cards it could not matter.
  const pics = new Map(), picAsked = new Set(); // video id → [[class, p], ...] | null
  const picDog = watchdog(3000, (ids) => { for (const id of ids) if (!pics.has(id)) pics.set(id, null); rescanSoon(0); });
  function askPic(id) {
    if (picAsked.has(id)) return;
    picAsked.add(id);
    picDog.add(id);
    send({ type: "ytv-thumb-cls", id })
      .then((x) => { pics.set(id, Array.isArray(x) ? x : null); })
      .catch(() => { if (!pics.get(id)) pics.set(id, null); })
      .finally(() => { picDog.done(id); trim(pics, 4000, picAsked); rescanSoon(40); });
  }
  const usable = (x) => x && x.m && x.bits >= 20 && x.h16 && x.bits16 >= 96; // near-blank pictures say nothing
  const seedsDue = new Map(); // veiled cards whose preview is still being read (id → label): copies of them must wait
  function thumbSeed(id, reason) {
    if (seeds.has(id)) return;
    const x = hashes.get(id);
    if (x === undefined) { seedsDue.set(id, reason); return askHash(id); }
    seedsDue.delete(id);
    if (!usable(x)) return;
    seeds.set(id, { h: x.h, m: x.m, h16: x.h16, m16: x.m16, reason });
    if (api.extension?.inIncognitoContext) return; // private window: learned for this session only, never saved
    clearTimeout(seedSave);
    seedSave = setTimeout(async () => {
      try {
        // other YouTube tabs learn too: keep their seeds (and pick them up here)
        const { thumbSeeds: saved } = await api.storage.local.get({ thumbSeeds: [] });
        for (const x of saved || []) if (x.length === 8 && !seeds.has(x[0]) && Array.isArray(x[6]) && x[6].length === 8)
          seeds.set(x[0], { h: [x[1], x[2]], m: [x[3], x[4]], h16: x[6], m16: x[7], reason: x[5] });
        while (seeds.size > 500) seeds.delete(seeds.keys().next().value);
        const list = [...seeds].map(([k, v]) => [k, v.h[0], v.h[1], v.m[0], v.m[1], v.reason, v.h16, v.m16]);
        await api.storage.local.set({ thumbSeeds: list });
      } catch { /* extension reloaded */ }
    }, 1500);
  }
  // Long sessions: forget the oldest answers (asked again if such a card comes back).
  function trim(map, max, also) {
    if (map.size <= max) return;
    let n = map.size - Math.floor(max * 0.8);
    for (const k of map.keys()) { if (n-- <= 0) break; map.delete(k); also?.delete(k); }
  }
  const pop = (n) => { n -= (n >>> 1) & 0x55555555; n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; };
  function thumbMatch(id, title, semPts) {
    // veiled cards whose preview has just arrived become seeds now, whatever their place on the page
    for (const [sid, r] of seedsDue) if (hashes.has(sid)) thumbSeed(sid, r);
    const x = hashes.get(id);
    if (x === undefined) { askHash(id); return WAIT; }
    if (!x) return null;
    if (x.text) { const k = state.kw(x.text); if (k) return k; } // words written on the preview
    // what is in it (its words, Apple Vision's labels, the picture model) together with the title's evidence
    if (state.topics) {
      let cls = null;
      if (state.topics.leans(title, semPts)) {
        if (!pics.has(id)) { askPic(id); return WAIT; }
        cls = pics.get(id);
      }
      if (x.text || x.vis || cls) { const r = state.topics.image(title, x.text, x.vis, cls, semPts); if (r) return r; }
    }
    if (!usable(x)) return null;
    // Compared only where both pictures have real edges. The same picture = at most 14 % of the 64-bit
    // hash's reliable bits differ AND at most 20 % of the 256-bit hash's. Measured with this code in
    // Chromium on 2,500 real thumbnails (3.1 M pairs): 3 matches between different videos (64-bit alone at
    // 10 %: 58), and re-uploads still found: 99 % recompressed or brighter, 98 % with a big new caption,
    // 77 % cropped by 3 % (64-bit alone: 99 / 92 / 77 %).
    let best = null, bd = 0.2;
    for (const [sid, sd] of seeds) {
      if (sid === id) continue;
      const a = x.m[0] & sd.m[0], b = x.m[1] & sd.m[1];
      const n = pop(a) + pop(b);
      if (n < 20 || (pop((x.h[0] ^ sd.h[0]) & a) + pop((x.h[1] ^ sd.h[1]) & b)) / n > 0.14) continue;
      let n16 = 0, x16 = 0;
      for (let w = 0; w < 8; w++) { const k = x.m16[w] & sd.m16[w]; n16 += pop(k); x16 += pop((x.h16[w] ^ sd.h16[w]) & k); }
      if (n16 < 96) continue;
      const d = x16 / n16;
      if (d <= bd) { bd = d; best = sd.reason; }
    }
    if (!best) for (const sid of seedsDue.keys()) if (sid !== id && !hashes.has(sid)) { askHash(sid); return WAIT; }
    return best;
  }

  // Cards veiled by their words (or channel) are what the thumbnail check learns from. Register them before any
  // card of the same pass is compared, so a copy placed above the original waits for it instead of slipping through.
  function preSeed(cards) {
    if (!state.thumb) return;
    for (const c of cards) {
      if (c.classList.contains("ytv-flagged")) continue;
      const title = c.querySelector(SEL.title)?.textContent.trim();
      const id = title && videoId(c);
      if (!id || seeds.has(id) || seedsDue.has(id) || shownAs.get(c) === title + "|" + channelOf(c)) continue;
      const r = state.kw(title) || state.ch(channelOf(c));
      if (r) thumbSeed(id, r);
    }
  }

  function scan() {
    if (!ready) return; // before the settings are loaded nothing is decided (cards stay hidden, see content.css)
    const cards = [...document.querySelectorAll(SEL.card)]
      .filter((c) => !c.parentElement?.closest(SEL.card)); // outermost card only
    preSeed(cards);
    cards.forEach(evaluate);
    updateRoom();
    scheduleHover();
    if (!layoutT) layoutT = setTimeout(checkLayout, 4000);
  }

  // ---- Broken selectors. Video thumbnails on the page, but not one of them inside a card SEL knows, means YouTube
  // has changed its layout and Veil can't see the videos: the Status card (Recognition page) then shows an orange
  // line. Judged a few seconds after a pass, on the pages that always hold cards, each kind of page on its own
  // (YouTube may change only its search page); "broken" must be seen twice in a row (a page still building is not
  // a verdict); saved only when the verdict for that page changes. Keys: YTV.LAYOUT_KEYS (shared.js).
  let layoutT = 0, layoutSaved, layoutBad = 0, layoutBadAt = "";
  try { Promise.resolve(api.storage.local.get(Object.values(YTV.LAYOUT_KEYS))).then((x) => { layoutSaved = x || {}; }, () => {}); } catch { /* reloading */ }
  function checkLayout() {
    layoutT = 0;
    const key = YTV.LAYOUT_KEYS[location.pathname];
    if (!key || layoutSaved === undefined || document.visibilityState !== "visible") return;
    let inside = 0, outside = 0;
    for (const a of document.querySelectorAll('a[href*="/watch?v="], a[href^="/shorts/"]')) {
      if (!a.querySelector("img")) continue; // thumbnails only
      if (a.closest(SEL.card)) inside++; // known cards count even while hidden (Hide mode, waiting for a check)
      else if (a.getClientRects().length) outside++;
    }
    const ok = inside >= 3 ? true : inside === 0 && outside >= 6 ? false : null;
    layoutBad = ok === false && layoutBadAt === key ? layoutBad + 1 : ok === false ? 1 : 0;
    layoutBadAt = key;
    const was = layoutSaved[key] ?? null;
    if (ok === false && layoutBad < 2 && was !== false) { layoutT = setTimeout(checkLayout, 4000); return; } // look again
    if (ok === null || ok === was) return;
    layoutSaved = { ...layoutSaved, [key]: ok };
    if (!ok) console.warn(`[Veil for YouTube] ${location.pathname}: video thumbnails found, but no card matched. YouTube's layout has changed; the selectors (SEL) need an update.`);
    try { Promise.resolve(api.storage.local.set({ [key]: ok })).catch(() => {}); } catch { /* reloading */ }
  }

  // The cards next to `el`. Mostly plain siblings (home, subscriptions, sidebar); on some pages (search shelves) the card
  // is wrapped, so climb until an ancestor has a sibling that holds a card. Position decides later what is really adjacent.
  function adjacentCards(el) {
    const out = [];
    for (const dir of ["previousElementSibling", "nextElementSibling"]) {
      let a = el;
      for (let i = 0; i < 4 && a && a !== document.body; i++, a = a.parentElement) {
        const sib = a[dir];
        if (!sib) continue;
        const found = sib.matches(SEL.card) ? sib : sib.querySelector(SEL.card);
        if (found && found !== el) out.push(found);
        break;
      }
    }
    return out;
  }
  // Shorts: the floating outline gets as much room as the gap to the neighbours allows (like on videos where
  // it is 4 px out), down to a thin outline hugging the card in a very tight row.
  function updateRoom() {
    for (const el of document.querySelectorAll(".ytv-flagged")) {
      if (!el.matches("ytm-shorts-lockup-view-model") && !el.querySelector('ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, a[href^="/shorts/"]')) continue;
      const r = el.getBoundingClientRect();
      let gap = Infinity;
      for (const n of adjacentCards(el)) {
        const q = n.getBoundingClientRect();
        if (Math.abs(q.top - r.top) < 12) gap = Math.min(gap, q.left > r.left ? q.left - r.right : r.left - q.right);
      }
      const off = Math.round(Math.min(4, Math.max(1, ((Number.isFinite(gap) ? gap : 14) - 3) / 2)) * 2) / 2;
      el.style.setProperty("--ytv-rest-off", off + "px");
      el.style.setProperty("--ytv-rest-gap", off + "px");
      el.style.setProperty("--ytv-ring-gap", Math.min(6, Math.max(4, off + 2)) + "px");
      el.toggleAttribute("data-ytv-tight", off < 3);
    }
  }
  let resizeT = 0;
  window.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(updateRoom, 150); });

  // Label position / style and colours are plain attributes and CSS variables on <html>.
  function applyLook(s) {
    const root = document.documentElement;
    root.dataset.ytvPos = s.labelPos;
    root.toggleAttribute("data-ytv-nolabel", s.labelShow === false);
    root.toggleAttribute("data-ytv-hover", !!s.labelHover);
    root.dataset.ytvSize = s.labelSize || "medium";
    root.toggleAttribute("data-ytv-bold", !!s.labelBold);
    root.toggleAttribute("data-ytv-italic", !!s.labelItalic);
    for (const [name, value] of Object.entries(YTV.looks(s))) {
      if (value) root.style.setProperty(name, value);
      else root.style.removeProperty(name);
    }
    // Blur style: Motion and Ghost swap the filter for an SVG one (set inline so the
    // #id resolves against this page); Frost uses the stylesheet default.
    root.dataset.ytvStyle = "frost";
    const filter = YTV.veilFilter("frost");
    if (filter) root.style.setProperty("--ytv-veil", filter);
    else root.style.removeProperty("--ytv-veil");
    root.style.setProperty("--ytv-veil-geo", "none");
    if (!document.getElementById("ytv-defs")) root.append(YTV.buildDefs());
    root.toggleAttribute("data-ytv-bd", !!globalThis.CSS?.supports?.("backdrop-filter", "url(#x)"));
    root.style.setProperty("--ytv-open-ms", `${timing.open}ms`);
  }

  // The toolbar icon follows the theme (light: the red → magenta icon, dark: the dark one). The background can't see
  // the theme, so every page that can tells it, when it differs from what is stored (Veil's own Appearance setting
  // first, else the system's).
  const darkMQ = matchMedia("(prefers-color-scheme: dark)");
  let schemePref = "auto";
  function reportTheme() {
    const theme = schemePref === "light" || schemePref === "dark" ? schemePref : darkMQ.matches ? "dark" : "light";
    try { Promise.resolve(api.storage.local.get({ iconTheme: "" })).then((x) => { if (x.iconTheme !== theme) api.storage.local.set({ iconTheme: theme }); }, () => {}); } catch { /* reloading */ }
  }
  darkMQ.addEventListener?.("change", reportTheme);

  // A keyword's label as the matcher reports it (no quotes, no trailing *), for looking it up.
  const labelKey = (w) => YTVMatch.prep(String(w)).trim().replace(/^-\s*/, "").replace(/^(["'])(.*)\1$/, "$2").replace(/\*+$/, "").trim().toLowerCase();
  let resumeT = 0;
  async function load() {
    const s = await api.storage.local.get(DEFAULTS);
    const on = YTV.isOn(s); // paused = YouTube as it is
    // a timed pause ends here on time too (the background's alarm may come a little later)
    clearTimeout(resumeT);
    if (!on && s.pausedUntil > Date.now()) resumeT = setTimeout(load, Math.min(s.pausedUntil - Date.now() + 50, 2 ** 31 - 1));
    schemePref = s.scheme;
    reportTheme();
    const fsig = JSON.stringify([on, s.keywords, s.folders, s.channels, s.languages, s.recText, s.recSem, s.recThumb]);
    const fresh = fsig !== filterSig;
    if (fresh) { filterSig = fsig; shownAs = new WeakMap(); }
    const langs = s.languages?.length ? s.languages : ["en"];
    // Words from a topic folder are labelled with the topic's name ("Explicit", not the word itself); words typed
    // by hand keep their own label.
    const typed = YTV.joinLoneNumbers(s.keywords).flatMap(YTV.expandKeyword);
    const typedKeys = new Set(typed.map(labelKey));
    const folderLabel = new Map();
    for (const [id, f] of Object.entries(s.folders || {})) {
      const tp = YTV.libTopic(id)?.t, nm = tp && (tp.name[langs[0]] || tp.name.en);
      if (nm) for (const w of f.words || []) { const k = labelKey(w); if (!typedKeys.has(k) && !folderLabel.has(k)) folderLabel.set(k, nm); }
    }
    // typed keywords + the words of topic folders; the user's languages decide which rules always apply
    const kwRaw = YTVMatch.compile([...typed, ...Object.values(s.folders || {}).flatMap((f) => f.words || [])],
      { prefer: s.languages?.length ? s.languages : navigator.languages || [navigator.language] });
    state = {
      kw: (title) => { const l = kwRaw(title); return l && (folderLabel.get(labelKey(l)) || l); },
      ch: YTVMatch.compileContains(s.channels),
      mode: s.mode, labelPos: s.labelPos, lang: langs[0],
      text: null, topics: null, thumb: !!s.recThumb, sem: false,
    };
    const topics = s.recText || s.recThumb || s.recSem ? buildTopics(s, langs, [...langs, ...(navigator.languages || [])]) : null;
    if (s.recText && topics) state.text = topics.text;
    state.topics = topics;
    state.sem = !!(s.recSem && topics);
    if (!on) Object.assign(state, { kw: () => null, ch: () => null, text: null, topics: null, thumb: false, sem: false });
    semKeepAwake(state.sem);
    if (s.recThumb && !seeds.size) {
      const { thumbSeeds } = await api.storage.local.get({ thumbSeeds: [] });
      // seeds saved before 0.14 have no 256-bit hash: they are dropped and re-learned while browsing
      seeds = new Map((thumbSeeds || []).filter((x) => x.length === 8 && Array.isArray(x[6]) && x[6].length === 8)
        .map(([k, a, b, c, d, r, h16, m16]) => [k, { h: [a, b], m: [c, d], h16, m16, reason: r }]));
    }
    timing = {
      open: YTV.SPEED_MS.open[s.openSpeed] ?? 600,
      close: YTV.SPEED_MS.close[s.closeSpeed] ?? 800,
    };
    applyLook(s);
    ready = true;
    // new filters: every card is looked at afresh (revealed ones veil again); a new look only needs a pass
    if (fresh) document.querySelectorAll("[data-ytv-sig]").forEach((c) => delete c.dataset.ytvSig);
    scan();
  }

  // ------------------------------------------------------- hover + clicks
  // Flagged cards are invisible to the mouse (CSS: pointer-events none), so YouTube
  // gets no hover at all: no video preview, no native hover box. We do our own hit
  // testing from the pointer position instead.
  let hovered = null;
  let lastX = -1;
  let lastY = -1;
  let raf = 0;

  const rectHas = (el, x, y) => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  function cardAt(x, y) {
    if (x < 0) return null;
    const top = document.elementFromPoint(x, y);
    if (!top) return null;
    const own = top.closest?.(".ytv-flagged");
    if (own) return own.dataset.ytvMode !== "hide" ? own : null;
    for (const card of document.querySelectorAll(".ytv-flagged")) {
      // `top` must be an ancestor of the card: anything else (masthead, popup) covers it.
      if (card.dataset.ytvMode !== "hide" && top.contains(card) && rectHas(card, x, y)) return card;
    }
    return null;
  }

  // ---- Overlap: the active card wins ----------------------------------------------------
  // The hover ring grows past the card edge and, in tight lists (watch-page sidebar), into
  // its neighbours. Rule: overlap? -> is it the active card? yes: leave it as it is,
  // no: cut the necessary space out of that neighbour (clip-path), animated with the ring.
  // The cut reaches a little past the ring (AIR), so the ring floats in clear space
  // instead of touching the neighbours' edges.
  const CUT_MS = 250;
  const AIR = 6; // px of clear space kept between the ring and a neighbour
  // The cut must never clip the neighbour's own overhang (YouTube's hover flat reaches 6-12 px past its box):
  // sides that are not cut stay wide open, and a cut opens up to this same overhang when it is released.
  const OPEN = -24;
  const NO_CUT = `inset(${OPEN}px ${OPEN}px ${OPEN}px ${OPEN}px)`;
  let cuts = [];
  let cutSeq = 0;

  function unclip(el) {
    el.style.clipPath = "";
    el.style.transition = "";
    delete el.dataset.ytvCutId;
  }

  function carveAround(card) {
    const gap = parseFloat(getComputedStyle(card).getPropertyValue("--ytv-ring-gap")) || 8;
    const reach = gap + 2 + AIR; // ring gap + outline width + air
    const me = card.getBoundingClientRect();
    const cx = (me.left + me.right) / 2;
    const cy = (me.top + me.bottom) / 2;
    const box = { l: me.left - reach, t: me.top - reach, r: me.right + reach, b: me.bottom + reach };
    const started = [];

    for (const el of document.querySelectorAll(SEL.card)) {
      if (el === card || el.parentElement?.closest(SEL.card)) continue; // outermost cards only
      if (el.classList.contains("ytv-flagged")) continue;   // veiled neighbours step back on their own (updateNeighbours)
      const r = el.getBoundingClientRect();
      const ow = Math.min(r.right, box.r) - Math.max(r.left, box.l); // overlap width
      const oh = Math.min(r.bottom, box.b) - Math.max(r.top, box.t); // overlap height
      if (ow <= 0 || oh <= 0) continue; // no overlap, nothing to cut

      // Cut the strip on the side that faces the hovered card (along the thinner axis).
      let top = 0, right = 0, bottom = 0, left = 0;
      if (oh <= ow) {
        if (cy < r.top + r.height / 2) top = oh; else bottom = oh;
      } else if (cx < r.left + r.width / 2) left = ow;
      else right = ow;

      const id = String(++cutSeq);
      el.dataset.ytvCutId = id;
      el.style.transition = `clip-path ${CUT_MS}ms ease`;
      const side = (v) => (v ? 0 : OPEN);
      el.style.clipPath = `inset(${side(top)}px ${side(right)}px ${side(bottom)}px ${side(left)}px)`;
      started.push({ el, id, end: `inset(${top || OPEN}px ${right || OPEN}px ${bottom || OPEN}px ${left || OPEN}px)` });
    }
    if (!started.length) return;
    void document.documentElement.offsetWidth;            // commit the start state
    for (const c of started) c.el.style.clipPath = c.end;  // open the cut
    cuts = started;
  }

  function restoreCuts() {
    const list = cuts;
    cuts = [];
    if (!list.length) return;
    for (const c of list) c.el.style.clipPath = NO_CUT;    // close the cut again
    setTimeout(() => {
      for (const c of list) if (c.el.dataset.ytvCutId === c.id) unclip(c.el);
    }, CUT_MS + 30);
  }

  // ---- Reveal / re-veil animation ------------------------------------------------------
  // Reveal:  a round hole opens in the veil and grows from the click point in all directions.
  // Leave:   the hole closes again, shrinking to the point where the cursor left (the card
  //          border), so the veil returns from all sides.
  // Grace:   while it is closing (timing.close), coming back reverses it. No new click needed.
  const FEATHER = 32; // keep in sync with --ytv-feather in content.css

  // The label dissolves exactly when the wave passes it, and returns when the veil closes
  // over it. For that we need the time at which the animation reaches a given distance.
  function bezier(x1, y1, x2, y2) { // CSS cubic-bezier(): progress as a function of time
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (s) => ((ax * s + bx) * s + cx) * s;
    const Y = (s) => ((ay * s + by) * s + cy) * s;
    return (t) => {
      let lo = 0, hi = 1, s = t;
      for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; if (X(s) < t) lo = s; else hi = s; }
      return Y(s);
    };
  }
  const EASE_OPEN = bezier(0.25, 0.6, 0.25, 1);
  const EASE_CLOSE = bezier(0.4, 0, 0.6, 1);
  function timeFor(ease, target) { // time fraction at which ease() reaches `target`
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (ease(m) < target) lo = m; else hi = m; }
    return hi;
  }
  function labelPoint(card) { // approximate centre of the label, in card coordinates
    const r = card.getBoundingClientRect();
    const w = Math.min(r.width - 16, 7 * (card.dataset.ytvReason || "").length + 24);
    const h = 20, m = 8, pos = state.labelPos; // tl t tr / l c r / bl b br
    const col = pos === "tr" || pos === "r" || pos === "br" ? 2 : pos === "t" || pos === "c" || pos === "b" ? 1 : 0;
    const line = pos === "bl" || pos === "b" || pos === "br" ? 2 : pos === "l" || pos === "c" || pos === "r" ? 1 : 0;
    const x = col === 2 ? r.width - m - w / 2 : col === 1 ? r.width / 2 : m + w / 2;
    const y = line === 2 ? r.height - m - h / 2 : line === 1 ? r.height / 2 : m + h / 2;
    return [x, y];
  }

  // Some pieces of a card (title and channel text, avatars, live badges) are not blurred by
  // the pane's backdrop-filter on every YouTube layout, and would stay sharp until the very
  // end of a re-veil. So during the animation these pieces blur on their own, each one timed
  // to the moment the wave reaches it (reveal) or the veil closes over it (re-veil).
  const PART_SEL = '[class*="avatar"], [class*="badge"], [class*="live"], #avatar, yt-avatar-shape';
  // small icons and buttons (verified tick, menu dots, view-count glyphs); large images are
  // left to the pane, otherwise a thumbnail would blur all at once
  const ICON_SEL = 'svg, yt-icon, yt-icon-shape, img, button, [role="button"], [class*="icon"], [class*="button"]';
  function partsOf(card) {
    const out = [];
    const picked = new Set();
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_ELEMENT);
    for (let n = walker.nextNode(); n && out.length < 120; n = walker.nextNode()) {
      let skip = false;
      for (let p = n.parentElement; p && p !== card; p = p.parentElement) if (picked.has(p)) { skip = true; break; }
      if (skip) continue; // inside a piece we already blur
      if (n.matches(PART_SEL)) { out.push(n); picked.add(n); continue; }
      if (n.matches(ICON_SEL)) {
        const b = n.getBoundingClientRect();
        if (b.width <= 100 && b.height <= 70) { out.push(n); picked.add(n); }
        continue;
      }
      if ([...n.childNodes].some((k) => k.nodeType === 3 && k.textContent.trim())) { out.push(n); picked.add(n); }
    }
    return out;
  }
  // mode: "open" | "close" | null (null = no wave, everything at once)
  function timeParts(card, x, y, R, mode) {
    const r = card.getBoundingClientRect();
    for (const el of partsOf(card)) {
      el.classList.add("ytv-t");
      let d = 0;
      if (mode) {
        const b = el.getBoundingClientRect();
        const frac = Math.min(0.995, (Math.hypot(b.left + b.width / 2 - r.left - x, b.top + b.height / 2 - r.top - y) + FEATHER / 2) / R);
        d = mode === "open"
          ? timeFor(EASE_OPEN, frac) * timing.open
          : timeFor(EASE_CLOSE, Math.max(0.005, 1 - frac)) * timing.close;
        d = Math.max(0, d - 130);
      }
      el.style.setProperty("--ytv-td", `${Math.round(d)}ms`);
    }
  }
  function labelDelay(card, ms) {
    card.style.setProperty("--ytv-label-delay", `${Math.max(0, Math.round(ms))}ms`);
  }

  const states = new WeakMap(); // card -> { anim, phase: "opening" | "open" | "closing" }
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setCenter(card, x, y) {
    card.style.setProperty("--ytv-x", `${x}px`);
    card.style.setProperty("--ytv-y", `${y}px`);
  }

  // Radius that covers the whole card (and the ring band) from point (x, y).
  function radiusFor(card, x, y) {
    const r = card.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(card).getPropertyValue("--ytv-ring-gap")) || 8;
    return Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + FEATHER + gap * 1.5;
  }

  function resetReveal(card) {
    states.get(card)?.anim.cancel();
    states.delete(card);
    card.classList.remove("ytv-revealed", "ytv-open", "ytv-closing");
    access(card);
  }

  // Keyboard and screen readers: a veiled card's contents are inert (Tab skips its links, screen readers don't
  // read its title); the card itself is one button saying why it is veiled, and Enter or Space reveals it (see
  // the keydown handler). Revealed, everything is back to normal. YouTube's own attributes are put back after.
  const VEILED = {
    en: "Veiled video: {r}. Press Enter to show it.", de: "Verhülltes Video: {r}. Mit Enter anzeigen.",
    fr: "Vidéo voilée : {r}. Appuyez sur Entrée pour l’afficher.", es: "Vídeo velado: {r}. Pulsa Intro para mostrarlo.",
    pt: "Vídeo velado: {r}. Pressione Enter para mostrar.", it: "Video velato: {r}. Premi Invio per mostrarlo.",
    pl: "Zasłonięty film: {r}. Naciśnij Enter, aby go pokazać.", uk: "Приховане відео: {r}. Натисніть Enter, щоб показати.",
    ru: "Скрытое видео: {r}. Нажмите Enter, чтобы показать.",
  };
  const ownAttrs = new WeakMap(); // card → YouTube's own tabindex / role / aria-label, to put back
  function access(card) {
    const veiled = card.classList.contains("ytv-flagged") && !card.classList.contains("ytv-revealed") && card.dataset.ytvMode !== "hide";
    if (veiled) {
      if (!ownAttrs.has(card)) ownAttrs.set(card, ["tabindex", "role", "aria-label"].map((a) => [a, card.getAttribute(a)]));
      for (const el of card.children) if (!el.inert) el.inert = true;
      const label = (VEILED[state.lang] || VEILED.en).replace("{r}", card.dataset.ytvReason || "");
      if (card.getAttribute("tabindex") !== "0") card.setAttribute("tabindex", "0");
      if (card.getAttribute("role") !== "button") card.setAttribute("role", "button");
      if (card.getAttribute("aria-label") !== label) card.setAttribute("aria-label", label);
      card.dataset.ytvA11y = "";
    } else if (card.dataset.ytvA11y !== undefined) {
      for (const el of card.children) if (el.inert) el.inert = false;
      for (const [a, v] of ownAttrs.get(card) || []) { if (v == null) card.removeAttribute(a); else card.setAttribute(a, v); }
      ownAttrs.delete(card);
      delete card.dataset.ytvA11y;
    }
  }

  // The hand-over from "pane blurs the clear contents" to "contents are blurred themselves"
  // is cross-faded (CSS, class ytv-settle) so nothing jumps when a re-veil ends.
  const SETTLE_MS = 280;
  function settle(card) {
    if (card.dataset.ytvMode !== "veil" || calm()) return;
    const root = document.documentElement;
    const st = root.dataset.ytvStyle;
    if (st === "motion" || st === "ghost") return; // SVG filters can't be cross-faded; see content.css
    card.classList.add("ytv-settle");
    clearTimeout(card._ytvSettle);
    card._ytvSettle = setTimeout(() => card.classList.remove("ytv-settle"), SETTLE_MS + 40);
  }

  function finished(card, st) {
    if (states.get(card) !== st) return;
    if (st.phase === "opening") {
      st.phase = "open";
      card.classList.add("ytv-open");
    } else if (st.phase === "closing") {
      resetReveal(card); // fully veiled again: a new click is needed
      settle(card);
    }
  }

  function reveal(card, clientX, clientY) {
    states.get(card)?.anim.cancel();
    const r = card.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    setCenter(card, x, y);
    card.classList.remove("ytv-closing", "ytv-settle");
    const R = radiusFor(card, x, y);
    labelDelay(card, 0); // fixed, snappy: the label does not follow the (user-set) wave speed
    timeParts(card, x, y, R, calm() ? null : "open");
    card.classList.add("ytv-revealed");
    access(card);
    const anim = card.animate(
      [{ "--ytv-r": "0px" }, { "--ytv-r": `${R}px` }],
      { duration: calm() ? 1 : timing.open, easing: "cubic-bezier(0.25, 0.6, 0.25, 1)", fill: "forwards" }
    );
    const st = { anim, phase: "opening" };
    states.set(card, st);
    anim.onfinish = () => finished(card, st);
  }

  // The cursor left the card.
  function relock(card, clientX, clientY) {
    const st = states.get(card);
    card.classList.remove("ytv-revealed", "ytv-open");
    card._ytvKey = false;
    access(card);
    if (!st) return;
    if (calm()) { resetReveal(card); return; }
    card.classList.add("ytv-closing");

    if (st.phase === "open") {
      // Close towards the exit point: the nearest point of the card border to the cursor.
      const r = card.getBoundingClientRect();
      const x = Math.min(Math.max(clientX, r.left), r.right) - r.left;
      const y = Math.min(Math.max(clientY, r.top), r.bottom) - r.top;
      setCenter(card, x, y);
      const R = radiusFor(card, x, y);
      labelDelay(card, calm() ? 0 : 120); // fixed, snappy
      timeParts(card, x, y, R, "close");
      st.anim.cancel();
      st.anim = card.animate(
        [{ "--ytv-r": `${R}px` }, { "--ytv-r": "0px" }],
        { duration: timing.close, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }
      );
      st.anim.onfinish = () => finished(card, st);
    } else if (st.phase === "opening") {
      labelDelay(card, 0);
      timeParts(card, 0, 0, 1, null);
      st.anim.reverse(); // left before the reveal had finished: just run it backwards
    }
    st.phase = "closing";
  }

  // The cursor is back inside a card that is still closing: undo the closing.
  function reenter(card) {
    const st = states.get(card);
    if (!st || st.phase !== "closing") return;
    card.classList.remove("ytv-closing");
    labelDelay(card, 0);
    timeParts(card, 0, 0, 1, null);
    card.classList.add("ytv-revealed");
    access(card);
    st.anim.reverse();
    st.phase = "opening";
  }

  // A veiled card steps back (data-ytv-nb, see content.css) while the regular card next to it shows
  // YouTube's hover flat: it grows when the pointer enters (name, thumbnail or the flat itself), stays
  // while the preview plays, and fades to nothing once the pointer is gone. We watch the flat's own
  // background (fully on to fully off), plus the pointer over the video's own link as the trigger on entry.
  const flatBase = new WeakMap();
  const bgOf = (el, ps) => getComputedStyle(el, ps).backgroundColor + "|" + getComputedStyle(el, ps).boxShadow;
  function flatOn(card, near) {
    const els = [card, card.querySelector("yt-lockup-view-model"), card.querySelector("#content"), card.querySelector("#dismissible")];
    let base = flatBase.get(card);
    if (!base) {
      if (near) return false;                 // can't tell what "off" looks like while it may be on
      base = els.map((el) => (el ? ["", "::before", "::after"].map((p) => bgOf(el, p || null)) : null));
      flatBase.set(card, base);
      return false;
    }
    return els.some((el, i) => el && ["", "::before", "::after"].some((p, n) => bgOf(el, p || null) !== base[i][n]));
  }
  // On entry only the video's own links count (thumbnail, title): that is where YouTube's flat turns on.
  function overLink(card) {
    if (lastX < 0) return false;
    for (const a of card.querySelectorAll('a[href^="/watch"], a[href^="/shorts/"], a[href^="/playlist"]')) {
      const r = a.getBoundingClientRect();
      if (r.width && lastX >= r.left && lastX <= r.right && lastY >= r.top && lastY <= r.bottom) return true;
    }
    return false;
  }
  // Per regular neighbour: switched on by the pointer reaching its link; stays on while the pointer is
  // anywhere in its content area plus 12 px (which is also where a hover preview sits); switched off 220 ms
  // after the pointer has left (the flat's own fade-out). YouTube's hover styling is not read at all.
  // The area YouTube's flat covers: what the card really shows (thumbnail, text), not the card's box
  // or its wrapper elements, which can be taller than the content (rows stretch to the tallest card).
  function flatRect(n) {
    let L = Infinity, T = Infinity, R = -Infinity, B = -Infinity;
    const add = (r) => {
      if (r.width < 2 || r.height < 2) return;
      L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom);
    };
    for (const a of n.querySelectorAll('a[href^="/watch"], a[href^="/shorts/"], a[href^="/playlist"]')) add(a.getBoundingClientRect());
    // the visible text (title, channel, views): wrapper boxes can stretch, text cannot
    const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.nodeValue.trim()) continue;
      range.selectNodeContents(t);
      add(range.getBoundingClientRect());
    }
    if (L === Infinity) return n.getBoundingClientRect();
    return { left: L, top: T, right: R, bottom: B };
  }

  // YouTube's own flat (measured on the live page): .ytSpecTouchFeedbackShapeHoverEffect inside
  // yt-lockup-view-model. It switches on exactly when the pointer enters .ytLockupViewModelHost (the
  // video's content box) and fades its opacity 0 <-> 1 over 0.3 s. Entry follows the host box, hold and
  // exit follow the flat's live opacity, so we step back and return exactly as it appears and vanishes.
  // The veiled card's own box when it is not stepped back (its rect shrinks while it is).
  function origBox(el) {
    const r = el.getBoundingClientRect(), ow = el.offsetWidth, oh = el.offsetHeight;
    const [ox = "50%", oy = "50%"] = (el.style.getPropertyValue("--ytv-so") || "50% 50%").split(" ");
    const span = (lo, hi, own, o) => {
      if (Math.abs(hi - lo - own) < 0.5) return [lo, hi];
      if (o.startsWith("0%")) return [lo, lo + own];
      if (o.startsWith("100%")) return [hi - own, hi];
      const c = (lo + hi) / 2;
      return [c - own / 2, c + own / 2];
    };
    const [l, rr] = span(r.left, r.right, ow, ox), [t, b] = span(r.top, r.bottom, oh, oy);
    return { l, r: rr, t, b };
  }
  function nativeFlat(n, el) {
    const host = n.querySelector(".ytLockupViewModelHost");
    const fx = n.querySelector(".ytSpecTouchFeedbackShapeHoverEffect");
    if (!host || !fx) return null;              // another card layout: use the fallback below
    const r = host.getBoundingClientRect();
    if (lastX >= r.left && lastX < r.right && lastY >= r.top && lastY < r.bottom) return true;   // entry
    if (parseFloat(getComputedStyle(fx).opacity) < 0.02) return false;
    // Hold (preview included) and exit: stay stepped back exactly as long as the flat, as it fades and
    // shrinks, still reaches the veiled card's normal outline (card + 4 px + 1 px line). No waiting.
    const f = fx.getBoundingClientRect(), o = origBox(el), m = 5;
    return f.left < o.r + m && f.right > o.l - m && f.top < o.b + m && f.bottom > o.t - m;
  }
  // Grid cards with the rich-grid-hover-highlight attribute (all Shorts, some videos) get a second kind of flat
  // from YouTube while hovered: class ytd-rich-item-renderer-highlight = 10 px box-shadow + background
  // (the -border variant is an outline 10 px out). It appears and disappears instantly with that class.
  const hlReach = (n) =>
    n.classList.contains("ytd-rich-item-renderer-highlight") ? 10
    : n.classList.contains("ytd-rich-item-renderer-highlight-border") ? 11 : 0;
  // Ads (ytd-ad-slot-renderer) draw a thin outline ~11 px out while hovered; some variants set no YouTube class for it,
  // so for them the pointer itself (:hover) is the trigger.
  let dbgInfo = "";
  const isShort = (n) => n.hasAttribute("rich-grid-hover-highlight") && !!n.querySelector("ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2");
  const flatAlpha = (n) => {
    const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
    return m ? (m.length > 3 ? parseFloat(m[3]) : 1) : 0;
  };
  const isAd = (n) => !!n.querySelector("ytd-ad-slot-renderer, ad-slot-renderer");
  function nbActive(n, el) {
    if (isAd(n)) {
      // Measured on live YouTube: an ad's hover zone is exactly its card box (host = item), and a lockup-style ad draws the
      // same feedback shape as a video. So those behave exactly like videos (entry = host box, exit = the flat fading out).
      const nat = nativeFlat(n, el);
      if (nat !== null) return nat;
      // The thin-outline variant has no feedback shape: follow the pointer against the box (half a pixel of tolerance).
      const r = n.getBoundingClientRect();
      return lastX >= r.left - 0.5 && lastX <= r.right + 0.5 && lastY >= r.top - 0.5 && lastY <= r.bottom + 0.5;
    }
    if (n.classList.contains("ytd-rich-item-renderer-highlight-border") && !n.querySelector(".ytLockupViewModelHost")) {
      // Ads (thin outline flat): YouTube drops the class ~80 ms after the pointer has left, so follow the pointer.
      const r = n.getBoundingClientRect();
      return lastX >= r.left - 2 && lastX <= r.right + 2 && lastY >= r.top - 2 && lastY <= r.bottom + 2;
    }
    if (isShort(n)) {
      // Shorts: the flat is YouTube's tint on the card. Active while the pointer is on the card (entry, before the tint
      // has grown) or while that tint is still visible; gone the moment it is.
      const r = n.getBoundingClientRect();
      const inside = lastX >= r.left - 2 && lastX <= r.right + 2 && lastY >= r.top - 2 && lastY <= r.bottom + 2;
      // YouTube's tint fades out slowly (a quarter second); once it is mostly gone it no longer needs room, and a pointer
      // that is clearly away from the card releases it at once.
      const away = lastX < r.left - 6 || lastX > r.right + 6 || lastY < r.top - 6 || lastY > r.bottom + 6;
      const act = !away && ((inside && hlReach(n) > 0) || flatAlpha(n) > 0.13);
      dbgInfo = `short cls:${hlReach(n)} alpha:${flatAlpha(n).toFixed(3)} inside:${inside} active:${act}`;
      return act;
    }
    if (hlReach(n)) return true;
    // Shorts: the flat is the highlight class alone, so the moment it is gone we return (no fading-shape tail).
    if (n.hasAttribute("rich-grid-hover-highlight") && n.querySelector("ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2")) return false;
    const nat = nativeFlat(n, el);
    if (nat !== null) return nat;
    // A highlight-capable card without a lockup flat (Shorts): the flat IS that class, so when it is gone
    // we are done at once. (The pointer-based fallback below keeps a 220 ms tail, which showed as a pause.)
    if (n.hasAttribute("rich-grid-hover-highlight")) return false;
    // List layouts (search, history, old grids) have no hover flat at all: nothing to make room for.
    if (n.matches("ytd-video-renderer, ytd-grid-video-renderer")) return false;
    const link = overLink(n);
    if (link) { n._ytvOn = true; n._ytvOff = 0; return true; }
    if (!n._ytvOn) return false;
    const r = flatRect(n), s = 12;
    const inside = lastX >= 0 && lastX >= r.left - s && lastX <= r.right + s && lastY >= r.top - s && lastY <= r.bottom + s;
    if (inside) { n._ytvOff = 0; return true; }
    if (!n._ytvOff) n._ytvOff = performance.now();
    if (performance.now() - n._ytvOff < 220) return true;
    n._ytvOn = false;
    return false;
  }
  let nbSet = new Set();
  // How far (px, 0-8) the veiled card must give way on the side that faces a neighbour: enough to leave a
  // 4 px gap between what the neighbour shows (YouTube's flat, or a hovered veiled card's ring) and this
  // card's outline. A card that already has room gives way less, or not at all. dir: l, r, t, b.
  const cssPx = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
  function stepNeeded(el, n, dir) {
    let edge = null;
    const grow = (r, g) => ({ left: r.left - g, right: r.right + g, top: r.top - g, bottom: r.bottom + g });
    const merge = (e) => {
      edge = edge ? { left: Math.min(edge.left, e.left), right: Math.max(edge.right, e.right), top: Math.min(edge.top, e.top), bottom: Math.max(edge.bottom, e.bottom) } : e;
    };
    if (n.classList.contains("ytv-flagged")) {              // hovered veiled card: its ring
      merge(grow(n.getBoundingClientRect(), cssPx(n, "--ytv-ring-gap") + 2));
    } else {
      const reach = hlReach(n) || (isAd(n) ? 11 : 0) || (isShort(n) ? 10 : 0);
      if (reach) merge(grow(n.getBoundingClientRect(), reach));             // YouTube's highlight flat
      const fx = n.querySelector(".ytSpecTouchFeedbackShapeHoverEffect");
      const t = fx && fx.closest("yt-touch-feedback-shape");
      if (t && !(reach && parseFloat(getComputedStyle(fx).opacity) < 0.02)) merge(t.getBoundingClientRect());   // lockup flat, full extent
      if (!edge) {
        if (n.matches("ytm-shorts-lockup-view-model") || n.querySelector("ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2")) return 0;   // nothing to avoid
        return 5;                                                          // unknown layout: assume the regular grid
      }
    }
    const outer = Math.max(0, cssPx(el, "--ytv-rest-off")) + Math.min(1.5, parseFloat(getComputedStyle(el).outlineWidth) || 1);
    const o = origBox(el);
    const clearance = dir === "r" ? edge.left - (o.r + outer)
      : dir === "l" ? (o.l - outer) - edge.right
      : dir === "b" ? edge.top - (o.b + outer)
      : (o.t - outer) - edge.bottom;
    const want = n.classList.contains("ytd-rich-item-renderer-highlight-border") || isAd(n) ? 6 : 4;   // a thin outline flat (ads) looks tight at 4
    return Math.min(8, Math.max(0, want - clearance));
  }
  let needFull = true;   // pointer moved or page scrolled: look at every veiled card; otherwise only the active ones
  function updateNeighbours() {
    const next = new Set();
    const sides = new Map();
    const full = needFull || !nbSet.size;
    needFull = false;
    for (const el of full ? document.querySelectorAll(".ytv-flagged") : nbSet) {
      if (el.dataset.ytvMode === "hide" || el.classList.contains("ytv-hover")) continue;
      for (const n of adjacentCards(el)) {
        const flagged = n.classList.contains("ytv-flagged");
        if (flagged ? (n.dataset.ytvMode === "hide" || !n.classList.contains("ytv-hover")) : !nbActive(n, el)) continue;
        const re = el.getBoundingClientRect(), rn = n.getBoundingClientRect();
        let dir;
        if (Math.abs(rn.top - re.top) < 12) dir = rn.left > re.left ? "r" : "l";           // same row
        else if (Math.abs(rn.left - re.left) < 12) dir = rn.top > re.top ? "b" : "t";      // same column (sidebar)
        else continue;
        // Only a close neighbour can be reached by a hover flat (a row above or below is far away).
        const gapPx = dir === "r" ? rn.left - re.right : dir === "l" ? re.left - rn.right : dir === "b" ? rn.top - re.bottom : re.top - rn.bottom;
        if (gapPx > 24) continue;
        const amt = stepNeeded(el, n, dir);
        if (amt > 0.25) {
          next.add(el);
          sides.set(el, { ...(sides.get(el) || {}), [dir]: amt });
        }
      }
    }
    for (const n of nbSet) {
      if (next.has(n)) continue;
      n.removeAttribute("data-ytv-nb");
      n.setAttribute("data-ytv-nbr", "");        // growing back: same speed as stepping back
      clearTimeout(n._ytvNbr);
      n._ytvNbr = setTimeout(() => n.removeAttribute("data-ytv-nbr"), 320);
    }
    for (const n of next) {
      if (nbSet.has(n)) continue;
      clearTimeout(n._ytvNbr);
      n.removeAttribute("data-ytv-nbr");
      n.setAttribute("data-ytv-nb", "");
    }
    // Only the side that faces the neighbour gives way (width in a row, height in a column).
    for (const el of next) {
      const s = sides.get(el) || {};
      const W = el.offsetWidth || 1, H = el.offsetHeight || 1;
      const g = Math.max(0, cssPx(el, "--ytv-rest-off"));
      const ax = Math.max(s.l || 0, s.r || 0), ay = Math.max(s.t || 0, s.b || 0);
      const bx = s.l && s.r, by = s.t && s.b;
      const v = [
        ax ? (bx ? 1 - (2 * ax) / (W + 2 * g) : 1 - ax / (W + g)) : 1,
        ay ? (by ? 1 - (2 * ay) / (H + 2 * g) : 1 - ay / (H + g)) : 1,
        (bx || !ax ? "50%" : s.r ? "0%" : "100%") + " " + (by || !ay ? "50%" : s.b ? "0%" : "100%"),
        s.l ? ax.toFixed(2) : 0, s.r ? ax.toFixed(2) : 0, s.t ? ay.toFixed(2) : 0, s.b ? ay.toFixed(2) : 0,
      ].join("|");
      if (el._ytvNbV === v) continue;            // unchanged: don't touch the style (no needless restyle per frame)
      el._ytvNbV = v;
      const [sx, sy, so, cl, cr, ct, cb] = v.split("|");
      el.style.setProperty("--ytv-sx", sx);
      el.style.setProperty("--ytv-sy", sy);
      el.style.setProperty("--ytv-so", so);
      el.style.setProperty("--ytv-cl", cl + "px");
      el.style.setProperty("--ytv-cr", cr + "px");
      el.style.setProperty("--ytv-ct", ct + "px");
      el.style.setProperty("--ytv-cb", cb + "px");
    }
    nbSet = next;
    if (document.documentElement.dataset.ytvDebug) {     // on-screen readout for screen recordings
      let h = document.getElementById("ytv-hud");
      if (!h) {
        h = document.createElement("div"); h.id = "ytv-hud";
        h.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:2147483647;background:#000c;color:#0f0;font:12px monospace;padding:4px 8px;border-radius:6px;pointer-events:none";
        document.documentElement.appendChild(h);
      }
      h.textContent = `nb:${nbSet.size} ${[...document.querySelectorAll("[data-ytv-nb]")].length ? "NB" : [...document.querySelectorAll("[data-ytv-nbr]")].length ? "NBR" : "-"} ${dbgInfo}`;
    }
    if (nbSet.size) scheduleHover();             // keep watching until the flat has faded out
  }

  function updateHover() {
    raf = 0;
    updateNeighbours();
    const card = cardAt(lastX, lastY);
    if (card === hovered) return;
    if (hovered) {
      hovered.classList.remove("ytv-hover");
      relock(hovered, lastX, lastY);
    }
    restoreCuts();
    hovered = card;
    if (hovered) {
      unclip(hovered);        // the active card must never be clipped itself
      carveAround(hovered);
      hovered.classList.add("ytv-hover");
      reenter(hovered);
    }
    // Cards are invisible to the mouse, so show the link cursor ourselves.
    document.documentElement.classList.toggle("ytv-pointer", !!hovered);
    needFull = true;
    updateNeighbours();     // a veiled neighbour of the new (or old) hovered card gives way / returns right now
  }

  function scheduleHover() {
    if (!raf) raf = requestAnimationFrame(updateHover);
  }

  document.addEventListener(
    "mousemove",
    (e) => { lastX = e.clientX; lastY = e.clientY; needFull = true; scheduleHover(); },
    { capture: true, passive: true }
  );
  window.addEventListener("scroll", () => { needFull = true; scheduleHover(); }, { capture: true, passive: true });
  // A native context menu makes the page see "mouseleave" although the pointer is still on the card:
  // ignore it until the pointer moves again (otherwise the revealed card closes and re-opens).
  let menuOpen = false;
  document.addEventListener("contextmenu", () => { menuOpen = true; }, true);
  document.addEventListener("mousemove", () => { menuOpen = false; }, true);
  // Ctrl+Alt+D toggles the debug readout (no console needed).
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.altKey && (e.code === "KeyD")) {
      const d = document.documentElement.dataset;
      if (d.ytvDebug) { delete d.ytvDebug; document.getElementById("ytv-hud")?.remove(); } else d.ytvDebug = "1";
    }
  }, true);
  document.documentElement.addEventListener("mouseleave", () => {
    if (menuOpen) return;
    lastX = lastY = -1;
    needFull = true;
    scheduleHover();
  });

  // The smallest link/button under the pointer (menu button, title link, thumbnail link).
  function targetInside(card, x, y) {
    let best = null;
    let bestArea = Infinity;
    for (const el of card.querySelectorAll(SEL.clickable)) {
      if (!rectHas(el, x, y)) continue;
      const r = el.getBoundingClientRect();
      if (r.width * r.height < bestArea) { best = el; bestArea = r.width * r.height; }
    }
    return best ?? card.querySelector(SEL.videoLink);
  }

  function forward(card, e) {
    const target = targetInside(card, e.clientX, e.clientY);
    if (!target) return;
    const link = target.closest?.("a[href]");
    if (link && (e.metaKey || e.ctrlKey)) { window.open(link.href, "_blank"); return; }
    target.dispatchEvent(new MouseEvent("click", {
      bubbles: true, cancelable: true, composed: true, view: window,
      clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, altKey: e.altKey,
    }));
  }

  // First click reveals thumbnail and title together; the second click opens the video.
  document.addEventListener(
    "click",
    (e) => {
      if (!e.isTrusted || e.detail === 0) return; // our forwarded clicks and keyboard activation pass
      const card = cardAt(e.clientX, e.clientY);
      if (!card) return;
      const revealed = card.classList.contains("ytv-revealed");
      e.preventDefault();
      e.stopPropagation();
      if (revealed) forward(card, e);
      else reveal(card, e.clientX, e.clientY);
    },
    true
  );

  // Keyboard: Enter or Space on a veiled card (focused with Tab) reveals it like a click in its middle and moves
  // the focus to its title link (a screen reader reads the title; Enter again opens the video). When the focus
  // leaves the card, it is veiled again, as when the pointer leaves.
  document.addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || e.altKey || e.ctrlKey || e.metaKey) return;
    const card = e.target;
    if (!card?.matches?.(SEL.card) || card.dataset.ytvA11y === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const r = card.getBoundingClientRect();
    reveal(card, r.left + r.width / 2, r.top + r.height / 2);
    card._ytvKey = true;
    const links = [...card.querySelectorAll(SEL.videoLink)];
    (links.find((l) => l.textContent.trim()) || links[0])?.focus({ preventScroll: true }); // the title link, not the picture
  }, true);
  document.addEventListener("focusout", (e) => {
    const inner = e.target?.closest?.(SEL.card);
    if (!inner) return;
    let card = inner;
    while (card.parentElement?.closest(SEL.card)) card = card.parentElement.closest(SEL.card);
    if (!card._ytvKey || card.contains(e.relatedTarget) || hovered === card) return;
    const r = card.getBoundingClientRect();
    relock(card, r.left + r.width / 2, r.top + r.height / 2);
  }, true);

  // Right-click (or Control-click) on a revealed card: the card is invisible to the mouse, so
  // the browser's context menu would show the page menu (Back, Reload...) instead of the link
  // menu. For the instant of the click the card becomes hit-testable, then goes back.
  let ctxCard = null;
  let ctxTimer = 0;
  const endCtx = () => { clearTimeout(ctxTimer); ctxCard?.classList.remove("ytv-ctx"); ctxCard = null; };
  document.addEventListener(
    "mousedown",
    (e) => {
      if (!e.isTrusted || !(e.button === 2 || (e.button === 0 && e.ctrlKey))) return;
      const card = cardAt(e.clientX, e.clientY);
      if (!card || !card.classList.contains("ytv-revealed")) return;
      endCtx();
      ctxCard = card;
      card.classList.add("ytv-ctx");
      ctxTimer = setTimeout(endCtx, 1500); // safety net if no contextmenu event follows
    },
    true
  );
  // The menu target is already chosen when this event fires; restore after the event settles.
  document.addEventListener("contextmenu", () => { if (ctxCard) setTimeout(endCtx, 60); }, true);

  // Middle click on a revealed card opens the video in a new tab.
  document.addEventListener(
    "auxclick",
    (e) => {
      if (!e.isTrusted || e.button !== 1) return;
      const card = cardAt(e.clientX, e.clientY);
      if (!card) return;
      e.preventDefault();
      e.stopPropagation();
      if (!card.classList.contains("ytv-revealed")) return;
      const link = targetInside(card, e.clientX, e.clientY)?.closest?.("a[href]");
      if (link) window.open(link.href, "_blank");
    },
    true
  );

  // ----------------------------------------------------------------- boot
  // New cards are hidden by the stylesheet until they have been looked at (no data-ytv-sig), so a flagged
  // video never shows for even a frame. YouTube also reuses card elements for other videos: such a card
  // loses its data-ytv-sig in the MutationObserver callback (before any paint), so the stylesheet hides it
  // too, and it is looked at like a new one. New cards are checked before the next paint; the full pass
  // (hover state etc.) waits for the page to settle, at most a second.
  const NEW_CARD = SEL.card.split(",").map((s) => `${s}:not([data-ytv-sig])`).join(",");
  const outerCard = (c) => { while (c.parentElement?.closest(SEL.card)) c = c.parentElement.closest(SEL.card); return c; };
  function reused(c) {
    const t = c.querySelector(SEL.title)?.textContent.trim() ?? "";
    if (t && t + "|" + channelOf(c) !== c.dataset.ytvSig) return true;
    const was = idAt.get(c);
    if (!was) return false;
    const id = videoId(c), pic = picId(c);
    if (id && was.id && id !== was.id) return true; // the link points to another video
    if (pic && pic !== was.pic) {
      if (pic === (id || was.id)) was.pic = pic;     // this very video's preview has (re)loaded
      else return true;                              // another video's preview
    }
    return false;
  }
  let newRaf = 0;
  const checkNew = () => {
    newRaf = 0;
    if (!ready) return;
    const cards = [...document.querySelectorAll(NEW_CARD)].filter((c) => !c.parentElement?.closest(SEL.card));
    preSeed(cards);
    cards.forEach(evaluate);
  };
  let timer = 0, pendingSince = 0;
  const schedule = () => {
    if (!newRaf) newRaf = requestAnimationFrame(checkNew);
    const now = performance.now();
    if (!timer) pendingSince = now;
    clearTimeout(timer);
    // waits for the page to settle, but never more than a second (busy pages such as live chat)
    timer = setTimeout(() => { timer = 0; scan(); }, Math.max(0, Math.min(150, pendingSince + 1000 - now)));
  };
  new MutationObserver((records) => {
    let done = null;
    for (const r of records) {
      const el = r.target.nodeType === 1 ? r.target : r.target.parentElement;
      const c = el?.closest?.(SEL.card);
      if (!c) continue;
      const o = outerCard(c);
      if (o.dataset.ytvSig === undefined || (done ??= new Set()).has(o)) continue;
      done.add(o);
      if (reused(o)) { delete o.dataset.ytvSig; shownAs.delete(o); }
    }
    schedule();
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href", "src"] });
  window.addEventListener("yt-navigate-finish", schedule);
  // Channels page: a pasted link is resolved here, inside YouTube, so the request carries the user's
  // cookies (no EU consent wall, works in Safari).
  api.runtime?.onMessage?.addListener((msg, sender, send) => {
    if (!msg || msg.type !== "ytv-resolve" || typeof msg.url !== "string") return false;
    let u;
    try { u = new URL(msg.url); } catch { send({ name: null }); return false; }
    if (!/(^|\.)youtube\.com$/.test(u.hostname)) { send({ name: null }); return false; }
    fetch(u.pathname + u.search, { credentials: "include" })
      .then(async (r) => {
        if (r.status === 404) return "";
        if (!r.ok) return null;
        if (u.pathname === "/oembed") return (await r.json()).author_name || null;
        return YTV.channelFromHtml(await r.text());
      })
      .then((name) => send({ name }), () => send({ name: null }));
    return true;
  });

  // learned thumbnail seeds are our own bookkeeping, not a settings change
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    // stored data deleted (Data page): forget the fingerprints held here too, or the next save would bring them back
    if (changes.thumbSeeds && !("newValue" in changes.thumbSeeds)) { seeds.clear(); seedsDue.clear(); }
    for (const key of Object.values(YTV.LAYOUT_KEYS)) { // another tab's verdict, or a new version starting over
      if (changes[key] && layoutSaved) layoutSaved = { ...layoutSaved, [key]: changes[key].newValue ?? null };
    }
    if (Object.keys(changes).some((k) => k in DEFAULTS)) load();
  });
  load();
})();
