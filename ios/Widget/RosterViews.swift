import SwiftUI
import WidgetKit

struct Moment: TimelineEntry { let date: Date; let roster: Roster? }

extension Color {
    init(css: String) {
        let v = Int(css.dropFirst(), radix: 16) ?? 0
        self.init(.sRGB, red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

/// A shift in its own colour, or an outline for a day off. When the Home Screen is tinted, colour gives way to a light fill so the words stay readable.
private struct Tile: ViewModifier {
    @Environment(\.widgetRenderingMode) private var mode
    let kind: Roster.Kind?
    var radius: CGFloat = 8
    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        if let k = kind, !k.color.isEmpty {
            if mode == .fullColor { content.foregroundStyle(Color(css: k.ink)).background(Color(css: k.color), in: shape) }
            else { content.foregroundStyle(.primary).background(.primary.opacity(0.22), in: shape) }
        } else { content.foregroundStyle(.secondary).overlay(shape.strokeBorder(.secondary.opacity(0.35), lineWidth: 1)) }
    }
}

struct RosterView: View {
    let entry: Moment
    let family: WidgetFamily
    private var cal: Calendar { Roster.calendar }

    var body: some View {
        if let r = entry.roster, !r.who.isEmpty, r.days.contains(where: { $0 >= 0 }) {
            switch family {
            case .systemMedium: week(r)
            case .systemLarge: month(r)
            case .accessoryRectangular: lockWide(r)
            case .accessoryCircular: lockRound(r)
            case .accessoryInline: Text(headline(r))
            default: today(r)
            }
        } else if family == .accessoryInline { Text("Set up Vigilia") }
        else {
            VStack(spacing: 4) {
                Text("Vigilia").font(.headline)
                if family != .accessoryCircular { Text("Open the app to set up your roster.").font(.caption).foregroundStyle(.secondary).multilineTextAlignment(.center) }
            }
        }
    }

    private func dayName(_ d: Date) -> String {
        if cal.isDate(d, inSameDayAs: entry.date) { return "Today" }
        if let t = cal.date(byAdding: .day, value: 1, to: entry.date), cal.isDate(d, inSameDayAs: t) { return "Tomorrow" }
        return d.formatted(.dateTime.weekday(.abbreviated).day())
    }
    private func next(_ r: Roster) -> Roster.Shift? { r.upcoming(after: entry.date, limit: 1).first }
    /// One line for the Lock Screen: what's on now, or what's next
    private func headline(_ r: Roster) -> String {
        if let c = r.current(at: entry.date) { return "\(c.kind.name) until \(c.kind.times.suffix(4))" }
        if let n = next(r) { return "\(n.kind.name) \(n.kind.starts) \(dayName(n.day).lowercased() == "today" ? "today" : dayName(n.day))" }
        return r.kind(on: entry.date)?.name ?? "No roster"
    }

    // MARK: small

    private func today(_ r: Roster) -> some View {
        let k = r.kind(on: entry.date), now = r.current(at: entry.date), n = next(r)
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(entry.date.formatted(.dateTime.weekday(.wide))).fontWeight(.semibold)
                Spacer(minLength: 4)
                Text(entry.date.formatted(.dateTime.day().month(.abbreviated))).foregroundStyle(.secondary)
            }.font(.caption).lineLimit(1).minimumScaleFactor(0.8)
            VStack(alignment: .leading, spacing: 1) {
                Text(k?.name ?? "No roster").font(.title2.weight(.bold)).lineLimit(1).minimumScaleFactor(0.5)
                if let t = k?.times, !t.isEmpty { Text(t).font(.subheadline.weight(.medium)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7) }
            }
            .padding(.horizontal, 12).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
            .modifier(Tile(kind: k, radius: 14))
            Group {
                if let c = now, let e = c.end { Text("On until \(e.formatted(.dateTime.hour(.twoDigits(amPM: .omitted)).minute()))") }
                else if let n { Text("\(cal.isDate(n.day, inSameDayAs: entry.date) ? "Starts" : dayName(n.day) + " " + n.kind.name) \(n.kind.starts)") }
                else { Text(" ") }
            }.font(.caption.weight(.medium)).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
        }
    }

    // MARK: medium

