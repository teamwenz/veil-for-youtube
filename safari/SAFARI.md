# Veil for YouTube in Safari (macOS)

Needs a Mac with Xcode (free, App Store), opened once, and Safari 16.4 or newer.

1. `sudo xcode-select -s /Applications/Xcode.app`
2. Double-click `Build-Safari.command` (right-click → Open if macOS blocks it). It converts the extension, fixes the bundle IDs, adds the icon and opens Xcode.
3. In Xcode choose the **Veil for YouTube** scheme and press Run (Cmd+R). If signing complains, set your Apple ID as Team on both targets.
4. Safari → Settings → Advanced → "Show features for web developers", then Develop → **Allow Unsigned Extensions** (resets whenever Safari quits).
5. Safari → Settings → Extensions → tick **Veil for YouTube**, allow it on youtube.com, reload YouTube.

All settings are in the toolbar panel. If Xcode shows a bundle-identifier error, set the app to `com.ytveil.app` and the extension target to `com.ytveil.app.Extension`.

## Thumbnail analysis with Apple Vision

`native/SafariWebExtensionHandler.swift` is copied into the project by `Build-Safari.command`. With Content Recognition → Thumbnail analysis on, Safari asks the Veil for YouTube app to run Apple's Vision framework on each thumbnail: text on the picture (Ukrainian and Russian need macOS 13 or newer), what is in it (Apple's image labels) and faces. It runs on your Mac and needs no download. Keep the Veil for YouTube app installed (it doesn't have to be open).

If Xcode reports a Swift error in that file, tell me the message; to build without it, delete the copy step from `Build-Safari.command` and the extension falls back to picture matching only.
