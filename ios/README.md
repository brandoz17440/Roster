# Vigilia, the iPhone app

A shift roster calendar. Free, with one purchase: Vigilia Plus.

| Free | Vigilia Plus, A$0.99 once |
| --- | --- |
| Calendar, patterns, shift types, notes, leave list | Add other people and compare rosters |
| Shift reminders | Compare leave |
| Home Screen and Lock Screen widgets | Send a roster to someone, back up and restore |
| Roster pictures: week, month, 3, 6 or 12 months | Themes, photo background, calendar styles, fonts, app icons |

You need no Mac. GitHub builds, signs and uploads the app.

## Your steps

**Before you sell**

1. Get any approval your employer needs for an outside business, in writing.
2. Get an ABN and register it for GST. Apple requires both from Australian developers who sell.

**In your Apple Developer account**, https://developer.apple.com/account

3. Under Identifiers, press + and choose **App Groups**. Register `group.io.github.brandoz17440.vigilia`.
4. Press + again, choose **App IDs**, then App. Register these two. Tick **App Groups** on each, press Configure, and choose the group from step 3.
   - `io.github.brandoz17440.vigilia`
   - `io.github.brandoz17440.vigilia.widgets`

**In App Store Connect**, https://appstoreconnect.apple.com

5. Under Business, sign the **Paid Apps Agreement**, then add your bank account, the US tax form, and your ABN with proof of GST registration. Purchases don’t work, even in testing, until this says Active.
6. Under Apps, press + and New App. Platform iOS, name `Vigilia: Shift Roster`, language English (Australia), the first ID from step 4, SKU `vigilia`.
7. In the app, open In-App Purchases and press +. Choose **Non-Consumable**.
   - Reference name `Vigilia Plus`, product ID `io.github.brandoz17440.vigilia.plus`. The ID must match exactly.
   - Price A$0.99, with Australia as the base country.
   - Name and description from `Store/listing.md`. Review picture: `Store/screenshots/purchase.png`.
8. Enrol in the App Store Small Business Program, which halves Apple’s cut to 15%: https://developer.apple.com/app-store/small-business-program/

**In GitHub**

9. Add the four secrets the letters app uses to this repository: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY`. Type them into GitHub yourself, and never into a chat.
10. Actions, “Vigilia, upload to Apple”, Run workflow.

**Then**

11. Install it from TestFlight. Purchases in TestFlight are free, so test Plus on your own phone.
12. Fill in the listing from `Store/listing.md`. On the version page, under In-App Purchases, **select Vigilia Plus** so Apple reviews it with the app. The first purchase can’t go in by itself.
13. Under Pricing and Availability, untick the EU countries unless you want your contact details on the store page there. Then press Add for Review.

## For whoever works on the code

| Path | Holds |
| --- | --- |
| `web/` | The calendar: plain HTML, CSS and JavaScript, bundled in the app |
| `App/` | The Swift app: web view, purchase, reminders, sharing, photo |
| `Widget/`, `Shared/` | The widgets, and the roster file they read |
| `Tests/`, `UITests/` | Purchase, refund, dates, reminders, and using the app by hand |
| `ci/` | Icons, photographs, and the stand-in signature that keeps the App Group |
| `Vigilia.storekit` | Apple’s test store, for the purchase tests |

The page works out the next 400 days and hands them to the app, so the widgets and reminders always match the calendar.
Pushing a change in `ios/` to `main` builds and tests everything. Photographs land on the `ios-shots` branch.
