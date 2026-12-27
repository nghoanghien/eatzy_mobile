package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Build
import android.view.View
import android.view.ViewParent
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

  /**
   * Shortest time between two pictures of it. Each draws the page once more: with one for every frame, a list that
   * scrolls would take twice as long. Behind glass nobody sees the difference.
   */
  internal var refreshMs = 50L

  /** Goes up with every change of the page, wherever in it. */
  internal var version = 0
    private set

  override fun onDescendantInvalidated(child: View, target: View) {
    version++
    super.onDescendantInvalidated(child, target)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    sources.removeAll { it.get() == null || it.get() === this }
    sources.add(WeakReference(this))
  }

  override fun onDetachedFromWindow() {
    sources.removeAll { it.get() == null || it.get() === this }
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
    /** All that are in the window. One page may stay there under the next. */
    private val sources = ArrayList<WeakReference<BackdropSourceView>>()

    /**
     * The page behind [glass]: the one closest to it, and of those the one that came last. One that was built ahead and
     * waits out of sight is not behind anything yet.
     */
    internal fun behind(glass: View): BackdropSourceView? {
      if (sources.size < 2) return sources.firstOrNull()?.get()
      val all = sources.mapNotNull { it.get() }
      return closest(glass, all.filter { it.isInSight() }) ?: closest(glass, all)
    }

    private fun closest(glass: View, pages: List<BackdropSourceView>): BackdropSourceView? {
      var around = glass.parent
      while (around != null) {
        pages.lastOrNull { it.isWithin(around) }?.let { return it }
        around = around.parent
      }
      return null
    }

    /** Neither it nor anything around it is transparent. */
    internal fun View.isInSight(): Boolean {
      var view: View? = this
      while (view != null) {
        if (view.alpha <= 0f || (view is MorphView && view.isAway())) return false
        view = view.parent as? View
      }
      return true
    }

    private fun View.isWithin(group: ViewParent?): Boolean {
      var view = parent
      while (view != null && view !== group) view = view.parent
      return view != null
    }
  }
}
