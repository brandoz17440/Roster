import Foundation

/// Everything the page saves: the rosters, notes and settings. One file that iOS won't clear and that iCloud Backup includes.
final class SavedItems {
    static let shared = SavedItems()
    static let folder: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }()
    private let file = SavedItems.folder.appendingPathComponent("saved.json")
    private let allowed: Set<String> = ["roster", "ui", "look"]
    private(set) var items: [String: String]
    private var pending: DispatchWorkItem?

    private init() {
        if let d = try? Data(contentsOf: file) {
            if let kept = try? JSONDecoder().decode([String: String].self, from: d) { items = kept; return }
            // Never write over a file that can't be read: set it aside first
            try? FileManager.default.moveItem(at: file, to: SavedItems.folder.appendingPathComponent("saved-unreadable-\(Int(Date().timeIntervalSince1970)).json"))
        }
        items = [:]
    }
    func set(_ key: String, _ value: String) {
        guard allowed.contains(key), items[key] != value else { return }
        items[key] = value
        pending?.cancel()
        let w = DispatchWorkItem { [weak self] in self?.flush() }
        pending = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.2, execute: w)
    }
    func flush() {
        guard pending != nil else { return }
        pending?.cancel(); pending = nil
        try? JSONEncoder().encode(items).write(to: file, options: .atomic)
    }
    #if DEBUG
    func replaceAll(_ new: [String: String]) { items = new; try? JSONEncoder().encode(items).write(to: file, options: .atomic) }
    #endif
}
