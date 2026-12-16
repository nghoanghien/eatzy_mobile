package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import android.view.View
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.lang.ref.WeakReference

/**
 * The page that a [BackdropBlurView] blurs. It records its children into a [RenderNode] of its own, which the blur
 * then draws a second time, much smaller: nothing is drawn by the CPU.
 */
@SuppressLint("ViewConstructor")
class BackdropSourceView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  internal val content: RenderNode? =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) RenderNode("EatzyBackdrop") else null

  /** Shortest time between two pictures of it, for a page that changes with every frame, as a map does. */
  internal var refreshMs = 0L

  /** Goes up with every change of the page, wherever in it. */
  internal var version = 0
    private set

  override fun onDescendantInvalidated(child: View, target: View) {
    version++
    super.onDescendantInvalidated(child, target)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    current = WeakReference(this)
  }

  override fun onDetachedFromWindow() {
    if (current?.get() === this) current = null
    super.onDetachedFromWindow()
  }

  override fun dispatchDraw(canvas: Canvas) {
    version++
    val node = content
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || node == null || !canvas.isHardwareAccelerated) {
      super.dispatchDraw(canvas)
      return
    }
    node.setPosition(0, 0, width, height)
    val recording = node.beginRecording()
    try {
      super.dispatchDraw(recording)
    } finally {
      node.endRecording()
    }
    canvas.drawRenderNode(node)
  }

  companion object {
    internal var current: WeakReference<BackdropSourceView>? = null
  }
}
