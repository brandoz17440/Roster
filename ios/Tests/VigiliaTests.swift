import StoreKitTest
import XCTest
@testable import Vigilia

/// The purchase, against Apple's own test store.
@MainActor
final class ShopTests: XCTestCase {
    private var store: SKTestSession!
    override func setUp() async throws {
        store = try SKTestSession(configurationFileNamed: "Vigilia")
        store.resetToDefaultState(); store.disableDialogs = true; store.clearTransactions()
        Shop.shared.start(); await Shop.shared.refresh()
    }
    override func tearDown() async throws { store.clearTransactions(); await Shop.shared.refresh() }
    private func wait(for plus: Bool) async -> Bool {
        for _ in 0..<60 { await Shop.shared.refresh(); if Shop.shared.plus == plus { return true }; try? await Task.sleep(for: .milliseconds(250)) }
        return false
    }

    func testPriceComesFromTheStore() async { let p = await Shop.shared.price(); XCTAssertTrue(p.contains("0.99"), "price was “\(p)”") }

    func testBuyingUnlocksAndIsRemembered() async throws {
        XCTAssertFalse(Shop.shared.plus)
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "ok"); XCTAssertTrue(Shop.shared.plus)
        XCTAssertTrue(UserDefaults.standard.bool(forKey: "plus"), "should still be unlocked offline next launch")
        XCTAssertEqual(store.allTransactions().count, 1)
    }
    func testRefundLocksAgain() async throws {
        _ = await Shop.shared.buy()
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.refundTransaction(identifier: t.identifier)
        let locked = await wait(for: false)
        XCTAssertTrue(locked); XCTAssertFalse(UserDefaults.standard.bool(forKey: "plus"))
    }
    func testFailedPurchaseStaysLocked() async throws {
        try await store.setSimulatedError(.generic(.networkError(URLError(.notConnectedToInternet))), forAPI: .purchase)
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "error"); XCTAssertFalse(Shop.shared.plus)
        try await store.setSimulatedError(nil, forAPI: .purchase)
    }
    func testAskToBuyWaitsThenUnlocks() async throws {
        store.askToBuyEnabled = true
        let r = await Shop.shared.buy()
        XCTAssertEqual(r, "pending"); XCTAssertFalse(Shop.shared.plus)
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.approveAskToBuyTransaction(identifier: t.identifier)
        let unlocked = await wait(for: true); XCTAssertTrue(unlocked)
        store.askToBuyEnabled = false
    }
}

/// Dates, shifts past midnight, and reminders.
final class RosterTests: XCTestCase {
    private let r = Roster(from: "2026-12-27", who: "Alex", weekStart: 1, dark: false,
        kinds: [.init(name: "Night", label: "N", color: "#6b42b8", ink: "#ffffff", start: "21:00", minutes: 600, off: false), .init(name: "Off", label: "Off", color: "", ink: "", start: "", minutes: 0, off: true), .init(name: "Day", label: "D", color: "#2563c9", ink: "#ffffff", start: "07:00", minutes: 480, off: false)],
        days: [0, 1, 2, -1, 0, 0])
    private func at(_ s: String) -> Date { let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.calendar = Calendar(identifier: .gregorian); f.dateFormat = "yyyy-MM-dd HH:mm"; return f.date(from: s)! }

    func testDays() {
        XCTAssertEqual(r.kind(on: at("2026-12-27 00:00"))?.label, "N"); XCTAssertEqual(r.kind(on: at("2026-12-28 23:59"))?.label, "Off")
        XCTAssertEqual(r.kind(on: at("2026-12-29 12:00"))?.label, "D"); XCTAssertNil(r.kind(on: at("2026-12-30 12:00"))); XCTAssertNil(r.kind(on: at("2026-12-26 12:00"))); XCTAssertNil(r.kind(on: at("2027-01-02 12:00")))
    }
    func testNightRunsPastMidnight() {
        XCTAssertNil(r.current(at: at("2026-12-27 20:59"))); XCTAssertEqual(r.current(at: at("2026-12-27 21:00"))?.kind.label, "N")
        XCTAssertEqual(r.current(at: at("2026-12-28 06:59"))?.kind.label, "N"); XCTAssertNil(r.current(at: at("2026-12-28 07:00")))
        XCTAssertEqual(r.kinds[0].times, "2100–0700"); XCTAssertEqual(r.kinds[1].times, "")
    }
    func testNextShiftAcrossNewYear() {
        XCTAssertEqual(r.upcoming(after: at("2026-12-29 07:00"), limit: 9).map { $0.start }, [at("2026-12-31 21:00"), at("2027-01-01 21:00")])
    }
    func testReminders() {
        let p = Reminders.plans(r, lead: 120, now: at("2026-12-27 08:00"))
        XCTAssertEqual(p.count, 4); XCTAssertEqual(p[0].title, "Night at 2100"); XCTAssertEqual(p[0].at.hour, 19); XCTAssertEqual(p[0].body, "Sun 27 Dec, starts in 2 hours, until 0700.")
        XCTAssertEqual(p[1].at.day, 29); XCTAssertEqual(p[1].at.hour, 5)
        // Too late for tonight's reminder: skip it, keep the rest
        XCTAssertEqual(Reminders.plans(r, lead: 120, now: at("2026-12-27 19:30")).count, 3)
        // A day ahead lands on the day before
        XCTAssertEqual(Reminders.plans(r, lead: 1440, now: at("2026-12-27 08:00")).first?.at.day, 28)
        XCTAssertEqual([30, 60, 90, 120, 720, 1440].map(Reminders.words), ["30 minutes", "1 hour", "1½ hours", "2 hours", "12 hours", "1 day"])
    }
    func testRemindersStayUnderApplesLimitAndWarnBeforeRunningOut() {
        var long = r; long.days = Array(repeating: 2, count: 400)
        let p = Reminders.plans(long, lead: 30, now: at("2026-12-27 00:00"))
        XCTAssertLessThanOrEqual(p.count, 64); XCTAssertEqual(p.last?.id, "more"); XCTAssertEqual(Set(p.map(\.id)).count, p.count)
    }
}
