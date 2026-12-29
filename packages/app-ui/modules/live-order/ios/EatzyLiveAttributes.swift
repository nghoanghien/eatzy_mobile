import ActivityKit
import Foundation

/**
 * What the live card shows. The app and the widget are two programs that find each other by the name and the shape of
 * this type: `withLiveOrder.cjs` copies this very file into the widget.
 */
@available(iOS 16.2, *)
struct EatzyLiveAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var title: String
    var status: String
    var detail: String
    /** Beside the camera there is room for about eight letters. */
    var short: String
    /** Name of an SF Symbol. */
    var icon: String
    var step: Int
    var steps: Int
    /** `#RRGGBB` */
    var tint: String
    /** Shows a countdown in the place of `short`. */
    var endsAt: Date?
    var url: String
  }

  var app: String
}
