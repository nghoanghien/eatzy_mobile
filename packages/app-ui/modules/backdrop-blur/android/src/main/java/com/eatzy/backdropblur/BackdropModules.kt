package com.eatzy.backdropblur

import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.roundToInt

class BackdropSourceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyBackdropSource")
    View(BackdropSourceView::class) {
      Prop("refreshMs") { view: BackdropSourceView, ms: Float -> view.refreshMs = ms.toLong() }
    }
  }
}

class BackdropBlurModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyBackdropBlur")
    View(BackdropBlurView::class) {
      Prop("radius") { view: BackdropBlurView, radius: Float -> view.radius = radius }
      Prop("page") { view: BackdropBlurView, page: Float -> view.page = page.roundToInt() }
    }
  }
}

class MorphModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyMorph")
    View(MorphView::class) {
      Events("onRest")
      Prop("closedBox") { view: MorphView, box: List<Float> -> view.setClosedBox(box) }
      Prop("openBox") { view: MorphView, box: List<Float> -> view.setOpenBox(box) }
      Prop("isShown") { view: MorphView, isShown: Boolean -> view.setIsShown(isShown) }
      Prop("name") { view: MorphView, name: String -> view.state.name = name }
      Prop("isOpen") { view: MorphView, isOpen: Boolean -> view.state.ask(isOpen) }
    }
  }
}

class CoverableModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyCoverable")
    View(CoverableView::class) {
      Prop("coveredBy") { view: CoverableView, name: String -> view.coveredBy = name }
    }
  }
}

class RevealModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyReveal")
    View(RevealView::class) {
      Prop("fromX") { view: RevealView, x: Float -> view.fromX = x }
      Prop("fromY") { view: RevealView, y: Float -> view.fromY = y }
      Prop("fromScale") { view: RevealView, scale: Float -> view.fromScale = scale }
      Prop("delay") { view: RevealView, delay: Float -> view.delay = delay }
      Prop("duration") { view: RevealView, duration: Float -> view.duration = duration }
      Prop("margin") { view: RevealView, margin: Float -> view.margin = margin }
    }
  }
}

class KeyboardRoomModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyKeyboardRoom")
    View(KeyboardRoomView::class) {
      Events("onLift")
      Prop("spaceBelow") { view: KeyboardRoomView, space: Float -> view.spaceBelow = space }
    }
  }
}

class PageModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyPage")
    View(PageView::class) {}
  }
}

class TransitionModule : Module() {
  private val uiThread = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("EatzyTransition")
    Function("tell") { name: String, isOpen: Boolean ->
      uiThread.post {
        if (!isOpen) CoverableView.uncover(name)
        OpenState.tell(name, isOpen)
      }
      Unit
    }
    View(TransitionView::class) {
      Events("onRest", "onPullAway")
      Prop("kind") { view: TransitionView, kind: String -> view.kind = kind }
      Prop("closedOpacity") { view: TransitionView, opacity: Float -> view.closedOpacity = opacity }
      Prop("shift") { view: TransitionView, shift: Float -> view.shift = shift }
      Prop("stiffness") { view: TransitionView, stiffness: Float -> view.stiffness = stiffness }
      Prop("damping") { view: TransitionView, damping: Float -> view.damping = damping }
      Prop("duration") { view: TransitionView, duration: Float -> view.duration = duration }
      Prop("isEager") { view: TransitionView, isEager: Boolean -> view.isEager = isEager }
      Prop("isPullable") { view: TransitionView, isPullable: Boolean -> view.isPullable = isPullable }
      Prop("name") { view: TransitionView, name: String -> view.state.name = name }
      Prop("isOpen") { view: TransitionView, isOpen: Boolean -> view.state.ask(isOpen) }
    }
  }
}
