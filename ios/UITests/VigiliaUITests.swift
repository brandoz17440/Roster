import StoreKitTest
import XCTest

/// Uses the app the way a person would, and photographs it. Pictures land in /tmp/vigilia.
final class VigiliaUITests: XCTestCase {
    private var app: XCUIApplication!
    private var store: SKTestSession!
    override func setUpWithError() throws {
        continueAfterFailure = false
        try? FileManager.default.createDirectory(atPath: "/tmp/vigilia", withIntermediateDirectories: true)
        store = try SKTestSession(configurationFileNamed: "Vigilia")
        store.resetToDefaultState(); store.disableDialogs = true; store.clearTransactions()
        app = XCUIApplication()
    }
    override func tearDown() { if let r = testRun, r.failureCount > 0 { let n = name.filter(\.isLetter); shot("fail-\(n)"); try? app.debugDescription.write(toFile: "/tmp/vigilia/fail-\(n).txt", atomically: true, encoding: .utf8) }; store.clearTransactions() }
    private func start(_ args: String...) { app.launchArguments = args; app.launch(); XCTAssertTrue(button("Picture").waitForExistence(timeout: 40), "the page didn’t load"); sleep(1) }
    private func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/vigilia/\(n).png")) }
    private func button(_ t: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }
    private func tap(_ t: String, _ line: UInt = #line) { let b = button(t); XCTAssertTrue(b.waitForExistence(timeout: 12), "no “\(t)” button", line: line); b.tap() }
    private func tab(_ t: String, _ line: UInt = #line) { let l = app.webViews.links[t].firstMatch; XCTAssertTrue(l.waitForExistence(timeout: 12), "no “\(t)” tab", line: line); l.tap(); sleep(1) }
    private func sees(_ t: String, _ s: TimeInterval = 12) -> Bool { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "(elementType == %d OR elementType == %d) AND label CONTAINS[c] %@", XCUIElement.ElementType.staticText.rawValue, XCUIElement.ElementType.button.rawValue, t)).firstMatch.waitForExistence(timeout: s) }

    func test1SettingUpFromNothing() {
        start("-fresh"); shot("first-run")
        tap("Add name")
        let name = app.webViews.textFields["Name"].firstMatch; XCTAssertTrue(name.waitForExistence(timeout: 12), "Add name didn’t open");  name.tap(); sleep(1)
        name.typeText("Sam"); shot("keyboard-name")
        XCTAssertTrue(name.isHittable, "the name box is hidden by the keyboard")
        if app.toolbars.buttons["Done"].exists { app.toolbars.buttons["Done"].tap() }
        tap("Save"); sleep(1)
        tap("Add type"); let t = app.webViews.textFields["Name"].firstMatch; XCTAssertTrue(t.waitForExistence(timeout: 8)); t.tap(); t.typeText("Night"); shot("keyboard-type")
        if app.toolbars.buttons["Done"].exists { app.toolbars.buttons["Done"].tap() }
        tap("Save"); sleep(1); shot("after-type")
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); tab("Setup")
        XCTAssertTrue(sees("Sam")); XCTAssertTrue(sees("Night"), "what you enter should still be there after a restart"); shot("after-restart")
    }

    func test2BuyingPlus() throws {
        start("-fresh", "-demo", "one"); shot("free-calendar")
        tab("Compare"); shot("free-compare")
        tap("Unlock with Vigilia Plus"); XCTAssertTrue(button("Unlock for").waitForExistence(timeout: 25), "no price from the store"); sleep(1); shot("paywall")
        XCTAssertTrue(button("Unlock for").label.contains("0.99"))
        button("Unlock for").tap()
        XCTAssertTrue(button("Add person").waitForExistence(timeout: 25), "Compare should unlock by itself once paid"); sleep(2); shot("bought")
        XCTAssertFalse(button("Restore purchase").exists, "the purchase screen should close"); XCTAssertFalse(button("Unlock with Vigilia Plus").exists)
        app.terminate(); app.launchArguments = []; app.launch(); sleep(3); tab("Setup"); XCTAssertTrue(button("Add person").waitForExistence(timeout: 10), "should stay unlocked after a restart")
        let t = try XCTUnwrap(store.allTransactions().first); try store.refundTransaction(identifier: t.identifier)
        app.terminate(); app.launch(); sleep(4); tab("Setup"); XCTAssertTrue(button("Add someone else").waitForExistence(timeout: 15), "a refund should lock it again")
    }

    func test3SharingAPicture() {
        start("-fresh", "-demo", "one"); tap("Picture"); sleep(2); shot("picture"); tap("Share picture")
        XCTAssertTrue(app.otherElements["ActivityListView"].waitForExistence(timeout: 20) || app.navigationBars["UIActivityContentView"].waitForExistence(timeout: 5), "the share sheet didn’t open"); sleep(2); shot("picture-share")
    }

    func test4EditingANoteWithTheKeyboard() {
        start("-fresh", "-demo", "one")
        let note = button("Edit note"); XCTAssertTrue(note.waitForExistence(timeout: 10)); note.tap(); sleep(2); shot("keyboard-note")
        let box = app.webViews.textViews["Note"].firstMatch; XCTAssertTrue(box.exists && box.isHittable); XCTAssertTrue(button("Save").isHittable, "Save is hidden by the keyboard")
        box.typeText(" ok"); button("Save").tap(); XCTAssertTrue(sees("start 0800 ok"), "the edited note should be in the list")
    }

    func test5Reminders() {
        start("-fresh", "-demo", "one"); tab("Setup")
        let s = app.webViews.switches["Shift reminders"].firstMatch; XCTAssertTrue(s.waitForExistence(timeout: 10))
        for _ in 0..<6 where !s.isHittable { app.swipeUp() }
        s.tap()
        let allow = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Allow"]; if allow.waitForExistence(timeout: 10) { allow.tap() }
        XCTAssertTrue(sees("Remind me before each shift")); shot("reminders")
    }
}
