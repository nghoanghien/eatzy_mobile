package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.view.View
import android.view.ViewTreeObserver
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/**
 * Draws nothing while nobody can see it: when the view right around it has an opacity of 0, or when it is far off the
 * screen. The renderer walks through every view that has been drawn in each frame, seen or not, and three pages that
 * wait for their turn took more of its time than the one in front. What is in it keeps its pictures, so it is back within
 * the same frame.
 */
@SuppressLint("ViewConstructor")
class PageView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ViewTreeObserver.OnPreDrawListener, ReactPointerEventsView {
  private val place = IntArray(2)
  private var isAway = false

  init {
    // As in any view of React Native: shadows reach over the edge
    clipChildren = false
  }

  /** Only what is in it takes touches. */
  override fun getPointerEvents() = PointerEvents.BOX_NONE

  // React Native places the child. `ExpoView` is a `LinearLayout`, which would do that once more
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    super.onDetachedFromWindow()
  }

  override fun onPreDraw(): Boolean {
    val next = canNotBeSeen()
    if (next != isAway) {
      isAway = next
      invalidate()
    }
    return true
  }

  private fun canNotBeSeen(): Boolean {
    if (((parent as? View)?.alpha ?: 1f) <= 0f) return true
    getLocationInWindow(place)
    val screen = rootView.height
    // Half a screen early, for the shadows and for the frame in which it comes into sight
    return screen > 0 && height > 0 && (place[1] > screen * 3 / 2 || place[1] + height < -screen / 2)
  }

  override fun dispatchDraw(canvas: Canvas) {
    if (!isAway) super.dispatchDraw(canvas)
  }
}
