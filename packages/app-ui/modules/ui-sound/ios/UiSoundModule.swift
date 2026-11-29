import AudioToolbox
import ExpoModulesCore

/**
 * Short sounds that answer a tap. The system plays them itself: they start at once, leave the music of other apps alone,
 * are silent when the switch of the phone says so, and have nothing to do with the audio session of the ringing alerts.
 * They are as loud as the ringer, which no app can change.
 */
public class UiSoundModule: Module {
  private var sounds: [String: SystemSoundID] = [:]

  public func definition() -> ModuleDefinition {
    Name("EatzyUiSound")

    OnCreate {
      self.sounds = UiSoundModule.load()
    }

    OnDestroy {
      for sound in self.sounds.values {
        AudioServicesDisposeSystemSoundID(sound)
      }
      self.sounds = [:]
    }

    Function("play") { (name: String, volume: Double) in
      guard volume > 0, let sound = self.sounds[name] else {
        return
      }
      AudioServicesPlaySystemSound(sound)
    }
  }

  /** All the files of `EatzyUiSound.podspec`, by the name the apps know them by. */
  private static func load() -> [String: SystemSoundID] {
    guard let folder = Bundle(for: UiSoundModule.self).url(forResource: "EatzyUiSound", withExtension: "bundle"),
      let files = Bundle(url: folder)?.urls(forResourcesWithExtension: "wav", subdirectory: nil) else {
      return [:]
    }
    var sounds: [String: SystemSoundID] = [:]
    for file in files {
      var sound: SystemSoundID = 0
      if AudioServicesCreateSystemSoundID(file as CFURL, &sound) == kAudioServicesNoError {
        sounds[nameOf(file)] = sound
      }
    }
    return sounds
  }

  /** `ui_slide_back.wav`, as Android wants its files to be called, is `slideBack`. */
  private static func nameOf(_ file: URL) -> String {
    let words = file.deletingPathExtension().lastPathComponent.components(separatedBy: "_").dropFirst()
    return (words.first ?? "") + words.dropFirst().map { $0.capitalized }.joined()
  }
}
