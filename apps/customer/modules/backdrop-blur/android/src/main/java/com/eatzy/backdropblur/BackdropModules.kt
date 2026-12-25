package com.eatzy.backdropblur

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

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
    }
  }
}
