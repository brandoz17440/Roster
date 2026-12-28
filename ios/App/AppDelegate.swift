import UIKit
import UserNotifications

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        #if DEBUG
        TestSetup.prepare()
        #endif
        UNUserNotificationCenter.current().delegate = self
        Shop.shared.start()
        return true
    }
    // Show a reminder even when the app is open
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let pages = PageController()

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: scene)
        w.rootViewController = pages
        #if DEBUG
        if let test = TestSetup.root() { w.rootViewController = test }
        #endif
        window = w
        w.makeKeyAndVisible()
        if let u = options.urlContexts.first?.url { pages.open(u) }
    }
    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) { if let u = contexts.first?.url { pages.open(u) } }
    func sceneWillEnterForeground(_ scene: UIScene) { pages.resume() }
    func sceneDidEnterBackground(_ scene: UIScene) { SavedItems.shared.flush() }
}
