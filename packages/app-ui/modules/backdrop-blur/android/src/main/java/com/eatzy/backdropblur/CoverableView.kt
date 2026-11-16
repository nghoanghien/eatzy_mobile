package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

/** The pages. They are not drawn while an overlay hides all of them, and are back the moment that starts to leave. */
@SuppressLint("ViewConstructor")
class CoverableView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  init {
    // As in any view of React Native: a bar right inside of it keeps its shadow
    clipChildren = false
  }

  /** Name of the overlay, or empty. */
  var coveredBy = ""
    set(value) {
      field = value
      alpha = if (value.isEmpty()) 1f else 0f
    }

  // React Native places the child. `ExpoView` is a `LinearLayout`, which would do that once more
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    all.add(this)
  }

  override fun onDetachedFromWindow() {
    all.remove(this)
    super.onDetachedFromWindow()
  }

  companion object {
    private val all = LinkedHashSet<CoverableView>()

    fun uncover(name: String) = all.filter { it.coveredBy == name }.forEach { it.alpha = 1f }
  }
}
