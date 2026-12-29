import ActivityKit
import ExpoModulesCore
import UserNotifications

struct LiveCard: Record {
  @Field var title: String = ""
  @Field var status: String = ""
  @Field var detail: String = ""
  @Field var short: String = ""
  @Field var icon: String = "bag.fill"
  @Field var step: Int = 0
  @Field var steps: Int = 0
  @Field var tint: String = "#84CC16"
  /** Milliseconds since 1970, as JavaScript counts. */
  @Field var endsAt: Double?
  @Field var url: String = ""

  @available(iOS 16.2, *)
  var state: EatzyLiveAttributes.ContentState {
    .init(
      title: title, status: status, detail: detail, short: short, icon: icon, step: step, steps: steps, tint: tint,
      endsAt: endsAt.map { Date(timeIntervalSince1970: $0 / 1000) }, url: url)
  }
}

struct News: Record {
  /** A later one with the same id takes the place of the first. */
  @Field var id: String = ""
  @Field var title: String = ""
  @Field var body: String = ""
  @Field var url: String = ""
}

/** Notifications made by the phone itself, and the live card on the lock screen and in the Dynamic Island. */
public class LiveOrderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EatzyLiveOrder")

    Events("onTick", "onOpen")

    OnCreate {
      BackgroundRun.shared.onTick = { [weak self] in self?.sendEvent("onTick") }
      OpenedNews.shared.onOpen = { [weak self] in self?.sendEvent("onOpen") }
    }

    OnDestroy {
      BackgroundRun.shared.stop()
      OpenedNews.shared.onOpen = nil
    }

    AsyncFunction("askPermission") { () async throws -> Bool in
      try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
    }

    AsyncFunction("notify") { (news: News) async throws in
      let content = UNMutableNotificationContent()
      content.title = news.title
      content.body = news.body
      content.sound = .default
      content.userInfo = ["url": news.url]
      try await UNUserNotificationCenter.current().add(
        UNNotificationRequest(identifier: news.id, content: content, trigger: nil))
    }

    /** Says whether the card is there. The phone lets an app put up a new one only while it is on screen. */
    AsyncFunction("show") { (app: String, card: LiveCard) async -> Bool in
      guard #available(iOS 16.2, *), ActivityAuthorizationInfo().areActivitiesEnabled else {
        return false
      }
      let content = ActivityContent(state: card.state, staleDate: nil)
      if let activity = Self.running.first {
        await activity.update(content)
        return true
      }
      do {
        _ = try Activity.request(attributes: EatzyLiveAttributes(app: app), content: content, pushType: nil)
        return true
      } catch {
        return false
      }
    }

    /** The last state stays on the lock screen for a while; without one the card goes at once. */
    AsyncFunction("end") { (card: LiveCard?, seconds: Double) async in
      guard #available(iOS 16.2, *) else {
        return
      }
      for activity in Self.running {
        await activity.end(
          card.map { ActivityContent(state: $0.state, staleDate: nil) },
          dismissalPolicy: card == nil ? .immediate : .after(Date().addingTimeInterval(seconds)))
      }
    }

    /** With `true` the app goes on in the background and gets `onTick` every few seconds. */
    Function("setFollowing") { (isFollowing: Bool) in
      DispatchQueue.main.async {
        BackgroundRun.shared.isWanted = isFollowing
      }
    }

    /** The address in the notification that was tapped, once. */
    Function("takeOpenedUrl") { () -> String? in
      OpenedNews.shared.take()
    }
  }

  @available(iOS 16.2, *)
  private static var running: [Activity<EatzyLiveAttributes>] {
    Activity<EatzyLiveAttributes>.activities.filter { $0.activityState == .active || $0.activityState == .stale }
  }
}
