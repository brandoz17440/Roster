import Foundation
import WebKit

/// Answers vigilia://app/… from the "web" folder inside the app, plus the one photo the person chose.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "woff2": "font/woff2", "png": "image/png", "jpg": "image/jpeg"]
    private var live = Set<ObjectIdentifier>()   // main thread only

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let id = ObjectIdentifier(task as AnyObject)
        live.insert(id)
        let url = task.request.url!, root = root
        DispatchQueue.global(qos: .userInitiated).async {
            let file = url.path == "/photo.jpg" ? BackgroundPhoto.file : root.appendingPathComponent(url.path).standardizedFileURL
            let data = file == BackgroundPhoto.file || file.path.hasPrefix(root.path + "/") ? try? Data(contentsOf: file) : nil
            DispatchQueue.main.async {
                guard self.live.remove(id) != nil else { return }
                let head = ["Content-Type": self.types[file.pathExtension] ?? "application/octet-stream", "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-cache"]
                task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
                task.didReceive(data ?? Data())
                task.didFinish()
            }
        }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) { live.remove(ObjectIdentifier(task as AnyObject)) }
}
