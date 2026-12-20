# Veil for YouTube

Veils YouTube videos on topics you'd rather not see, by keyword, channel or on-device AI, with a soft,
macOS-style blur. The card stays where it is, so you can see that something was filtered and click to reveal it.

By Team WENZ · free for personal and other noncommercial use ([PolyForm Noncommercial 1.0.0](LICENSE)) ·
not affiliated with YouTube or Google.

## What it does

- **Blur, Grey or Hide.** Flagged videos (and Shorts) are blurred with a shimmering veil, greyed out, or removed.
- **Radial reveal.** Click a veiled card and the blur dissolves outward from the point you clicked. Click again to open the video.
- **Re-blur with a grace period.** When the cursor leaves, the blur closes in toward the exit point. Move back in time and it reverses, no new click needed.
- **No hover previews.** Veiled cards never start YouTube's autoplay preview.
- **Reason label.** Each flagged card says why: a word you typed shows itself (`drone`), a word from a topic shows the topic's name (`Battles & frontline`), recognition shows the topic it found. It fades away when you reveal the card. Choose its position, bold and italic.
- **Pause.** A status dot beside the name at the bottom of the panel's sidebar: green with a glowing blue ring = on, yellow = paused. Click it to pause for 1 hour, until tomorrow (06:00) or until you resume; a timed pause ends by itself. Paused, YouTube shows every video, the toolbar icon turns grey and the AI models are not loaded. **Alt+Shift+V** (⌥⇧V) pauses or resumes without opening the panel (change it at `chrome://extensions/shortcuts`).
- **Keyboard and screen readers.** A veiled video is one stop for the Tab key, and a screen reader says only why it is veiled ("Veiled video: Battles & frontline. Press Enter to show it."), never its title. Enter or Space reveals it and moves to its title (Enter again opens it); tabbing away veils it again.
- **Data.** See what is stored on your device (thumbnails checked, titles analysed, thumbnails learned from veiled videos), delete it any time ("Sure?"), or let it be deleted automatically every week, every month (default) or never. Your settings are never touched.
- **First run.** Installing opens the panel in a tab, on the Language page, with a short welcome and the tip to pin Veil to the toolbar. If the browser speaks one of Veil's languages, that becomes the primary language (English stays as a second one). While nothing is chosen, the Your keywords page says how to start.
- **Colours.** Pick the blur tint and the label colour: Graphite, Blue, Purple, Pink, Red, Orange, Yellow or Green, the accent colours of macOS with YouTube's red as the red. Labels get a darker shade on light YouTube pages, so they stay readable. The extension icon has a light and a dark version and follows the theme.
- **Keywords and channels.** Type or paste several keywords and press Enter: spaces separate them, `"quotes"` keep a phrase together (like `"military drones"`). Channels are separated by commas or new lines and match text anywhere in the channel name; a pasted channel link, @handle or video link is turned into the channel's name.
- **Content Recognition** (off by default). Text analysis veils titles that read like a topic you follow even without an exact keyword; **meaning analysis** runs a small AI model on your device that recognises what a title is about; thumbnail analysis veils previews that are the same picture as an already veiled one (reuploads, clips), and a small picture model looks at the thumbnail when the title already leans towards a topic (in Safari also what Apple Vision reads and sees). Trained and tested on real YouTube in all nine languages (0.2.1, all topics followed, on titles from channels the models never saw: 73 % of topic videos caught with 2.3 % of everyday videos veiled; with thumbnail analysis 78 % / 2.6 %; the thresholds were tuned on this same test set, so expect a real feed to come out a little worse). On-device only.
- **Language.** Pick a primary language (English by default) and any extra ones. The primary language is also the language of the settings window. English, Deutsch, Français, Español, Português (Brasil), Italiano, Polski, Українська, Русский.
- **Topics library.** 10 global topics (war, politics, crime, tragedy, celebrity, drama, clickbait, gambling, adult, spoilers) with 34 specific topics and about 400 popular words per language, including the phrasing people actually use in titles and searches in each language (from ~93,000 real videos). Games, fiction, toys and recipes that borrow topic words (War Thunder, Attack on Titan, borscht) don't count. Add single words, a specific topic or a whole global topic.
- **Keywords as folders.** Library words are kept in Finder-style folders named after their topic (grouped by global topic when there are two or more). Typed words the library knows can be sorted into their folders. Removing a whole folder needs a second press within a second ("Sure?").
- **How keywords match** (`match.js`). Whole words and their forms, never text inside another word, in English, German, French, Spanish, Portuguese (Brazil), Italian, Polish, Ukrainian and Russian. Offline, no dictionaries.
  - `war` → war, wars, war's, warring; not warm, award, software, Warsaw. `війна` → війни, війні, війною, війн. `Krieg` → Kriege, Krieges, Ukrainekrieg, Kriegsgebiet. `wojna` → wojny, wojnie, wojen. `Київ` → Києва, у Києві. `Polska` → w Polsce.
  - Accents are optional on both sides; fancy Unicode letters (𝗪𝗔𝗥), zero-width characters, Latin letters hidden in Cyrillic words (вiйна), `w4r`-style digits and stretched letters are repaired; `#UkraineWar`, `anti-war` and `l'Ukraine` are split into words.
  - A function word of the title's language never counts: "Ich war in Kyjiw" (war = was) or "Die Wahrheit über…" don't trigger `war` or `die`.
  - `crypto*` = any word starting with crypto. `"war"` (one word in quotes) = only that exact word. `-"star wars"` = exception: a hit inside it doesn't count. `/war|battle/` = regular expression, as before. Keywords with other symbols (`c++`, `#tag`) or in other scripts match as plain text.

