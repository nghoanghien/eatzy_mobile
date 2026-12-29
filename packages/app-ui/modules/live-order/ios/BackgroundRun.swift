import AVFoundation
import CoreLocation
import UIKit

/**
 * Keeps the app going while it is not on screen, by playing silence. Without a paid Apple account there are no pushes
 * from a server, so the app itself has to hear the news. Fine for a demo; the App Store does not allow it.
 *
 * About half a minute after the app has left the screen, iOS throws away what an app that only plays sound writes on
 * its live card, without an error. With the location in use it goes on, so that runs along; nobody reads the positions.
 */
final class BackgroundRun {
  static let shared = BackgroundRun()
  private static let tickSeconds = 5.0

  var onTick: (() -> Void)?
  /** Only from the main thread. */
  var isWanted = false {
    didSet {
      if !isWanted { stop() }
    }
  }
  private var player: AVAudioPlayer?
  private var timer: DispatchSourceTimer?
  private let location = CLLocationManager()

  private init() {
    location.desiredAccuracy = kCLLocationAccuracyThreeKilometers
    location.distanceFilter = CLLocationDistanceMax
    location.pausesLocationUpdatesAutomatically = false
    let center = NotificationCenter.default
    // The sound has to start before the app has left the screen
    center.addObserver(self, selector: #selector(start), name: UIApplication.willResignActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(start), name: UIApplication.didEnterBackgroundNotification, object: nil)
    center.addObserver(self, selector: #selector(comeBack), name: UIApplication.didBecomeActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(resume), name: AVAudioSession.interruptionNotification, object: nil)
  }

  @objc private func start() {
    guard isWanted else {
      return
    }
    play()
    guard timer == nil else {
      return
    }
    useLocation()
    let timer = DispatchSource.makeTimerSource(queue: .main)
    timer.schedule(deadline: .now() + Self.tickSeconds, repeating: Self.tickSeconds)
    timer.setEventHandler { [weak self] in
      // Another sound of the app may have taken over the session and ended
      self?.play()
      self?.onTick?()
    }
    timer.resume()
    self.timer = timer
  }

  @objc func stop() {
    timer?.cancel()
    timer = nil
    player?.stop()
    player = nil
    location.stopUpdatingLocation()
  }

  @objc private func comeBack() {
    stop()
    if isWanted { askLocation() }
  }

  /** The phone asks once, and only while the app is on screen. */
  func askLocation() {
    if Self.mayUseLocation, location.authorizationStatus == .notDetermined { location.requestWhenInUseAuthorization() }
  }

  /** Has to start before the app has left the screen, too. */
  private func useLocation() {
    guard Self.mayUseLocation, [.authorizedWhenInUse, .authorizedAlways].contains(location.authorizationStatus) else {
      return
    }
    location.allowsBackgroundLocationUpdates = true
    location.startUpdatingLocation()
  }

  /** An app that was built without this mode would crash. */
  private static let mayUseLocation =
    (Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String])?.contains("location") == true

  /** After a phone call. */
  @objc private func resume(_ notification: Notification) {
    let type = notification.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
    if timer != nil, type == AVAudioSession.InterruptionType.ended.rawValue { play() }
  }

  private func play() {
    if player?.isPlaying == true { return }
    let session = AVAudioSession.sharedInstance()
    // Music of other apps goes on
    try? session.setCategory(.playback, options: [.mixWithOthers])
    try? session.setActive(true)
    if player == nil {
      player = try? AVAudioPlayer(data: Self.silence)
      player?.numberOfLoops = -1
    }
    player?.play()
  }

  /** One second of nothing as a WAV file: 8000 samples of 16 bits. */
  private static let silence: Data = {
    let rate: UInt32 = 8000
    let size = rate * 2
    var data = Data()
    func add<T: FixedWidthInteger>(_ value: T) { withUnsafeBytes(of: value.littleEndian) { data.append(contentsOf: $0) } }
    data.append(contentsOf: "RIFF".utf8)
    add(36 + size)
    data.append(contentsOf: "WAVEfmt ".utf8)
    add(UInt32(16))
    add(UInt16(1))
    add(UInt16(1))
    add(rate)
    add(rate * 2)
    add(UInt16(2))
    add(UInt16(16))
    data.append(contentsOf: "data".utf8)
    add(size)
    data.append(Data(count: Int(size)))
    return data
  }()
}
