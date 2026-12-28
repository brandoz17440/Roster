import Foundation

extension Roster {
    /// Shown in the widget gallery before there's a roster: two days, two afternoons, two nights, four off.
    static var example: Roster {
        func k(_ n: String, _ l: String, _ c: String, _ i: String, _ s: String, _ m: Int) -> Kind { Kind(name: n, label: l, color: c, ink: i, start: s, minutes: m, off: s.isEmpty) }
        let c = calendar.dateComponents([.year, .month, .day], from: calendar.date(byAdding: .day, value: -40, to: .now) ?? .now)
        return Roster(from: String(format: "%04d-%02d-%02d", c.year ?? 2027, c.month ?? 1, c.day ?? 1), who: "Alex", weekStart: 1, dark: false,
                      kinds: [k("Day", "D", "#2563c9", "#ffffff", "07:00", 480), k("Afternoon", "A", "#d9911a", "#111418", "14:00", 600), k("Night", "N", "#6b42b8", "#ffffff", "21:00", 600), k("Off", "Off", "", "", "", 0)],
                      days: (0..<120).map { [0, 0, 1, 1, 2, 2, 3, 3, 3, 3][$0 % 10] })
    }
}
