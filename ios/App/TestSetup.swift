#if DEBUG
import SwiftUI
import UIKit
import WidgetKit

/// Test builds only; none of this is in the App Store build.
/// `-fresh` starts with nothing saved. `-demo one|two` starts with an example roster. `-lookjson <json>` sets a style. `-widgets` draws every widget.
/// `-withplus` pretends Vigilia Plus is bought. `-hash <screen>` opens a screen, `-js <code>` runs a script once it's open.
enum TestSetup {
    static var plus: Bool { ProcessInfo.processInfo.arguments.contains("-withplus") }
    /// Read by hand: UserDefaults also reads launch arguments, and would mix up options that take no value
    static func value(_ name: String) -> String? {
        let a = ProcessInfo.processInfo.arguments
        guard let i = a.firstIndex(of: "-" + name), i + 1 < a.count else { return nil }
        return a[i + 1]
    }
    static func prepare() {
        let args = ProcessInfo.processInfo.arguments, d = UserDefaults.standard
        if args.contains("-fresh") { SavedItems.shared.replaceAll([:]); d.removeObject(forKey: "plus"); BackgroundPhoto.clear() }
        if let n = value("demo") {
            var s = ["roster": demo(two: n == "two")]
            if let l = value("lookjson") { s["look"] = l }
            if let u = value("uijson") { s["ui"] = u }
            SavedItems.shared.replaceAll(s)
        }
        if args.contains("-withphoto") { _ = BackgroundPhoto.save(sky()) }
    }
    /// Invented people, and dates that follow today so the pictures always look current
    static func demo(two: Bool) -> String {
        let cal = Roster.calendar, today = cal.startOfDay(for: .now)
        func key(_ n: Int) -> String { let c = cal.dateComponents([.year, .month, .day], from: cal.date(byAdding: .day, value: n, to: today)!); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
        func type(_ id: String, _ name: String, _ label: String, _ color: String, _ start: String, _ len: Any, off: Bool = false) -> [String: Any] { ["id": id, "name": name, "label": label, "color": color, "start": start, "len": len, "off": off, "leave": off, "rules": [[String: Any]]()] }
        let cycle = ["D", "D", "A", "A", "N", "N", "off", "off", "off", "off"]
        var mine: [String: String] = [:], theirs: [String: String] = [:]
        for n in 19...26 { mine[key(n)] = "AL" }; for n in 22...30 { theirs[key(n)] = "AL" }
        mine[key(2)] = "T"
        var s: [String: Any] = [
            "v": 1, "people": [["id": "a", "name": "Alex"]] + (two ? [["id": "j", "name": "Jordan"]] : []),
            "types": [type("D", "Day", "D", "#2563c9", "07:00", 8), type("A", "Afternoon", "A", "#d9911a", "14:00", 10), type("N", "Night", "N", "#6b42b8", "21:00", 10), type("T", "Training", "T", "#0f8b8d", "08:00", 8), type("AL", "Annual Leave", "AL", "#1f8a52", "", NSNull(), off: true)],
            "patterns": ["a": [["id": "p", "start": key(-41), "slots": cycle]]], "overrides": ["a": mine],
            "notes": [key(3): "Swap with Sam, start 0800", key(8): "Dinner with Jordan"], "settings": ["weekStart": 1]
        ]
        if two { s["patterns"] = ["a": [["id": "p", "start": key(-41), "slots": cycle]], "j": [["id": "q", "start": key(-39), "slots": cycle]]]; s["overrides"] = ["a": mine, "j": theirs] }
        return String(data: try! JSONSerialization.data(withJSONObject: s), encoding: .utf8)!
    }
    private static func sky() -> UIImage {
        UIGraphicsImageRenderer(size: CGSize(width: 1200, height: 2600)).image { c in
            let g = CGGradient(colorsSpace: nil, colors: [UIColor(hex: "#1b2654")!.cgColor, UIColor(hex: "#c4577a")!.cgColor, UIColor(hex: "#f6b26b")!.cgColor] as CFArray, locations: [0, 0.6, 1])!
            c.cgContext.drawLinearGradient(g, start: .zero, end: CGPoint(x: 0, y: 2600), options: [])
        }
    }
    static func root() -> UIViewController? {
        guard ProcessInfo.processInfo.arguments.contains("-widgets") else { return nil }
        return UIHostingController(rootView: Sheet())
    }
    private struct Sheet: View {
        let entry = Moment(date: Roster.calendar.date(bySettingHour: 9, minute: 41, second: 0, of: .now) ?? .now, roster: .example)
        func box(_ f: WidgetFamily, _ w: CGFloat, _ h: CGFloat) -> some View { RosterView(entry: entry, family: f).padding(16).frame(width: w, height: h).background(.background, in: RoundedRectangle(cornerRadius: 24, style: .continuous)) }
        var body: some View {
            VStack(spacing: 14) {
                box(.systemLarge, 364, 382)
                box(.systemMedium, 364, 170)
                HStack(spacing: 24) {
                    box(.systemSmall, 170, 170)
                    VStack(spacing: 14) {
                        RosterView(entry: entry, family: .accessoryRectangular).frame(width: 160, height: 66)
                        RosterView(entry: entry, family: .accessoryCircular).frame(width: 66, height: 66)
                        RosterView(entry: entry, family: .accessoryInline).font(.footnote)
                    }.environment(\.colorScheme, .dark).foregroundStyle(.white)
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity).background(Color(white: 0.4)).ignoresSafeArea()
        }
    }
}
#endif