## Install

Chrome Web Store: coming soon. Until then, load it unpacked:

| Browser | Steps |
| --- | --- |
| Chrome, Opera, Edge | `chrome://extensions` → Developer mode → **Load unpacked** → select this folder |
| Safari (macOS) | The Safari kit (`safari/`, packaged as `yt-veil-safari.zip`): run `Build-Safari.command`, then Run in Xcode, and enable it in Safari → Settings → Extensions. Turn on Develop → Allow Unsigned Extensions. See `safari/SAFARI.md`. |

Minimum versions: Chrome 111, Safari 16.4. Firefox is not supported: this build's background is a service worker, which Firefox's Manifest V3 doesn't run (it would need a separate build with an event page).

## Settings

Click the toolbar icon. Everything lives in that one compact panel (there is no separate settings page; on the first run it opens in a tab). The pause dot sits at the bottom of its sidebar, and the round "i" buttons open an explanation that stays while you point at it:

| Page | What it controls |
| --- | --- |
| Your keywords | Your words, in topic folders and loose; − to remove |
| Topics | The ready-made library: browse and add words or whole topics |
| Channels | Channel names (or links) that get flagged |
| Content Recognition | Text analysis, meaning analysis (AI) and thumbnail analysis switches, status |
| Customisation | Mode (Blur, Grey, Hide), animation speed, label and colours |
| Language | Primary language (also the window's language) and extra languages |
| Data | What is stored on this device, Delete, automatic deletion (weekly, monthly, never) |

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest (Manifest V3) |
| `semantic-exemplars.js` | Hand-written example titles per topic, used when the meaning model was trained |
| `tests/` | The keyword and topic tests (`node tests/run.js`, `node tests/topics.js`), the no-flash test (`python3 tests/flash.py`), the keyboard and screen-reader test (`python3 tests/a11y.py`) and the panel layout check (`python3 tests/fit.py`); the Python tests need Playwright with Chromium |
| `semantic.js`, `sem-tokenizer.js`, `models/veil-sem/`, `models/veil-img/`, `vendor/` | The AI models: titles (fine-tuned multilingual-e5-small, 8-bit) and thumbnails (fine-tuned MobileNetV3, float16-stored), the tokenizer and ONNX Runtime Web (with its licence and third-party notices) |
| `background.js` | Background: runs the models, thumbnail analysis (picture fingerprints, picture model, text in images where supported) |
| `content.js`, `content.css` | What runs on YouTube: matching, veil, reveal animation, overlap handling |
| `match.js` | Keyword matching engine (word forms in nine languages) |
| `shared.js` | Settings defaults and the colour and speed tables, shared by all pages |
| `popup.html`, `settings.js`, `ui.css` | The toolbar panel with all settings, styled after macOS System Settings |
| `i18n.js` | Interface text in nine languages |
| `library.js` | The topic library (global and specific topics, words per language) |
| `icons/` | Extension icons: `icon-*.png` (light theme, also the default) and `icon-dark-*.png` (dark theme), grey `off-*.png` / `off-dark-*.png` for the toolbar while Veil is paused, `icons/store-128.png` for the Chrome Web Store listing (with the margin the store asks for), plus `icons/app/` with the 1024 px macOS icon, `AppIcon.icns` and an iconset |
| `theme.js` | Applies the chosen light/dark theme to the settings panel before it is drawn |
| `safari/` | Safari kit: Xcode converter script, Apple Vision handler, instructions |
| `LICENSE`, `THIRD-PARTY-NOTICES.md`, `PRIVACY.md` | Licence (PolyForm Noncommercial 1.0.0), third-party licences and credits, privacy policy (English and German) |
| `tools/build/` | Not used at runtime: `release.sh` builds the store package and the Safari kit; `icons/` draws every icon from the V's curves (`v-curves.svg`). The models' training scripts and data are not part of this repository. |

## Known issues (open)

- Shorts tiles carry no channel name in YouTube's markup, so the channel filter can't veil Shorts (keywords and recognition still can).
- Recognition is weakest on clickbait and creator drama (style more than subject) and on videos whose meaning is only on the thumbnail (Chrome can't read text in images; Safari can, through Apple Vision).
- The Safari runtime of the two models (WebAssembly in a module background page) and the Apple Vision app were never run on a Mac here: check the Status card.
- Not looked at yet: the Shorts player (swiping through Shorts), the end screen and autoplay suggestions inside the player, playlist pages and the playlist panel beside a video, notifications, community posts, embedded players on other sites, and m.youtube.com.
- Content Recognition keeps ONNX Runtime and the models in memory, about 320 MB (measured in Chromium), while a YouTube tab is in front; the browser frees it about half a minute after you leave YouTube. Titles seen before are answered from a local cache without loading the model.
- By design, a card that has been shown unveiled stays unveiled on that page even if a slower check (a late model answer, a fingerprint learned later) would have veiled it: a veil never lands on something you have already seen. The same video on the next page is checked afresh. While the background keeps answering, cards wait for their answers (the ones on screen are asked first); if it answers nothing for 6 s, waiting cards are shown as they are.

## Maintenance note

YouTube renames its page elements from time to time. Every selector the extension depends on is in the `SEL` object at the top of `content.js`, so a layout change is usually a one-line fix. If videos stop being flagged, open the console on youtube.com and look for a `[Veil for YouTube]` warning.

## Privacy

Everything stays in your browser. See `PRIVACY.md`.

## Licence and credits

© 2026 Team WENZ. Free for personal use and other noncommercial purposes under the
[PolyForm Noncommercial License 1.0.0](LICENSE); selling it or using it in a paid product needs written
permission. Built with ONNX Runtime Web (MIT), multilingual-e5-small (MIT) and MobileNetV3 from timm
(Apache 2.0): see `THIRD-PARTY-NOTICES.md`.

"YouTube" is a trademark of Google LLC. Veil for YouTube is an independent project and is not affiliated with,
endorsed by or sponsored by YouTube or Google.