    private func week(_ r: Roster) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text(headline(r)).font(.headline).lineLimit(1).minimumScaleFactor(0.7)
                Spacer()
                Text(r.who).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
            HStack(spacing: 5) {
                ForEach(0..<7, id: \.self) { i in
                    let d = cal.date(byAdding: .day, value: i, to: entry.date) ?? entry.date, k = r.kind(on: d)
                    VStack(spacing: 5) {
                        Text(d.formatted(.dateTime.weekday(.abbreviated))).font(.system(size: 11, weight: .semibold)).foregroundStyle(i == 0 ? .primary : .secondary)
                        VStack(spacing: 2) {
                            Text(d.formatted(.dateTime.day())).font(.system(size: 11, weight: .semibold)).opacity(0.85)
                            Text(k?.label ?? "").font(.system(size: 19, weight: .bold)).lineLimit(1).minimumScaleFactor(0.45)
                            Text(k?.starts ?? " ").font(.system(size: 10, weight: .medium)).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7).opacity(0.85)
                        }
                        .padding(.horizontal, 2).frame(maxWidth: .infinity, maxHeight: .infinity)
                        .modifier(Tile(kind: k, radius: 9))
                    }
                }
            }
        }
    }

    // MARK: large

    private func month(_ r: Roster) -> some View {
        let first = cal.date(from: cal.dateComponents([.year, .month], from: entry.date)) ?? entry.date
        let count = cal.range(of: .day, in: .month, for: first)?.count ?? 30
        let lead = (cal.component(.weekday, from: first) - 1 - r.weekStart + 7) % 7, rows = (lead + count + 6) / 7
        let names = ["S", "M", "T", "W", "T", "F", "S"]
        return VStack(spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                Text(first.formatted(.dateTime.month(.wide).year())).font(.title3.weight(.bold))
                Spacer()
                Text(headline(r)).font(.caption).foregroundStyle(.secondary).lineLimit(1).minimumScaleFactor(0.7)
            }
            HStack(spacing: 4) { ForEach(0..<7, id: \.self) { i in Text(names[(r.weekStart + i) % 7]).font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary).frame(maxWidth: .infinity) } }
            VStack(spacing: 4) {
                ForEach(0..<rows, id: \.self) { w in
                    HStack(spacing: 4) {
                        ForEach(0..<7, id: \.self) { i in
                            let n = w * 7 + i - lead
                            if n >= 0, n < count, let d = cal.date(byAdding: .day, value: n, to: first) {
                                let k = r.kind(on: d), now = cal.isDate(d, inSameDayAs: entry.date)
                                VStack(spacing: 0) {
                                    Text("\(n + 1)").font(.system(size: 10, weight: .semibold)).opacity(0.85)
                                    Text(k?.label ?? "").font(.system(size: 15, weight: .bold)).lineLimit(1).minimumScaleFactor(0.45)
                                }
                                .padding(.horizontal, 2).frame(maxWidth: .infinity, maxHeight: .infinity)
                                .modifier(Tile(kind: k, radius: 7))
                                .overlay { if now { RoundedRectangle(cornerRadius: 9, style: .continuous).strokeBorder(.primary, lineWidth: 2).padding(-2) } }
                            } else { Color.clear.frame(maxWidth: .infinity, maxHeight: .infinity) }
                        }
                    }
                }
            }
        }
    }

    // MARK: Lock Screen

    private func lockWide(_ r: Roster) -> some View {
        let c = r.current(at: entry.date), n = next(r)
        return VStack(alignment: .leading, spacing: 1) {
            Text(c != nil ? "On now" : n.map { "Next shift · " + dayName($0.day) } ?? "Vigilia").font(.caption2.weight(.semibold)).foregroundStyle(.secondary)
            Text((c ?? n)?.kind.name ?? "No shifts ahead").font(.headline).lineLimit(1).minimumScaleFactor(0.7).widgetAccentable()
            Text((c ?? n)?.kind.times ?? "").font(.subheadline).monospacedDigit().lineLimit(1)
        }.frame(maxWidth: .infinity, alignment: .leading)
    }
    private func lockRound(_ r: Roster) -> some View {
        let k = r.kind(on: entry.date)
        return ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: -1) {
                Text(k?.label ?? "–").font(.system(size: 20, weight: .bold)).lineLimit(1).minimumScaleFactor(0.5).widgetAccentable()
                if let s = k?.starts, !s.isEmpty { Text(s).font(.system(size: 11, weight: .medium)).monospacedDigit() }
            }.padding(4)
        }
    }
}
