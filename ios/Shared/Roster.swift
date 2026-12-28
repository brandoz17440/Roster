import Foundation

/// The next 400 days of the phone owner's roster, worked out by the page and read by the widgets and reminders.
struct Roster: Codable, Equatable {
    struct Kind: Codable, Equatable {
        var name, label, color, ink, start: String
        var minutes: Int
        var off: Bool
    }
    var from, who: String
    var weekStart: Int
    var dark: Bool
    var kinds: [Kind]
    var days: [Int]          // an index into kinds, or -1 for no roster

    static let group = "group.io.github.brandoz17440.vigilia"
    static var file: URL? { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?.appendingPathComponent("roster.json") }
    static func load() -> Roster? { file.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Roster.self, from: $0) } }

    static var calendar: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = .current; return c }

    private var firstDay: Date? {
        let p = from.split(separator: "-").compactMap { Int($0) }
        return p.count == 3 ? Self.calendar.date(from: DateComponents(year: p[0], month: p[1], day: p[2])) : nil
    }
    func kind(on date: Date) -> Kind? {
        guard let first = firstDay, let n = Self.calendar.dateComponents([.day], from: first, to: Self.calendar.startOfDay(for: date)).day, days.indices.contains(n), kinds.indices.contains(days[n]) else { return nil }
        return kinds[days[n]]
    }

    struct Shift: Equatable { var day: Date; var kind: Kind; var start: Date; var end: Date? }

    /// A clock time on a day, counting past midnight into the next day. Uses the clock on the wall, as the calendar does.
    private func clock(_ minutes: Int, on day: Date) -> Date? {
        let c = Self.calendar
        guard let d = c.date(byAdding: .day, value: minutes / 1440, to: day) else { return nil }
        return c.date(bySettingHour: minutes % 1440 / 60, minute: minutes % 60, second: 0, of: d)
    }
    func shift(on date: Date) -> Shift? {
        let day = Self.calendar.startOfDay(for: date)
        guard let k = kind(on: day), !k.off else { return nil }
        let p = k.start.split(separator: ":").compactMap { Int($0) }
        guard p.count == 2, let s = clock(p[0] * 60 + p[1], on: day) else { return nil }
        return Shift(day: day, kind: k, start: s, end: k.minutes > 0 ? clock(p[0] * 60 + p[1] + k.minutes, on: day) : nil)
    }
    /// The shift under way at a moment, if there is one. Looks back a day for shifts that run past midnight.
    func current(at now: Date) -> Shift? {
        for back in [0, 1] {
            if let d = Self.calendar.date(byAdding: .day, value: -back, to: now), let s = shift(on: d), let e = s.end, s.start <= now, now < e { return s }
        }
        return nil
    }
    func upcoming(after now: Date, limit: Int) -> [Shift] {
        var out: [Shift] = []
        for n in 0..<days.count {
            guard out.count < limit, let d = Self.calendar.date(byAdding: .day, value: n, to: now) else { break }
            if let s = shift(on: d), s.start > now { out.append(s) }
        }
        return out
    }
}
extension Roster.Kind {
    /// "2100–0700", "2100" or nothing
    var times: String {
        guard start.count == 5 else { return "" }
        let s = start.replacingOccurrences(of: ":", with: "")
        guard minutes > 0, let h = Int(start.prefix(2)), let m = Int(start.suffix(2)) else { return s }
        let e = (h * 60 + m + minutes) % 1440
        return s + "–" + String(format: "%02d%02d", e / 60, e % 60)
    }
    var starts: String { start.replacingOccurrences(of: ":", with: "") }
}
