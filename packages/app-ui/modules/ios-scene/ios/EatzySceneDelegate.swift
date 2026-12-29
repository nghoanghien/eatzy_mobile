import ExpoModulesCore
import UIKit

/** Expo only links a folder that has a module. */
public class IosSceneModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EatzyIosScene")
  }
}

/**
 * iOS 27 ends an app at the start when it does not know scenes, and React Native 0.76 does not. The app delegate still
 * makes the window; this puts it into the scene, and hands on the links that the app delegate no longer gets.
 * Named in the Info.plist by `withXcodeFixes.cjs`. Can go once React Native brings its own.
 */
@objc(EatzySceneDelegate)
public final class EatzySceneDelegate: UIResponder, UIWindowSceneDelegate {
  public var window: UIWindow?

  public func scene(
    _ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene, let window = UIApplication.shared.delegate?.window ?? nil else {
      return
    }
    window.windowScene = windowScene
    self.window = window
    window.makeKeyAndVisible()
    open(connectionOptions.urlContexts)
  }

  /** A style that React Native asked for before the scene was active is remembered, but not shown. */
  public func sceneDidBecomeActive(_ scene: UIScene) {
    let application = UIApplication.shared
    let wanted = application.statusBarStyle
    application.setStatusBarStyle(wanted == .lightContent ? .darkContent : .lightContent, animated: false)
    application.setStatusBarStyle(wanted, animated: false)
  }

  public func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    open(URLContexts)
  }

  public func windowScene(
    _ windowScene: UIWindowScene, didUpdate previousCoordinateSpace: UICoordinateSpace,
    interfaceOrientation previousInterfaceOrientation: UIInterfaceOrientation,
    traitCollection previousTraitCollection: UITraitCollection
  ) {
    NotificationCenter.default.post(name: Notification.Name("RCTWindowFrameDidChangeNotification"), object: self)
  }

  private func open(_ contexts: Set<UIOpenURLContext>) {
    let application = UIApplication.shared
    for context in contexts {
      _ = application.delegate?.application?(application, open: context.url, options: [:])
    }
  }
}
