import ExpoModulesCore
import Photos

/// Saves a picture among the photos, where the scanner of a bank app finds it.
public class PhotoSaverModule: Module {
  public func definition() -> ModuleDefinition {
    Name("EatzyPhotoSaver")

    AsyncFunction("save") { (url: URL, _: String) async throws -> Bool in
      let status = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
      guard status == .authorized || status == .limited else { return false }
      let (picture, _) = try await URLSession.shared.data(from: url)
      guard UIImage(data: picture) != nil else { return false }
      try await PHPhotoLibrary.shared().performChanges {
        PHAssetCreationRequest.forAsset().addResource(with: .photo, data: picture, options: nil)
      }
      return true
    }
  }
}
