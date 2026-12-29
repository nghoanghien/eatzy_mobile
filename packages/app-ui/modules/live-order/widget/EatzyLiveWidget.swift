import ActivityKit
import SwiftUI
import WidgetKit

@main
struct EatzyLiveBundle: WidgetBundle {
  var body: some Widget {
    EatzyLiveWidget()
  }
}

struct EatzyLiveWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: EatzyLiveAttributes.self) { context in
      LockScreenCard(state: context.state)
        .activityBackgroundTint(Color.black.opacity(0.82))
        .activitySystemActionForegroundColor(.white)
        .widgetURL(URL(string: context.state.url))
    } dynamicIsland: { context in
      let state = context.state
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          Badge(state: state, size: 44).padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Short(state: state, size: 17).frame(height: 44).padding(.trailing, 4)
        }
        DynamicIslandExpandedRegion(.center) {
          VStack(alignment: .leading, spacing: 1) {
            Text(state.status).font(.system(size: 16, weight: .bold)).lineLimit(1).minimumScaleFactor(0.75)
            Text(state.title).font(.system(size: 13)).foregroundStyle(.white.opacity(0.65)).lineLimit(1)
          }
          .frame(maxWidth: .infinity, alignment: .leading)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 8) {
            Steps(state: state)
            Text(state.detail).font(.system(size: 13)).foregroundStyle(.white.opacity(0.65)).lineLimit(1)
          }
          .padding(.horizontal, 4)
          .padding(.top, 6)
        }
      } compactLeading: {
        Image(systemName: state.icon).font(.system(size: 14, weight: .semibold)).foregroundStyle(state.color)
      } compactTrailing: {
        // With the island of a second app next to it there is only room for the icon
        ViewThatFits(in: .horizontal) {
          Short(state: state, size: 13)
          Color.clear.frame(width: 1, height: 1)
        }
      } minimal: {
        Image(systemName: state.icon).font(.system(size: 13, weight: .semibold)).foregroundStyle(state.color)
      }
      .keylineTint(state.color)
      .widgetURL(URL(string: state.url))
    }
  }
}

private struct LockScreenCard: View {
  let state: EatzyLiveAttributes.ContentState

  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      HStack(spacing: 12) {
        Badge(state: state, size: 46)
        VStack(alignment: .leading, spacing: 2) {
          Text(state.status).font(.system(size: 17, weight: .bold)).lineLimit(1).minimumScaleFactor(0.8)
          Text(state.title).font(.system(size: 14)).foregroundStyle(.white.opacity(0.7)).lineLimit(1)
        }
        Spacer(minLength: 8)
        Short(state: state, size: 18)
      }
      Steps(state: state)
      Text(state.detail).font(.system(size: 13)).foregroundStyle(.white.opacity(0.7)).lineLimit(1)
    }
    .foregroundStyle(.white)
    .padding(16)
  }
}

private struct Badge: View {
  let state: EatzyLiveAttributes.ContentState
  let size: CGFloat

  var body: some View {
    Image(systemName: state.icon)
      .font(.system(size: size * 0.42, weight: .bold))
      .foregroundStyle(.black)
      .frame(width: size, height: size)
      .background(state.color, in: Circle())
  }
}

/** The few letters beside the camera, or the seconds that are left. */
private struct Short: View {
  let state: EatzyLiveAttributes.ContentState
  let size: CGFloat

  var body: some View {
    Group {
      if let end = state.endsAt, end > .now {
        // The clock would otherwise take all the room there is
        Text(timerInterval: Date.now...end, countsDown: true)
          .multilineTextAlignment(.trailing)
          .frame(width: size * 2.8, alignment: .trailing)
      } else {
        Text(state.short).lineLimit(1).fixedSize()
      }
    }
    .font(.system(size: size, weight: .bold).monospacedDigit())
    .foregroundStyle(state.color)
  }
}

private struct Steps: View {
  let state: EatzyLiveAttributes.ContentState

  var body: some View {
    if state.steps > 0 {
      HStack(spacing: 5) {
        ForEach(0..<state.steps, id: \.self) { index in
          Capsule().fill(index < state.step ? state.color : .white.opacity(0.22)).frame(height: 5)
        }
      }
    }
  }
}

extension EatzyLiveAttributes.ContentState {
  var color: Color {
    let value = UInt32(tint.dropFirst(), radix: 16) ?? 0x84CC16
    return Color(
      red: Double(value >> 16 & 0xFF) / 255, green: Double(value >> 8 & 0xFF) / 255, blue: Double(value & 0xFF) / 255)
  }
}
