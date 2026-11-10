package com.eatzy.backdropblur

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.roundToInt

class BackdropSourceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyBackdropSource")
    View(BackdropSourceView::class) {}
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
      Prop("isOpen") { view: MorphView, isOpen: Boolean -> view.setIsOpen(isOpen) }
    }
  }
}

class TransitionModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzyTransition")
    View(TransitionView::class) {
      Events("onRest")
      Prop("kind") { view: TransitionView, kind: String -> view.kind = kind }
      Prop("closedOpacity") { view: TransitionView, opacity: Float -> view.closedOpacity = opacity }
      Prop("stiffness") { view: TransitionView, stiffness: Float -> view.stiffness = stiffness }
      Prop("damping") { view: TransitionView, damping: Float -> view.damping = damping }
      Prop("duration") { view: TransitionView, duration: Float -> view.duration = duration }
      Prop("isOpen") { view: TransitionView, isOpen: Boolean -> view.setIsOpen(isOpen) }
    }
  }
}
