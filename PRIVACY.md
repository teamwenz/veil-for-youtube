# Privacy policy: Veil for YouTube

Effective 20 December 2026 · [Deutsch](#datenschutzerklärung-veil-for-youtube) below

**Short version:** Veil for YouTube collects no personal data. Everything it analyses stays on your device, and
Team WENZ never receives anything from it.

## What the extension reads, and why

On `www.youtube.com` only, it reads the titles, channel names, short descriptions and thumbnails of the videos
on the page, to decide which ones match your filters. This is "website content" in the Chrome Web Store's
terms. It is processed in your browser and is never sent to Team WENZ or anyone else.

## What it stores, on your device only

- Your settings (keywords, channels, topics, languages, appearance) in the browser's extension storage
  (`storage.local`, not synced to other devices).
- Caches that make pages appear faster, in the extension's IndexedDB: thumbnail fingerprints and the picture
  model's results, by video ID (deleted after a week), and the meaning model's results, by video title (the
  cache starts over after 20,000 titles).
- Fingerprints of up to 500 thumbnails the extension has veiled, with the video ID and the reason shown on the
  veil, which the thumbnail analysis learns from (`storage.local`).
- Because these caches are keyed by video ID or title, together they amount to a list of videos that appeared
  on your YouTube pages. That list never leaves your device. Uninstalling the extension deletes all of it.
- In private (incognito) windows, if you allow the extension there, nothing is written to these caches.
- You can see these data and delete them any time on the extension's Data page. They are also deleted
  automatically every month, or every week or never, as you choose there. Your settings are never deleted.

## Network

- The extension contacts only YouTube's own servers, and only for features you switch on: thumbnails from
  `i.ytimg.com` (thumbnail analysis), and a channel page or YouTube's oEmbed endpoint when you paste a channel
  link into Channels. These requests go from your browser to Google, as when you watch YouTube, and Google's
  privacy policy applies to them.
- No analytics, ads, tracking, third-party services or remote code. The AI models ship inside the extension and
  run locally (WebAssembly).
- **Safari:** with thumbnail analysis on, thumbnails are passed to the Veil for YouTube app on the same Mac
  (native messaging) for Apple's on-device Vision framework. Nothing leaves the Mac.

## AI models

Both models were trained before release, on public datasets and publicly visible YouTube titles and
thumbnails. Nothing from your browsing is ever used for training.

## Permissions

`storage`; `alarms` (only to end a timed pause on time); access to `www.youtube.com` and `i.ytimg.com`; in
Safari also `nativeMessaging` (the Veil for YouTube app).

## Changes and contact

If this policy changes, the new version is published here with a new date. Contact: Team WENZ,
sunovladius@gmail.com.

Veil for YouTube is an independent project by Team WENZ. It is not affiliated with, endorsed by or sponsored by
YouTube or Google. "YouTube" is a trademark of Google LLC.

---

# Datenschutzerklärung: Veil for YouTube

Stand: 20. Dezember 2026

**Kurzfassung:** Veil for YouTube erhebt keine personenbezogenen Daten. Alles, was die Erweiterung auswertet,
bleibt auf deinem Gerät; Team WENZ erhält daraus keinerlei Daten.

## Was die Erweiterung liest und wozu

Nur auf `www.youtube.com` liest sie Titel, Kanalnamen, Kurzbeschreibungen und Vorschaubilder der angezeigten
Videos, um zu entscheiden, welche zu deinen Filtern passen. Das geschieht in deinem Browser; nichts davon wird
an Team WENZ oder Dritte übertragen.

## Was gespeichert wird, nur auf deinem Gerät

- Deine Einstellungen (Stichwörter, Kanäle, Themen, Sprachen, Darstellung) im Erweiterungsspeicher des Browsers
  (`storage.local`, keine Synchronisierung).
- Zwischenspeicher, damit Seiten schneller erscheinen, in der IndexedDB der Erweiterung: Bild-Fingerabdrücke und
  Ergebnisse des Bildmodells, nach Video-ID (nach einer Woche gelöscht), und Ergebnisse des Bedeutungsmodells,
  nach Videotitel (der Speicher beginnt nach 20.000 Titeln von vorn).
- Fingerabdrücke von bis zu 500 Vorschaubildern, die die Erweiterung verhüllt hat, mit Video-ID und dem auf der
  Hülle angezeigten Grund, aus denen die Vorschaubild-Analyse lernt (`storage.local`).
- Da diese Zwischenspeicher nach Video-ID oder Titel geordnet sind, ergeben sie zusammen eine Liste der Videos,
  die auf deinen YouTube-Seiten erschienen sind. Diese Liste verlässt dein Gerät nie. Beim Deinstallieren der
  Erweiterung wird alles gelöscht.
- In privaten Fenstern (Inkognito), falls du die Erweiterung dort erlaubst, wird nichts in diese Speicher
  geschrieben.
- Auf der Seite „Daten“ der Erweiterung kannst du diese Daten jederzeit sehen und löschen. Außerdem werden sie
  automatisch jeden Monat gelöscht, oder jede Woche oder nie, wie du es dort wählst. Deine Einstellungen werden
  nie gelöscht.

## Netzwerk

- Die Erweiterung kontaktiert nur YouTubes eigene Server und nur für Funktionen, die du einschaltest:
  Vorschaubilder von `i.ytimg.com` (Vorschaubild-Analyse) sowie eine Kanalseite oder YouTubes
  oEmbed-Schnittstelle, wenn du unter „Kanäle“ einen Kanallink einfügst. Diese Anfragen gehen von deinem Browser
  an Google, wie beim normalen Ansehen von YouTube; dafür gilt Googles Datenschutzerklärung.
- Keine Analyse-Tools, keine Werbung, kein Tracking, keine Drittdienste, kein nachgeladener Code. Die KI-Modelle
  sind Teil der Erweiterung und laufen lokal.
- **Safari:** Bei eingeschalteter Vorschaubild-Analyse werden Vorschaubilder an die App Veil for YouTube auf
  demselben Mac übergeben (Native Messaging), für Apples Vision-Framework auf dem Gerät. Nichts verlässt den Mac.

## KI-Modelle

Beide Modelle wurden vor der Veröffentlichung trainiert, mit öffentlichen Datensätzen sowie öffentlich
sichtbaren YouTube-Titeln und -Vorschaubildern. Daten aus deiner Nutzung werden nie zum Training verwendet.

## Berechtigungen

`storage`; `alarms` (nur, um eine Pause mit Ende pünktlich zu beenden); Zugriff auf `www.youtube.com` und
`i.ytimg.com`; in Safari zusätzlich `nativeMessaging` (die App Veil for YouTube).

## Änderungen und Kontakt

Ändert sich diese Erklärung, wird die neue Fassung hier mit neuem Datum veröffentlicht. Kontakt:
Team WENZ, sunovladius@gmail.com.

Veil for YouTube ist ein unabhängiges Projekt von Team WENZ und steht in keiner Verbindung zu YouTube oder
Google. „YouTube“ ist eine Marke der Google LLC.
