import ExpoModulesCore
import UserNotifications

/** Remembers which notification was tapped until JavaScript is there to ask, also when the tap started the app. */
final class OpenedNews: NSObject, UNUserNotificationCenterDelegate {
  static let shared = OpenedNews()
  var onOpen: (() -> Void)?
  private let lock = NSLock()
  private var url: String?

  func take() -> String? {
    lock.lock()
    defer { lock.unlock() }
    let taken = url
    url = nil
    return taken
  }

  /** JavaScript only sends what the page on screen does not already show. */
  func userNotificationCenter(
    _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    completionHandler([.banner, .list, .sound])
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    lock.lock()
    url = response.notification.request.content.userInfo["url"] as? String
    lock.unlock()
    onOpen?()
    completionHandler()
  }
}

public class LiveOrderAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Later than this, the tap that started the app would be lost
    UNUserNotificationCenter.current().delegate = OpenedNews.shared
    return true
  }
}
