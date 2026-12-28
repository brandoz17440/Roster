import SwiftUI
import WidgetKit

struct Schedule: TimelineProvider {
    func placeholder(in context: Context) -> Moment { Moment(date: .now, roster: .example) }
    func getSnapshot(in context: Context, completion: @escaping (Moment) -> Void) {
        let r = Roster.load()
        completion(Moment(date: .now, roster: context.isPreview && r?.who.isEmpty != false ? .example : r))
    }
    /// Redraws at each midnight, and whenever a shift starts or ends.
    func getTimeline(in context: Context, completion: @escaping (Timeline<Moment>) -> Void) {
        let r = Roster.load(), now = Date.now, cal = Roster.calendar, midnight = cal.startOfDay(for: now)
        var times: Set<Date> = [now]
        for n in 1...7 { if let d = cal.date(byAdding: .day, value: n, to: midnight) { times.insert(d) } }
        let horizon = cal.date(byAdding: .day, value: 7, to: now) ?? now
        if let r {
            for s in [r.current(at: now)].compactMap({ $0 }) + r.upcoming(after: now, limit: 8) {
                for t in [s.start, s.end].compactMap({ $0 }) where t > now && t < horizon { times.insert(t) }
            }
        }
        completion(Timeline(entries: times.sorted().map { Moment(date: $0, roster: r) }, policy: .atEnd))
    }
}

struct RosterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Roster", provider: Schedule()) { Entry(entry: $0) }
            .configurationDisplayName("Your roster")
            .description("Today’s shift, the week ahead, or the whole month.")
            .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
    private struct Entry: View {
        @Environment(\.widgetFamily) private var family
        let entry: Moment
        var body: some View { RosterView(entry: entry, family: family).containerBackground(.background, for: .widget) }
    }
}

@main
struct VigiliaWidgets: WidgetBundle { var body: some Widget { RosterWidget() } }
