//
//  SafariWebExtensionHandler.swift — Veil for YouTube
//
//  Content Recognition → Thumbnail analysis, Safari part. The extension's background worker sends a
//  thumbnail (JPEG bytes, base64) with browser.runtime.sendNativeMessage; this handler runs Apple's
//  Vision framework on it and answers with
//    { ok: true, text: "words on the picture", labels: [[identifier, confidence], …], faces: n }
//  Everything happens on this Mac. No network, no model download: Vision ships with macOS.
//

import SafariServices
import Vision
import ImageIO
import os.log

class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {

    func beginRequest(with context: NSExtensionContext) {
        let request = context.inputItems.first as? NSExtensionItem
        let message: Any?
        if #available(iOS 15.0, macOS 11.0, *) {
            message = request?.userInfo?[SFExtensionMessageKey]
        } else {
            message = request?.userInfo?["message"]
        }

        var reply: [String: Any] = ["ok": false]
        if let msg = message as? [String: Any],
           msg["type"] as? String == "vision",
           let b64 = msg["image"] as? String,
           let data = Data(base64Encoded: b64) {
            if #available(macOS 10.15, *) { reply = VeilVision.analyse(data) }
        } else if let msg = message as? [String: Any], msg["type"] as? String == "ping" {
            reply = ["ok": true, "vision": true]
        }

        let response = NSExtensionItem()
        if #available(iOS 15.0, macOS 11.0, *) {
            response.userInfo = [SFExtensionMessageKey: reply]
        } else {
            response.userInfo = ["message": reply]
        }
        context.completeRequest(returningItems: [response], completionHandler: nil)
    }
}

@available(macOS 10.15, *)
enum VeilVision {
    /// Languages Veil filters in; Vision uses those this macOS version can read (Cyrillic from macOS 13).
    static let wanted = ["en-US", "de-DE", "fr-FR", "es-ES", "pt-BR", "it-IT", "pl-PL", "uk-UA", "ru-RU"]

    static func analyse(_ data: Data) -> [String: Any] {
        guard let source = CGImageSourceCreateWithData(data as CFData, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
            return ["ok": false, "error": "image"]
        }
        let handler = VNImageRequestHandler(cgImage: image, options: [:])

        // 1. Text on the thumbnail (big captions: "WAR IS COMING", "ВІЙНА").
        let text = VNRecognizeTextRequest()
        text.recognitionLevel = .accurate
        text.usesLanguageCorrection = true
        text.minimumTextHeight = 0.05 // thumbnail captions are large; skip tiny noise
        if #available(macOS 13.0, *) {
            text.revision = VNRecognizeTextRequestRevision3
            text.automaticallyDetectsLanguage = true
        }
        if #available(macOS 12.0, *), let supported = try? text.supportedRecognitionLanguages() {
            let use = wanted.filter { supported.contains($0) }
            if !use.isEmpty { text.recognitionLanguages = use }
        }

        // 2. What is in the picture (Apple's ~1,300-label image taxonomy).
        let classify = VNClassifyImageRequest()

        // 3. Faces (clickbait shots are usually one big face).
        let faces = VNDetectFaceRectanglesRequest()

        do {
            try handler.perform([text, classify, faces])
        } catch {
            os_log("Veil for YouTube Vision failed: %{public}@", type: .error, String(describing: error))
            return ["ok": false, "error": "vision"]
        }

        let lines: [String] = (text.results ?? []).compactMap { $0.topCandidates(1).first?.string }
        let labels: [[Any]] = (classify.results ?? [])
            .filter { $0.confidence >= 0.2 }
            .sorted { $0.confidence > $1.confidence }
            .prefix(25)
            .map { [$0.identifier, Double($0.confidence)] }
        let faceCount = faces.results?.count ?? 0

        return ["ok": true, "text": lines.joined(separator: " · "), "labels": labels, "faces": faceCount]
    }
}
