import UserNotifications

/// A notification before each shift. iOS holds at most 64 at a time, so this plans the next 60 and tops them up each time the app opens.
enum Reminders {
    static let most = 60

    static func allow() async -> Bool { (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false }
    static func allowed() async -> Bool { await UNUserNotificationCenter.current().notificationSettings().authorizationStatus != .denied }

    struct Plan: Equatable { var id, title, body: String; var at: DateComponents }

    static func plans(_ roster: Roster, lead: Int, now: Date = .now) -> [Plan] {
        let cal = Roster.calendar, fields: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute]
        let day = DateFormatter(); day.locale = Locale(identifier: "en_AU"); day.dateFormat = "EEE d MMM"
        var out: [Plan] = [], last: Date?
        for s in roster.upcoming(after: now, limit: most) {
            guard let at = cal.date(byAdding: .minute, value: -lead, to: s.start), at > now else { continue }
            let until = s.kind.minutes > 0 ? ", until \(s.kind.times.suffix(4))" : ""
            out.append(Plan(id: "shift-\(day.string(from: s.day))", title: "\(s.kind.name) at \(s.kind.starts)", body: "\(day.string(from: s.start)), starts in \(words(lead))\(until).", at: cal.dateComponents(fields, from: at)))
            last = at
        }
        // The last one asks the person to open the app, or the reminders would stop without a word
        if out.count >= most - 1, let l = last, let at = cal.date(byAdding: .minute, value: 1, to: l) {
            out.append(Plan(id: "more", title: "Keep your reminders going", body: "Open Vigilia to set reminders for your next shifts.", at: cal.dateComponents(fields, from: at)))
        }
        return out
    }
    static func words(_ m: Int) -> String {
        switch m {
        case 60: return "1 hour"
        case 90: return "1½ hours"
        case 1440: return "1 day"
        case let x where x < 60: return "\(x) minutes"
        default: return "\(m / 60) hours"
        }
    }
    static func apply(_ roster: Roster?, on: Bool, lead: Int) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        guard on, let roster else { return }
        for p in plans(roster, lead: lead) {
            let c = UNMutableNotificationContent(); c.title = p.title; c.body = p.body; c.sound = .default
            center.add(UNNotificationRequest(identifier: p.id, content: c, trigger: UNCalendarNotificationTrigger(dateMatching: p.at, repeats: false)))
        }
    }
}
