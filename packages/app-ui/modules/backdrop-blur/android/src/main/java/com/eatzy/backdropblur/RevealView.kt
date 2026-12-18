package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.view.Choreographer
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.animation.PathInterpolator
import android.widget.ScrollView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.min

/**
 * An empty view that lets the one around it appear once that scrolls into sight. A list holds dozens of these, and with
 * Reanimated each of them ran some JavaScript for every step of the scrolling, which took a third of the frame.
 */
@SuppressLint("ViewConstructor")
class RevealView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ViewTreeObserver.OnPreDrawListener {
  private val density = resources.displayMetrics.density

  /** Where it starts, in dp. */
  var fromX = 0f
  var fromY = 0f
  var fromScale = 1f

  /** In milliseconds. Without a duration the movement is a spring and the fade a short one. */
  var delay = 0f
  var duration = 0f

  /** How far inside the screen it has to be, in dp. */
  var margin = 0f

  private var target: View? = null
  private var list: ScrollView? = null
  private val place = IntArray(2)

  /** Pixels to scroll until it is in sight, when that was last measured, and how far the list was then. */
  private var remaining = 0
  private var measuredAt = 0L
  private var scrolledAt = 0
  private var isCheckPosted = false

  private var hasStarted = false
  private var hasEnded = false
  private var elapsed = 0f
  private var move = 0f
  private var speed = 0f
  private var lastFrame = 0L
  private val onFrame = Choreographer.FrameCallback { now -> step(now) }
  private val onCheck = Runnable {
    isCheckPosted = false
    check()
  }

  init {
    setWillNotDraw(true)
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    target = parent as? ViewGroup
    if (hasEnded) return
    var up = parent
    while (up != null && up !is ScrollView) up = up.parent
    list = up as? ScrollView
    apply(0f)
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    removeCallbacks(onCheck)
    isCheckPosted = false
    if (hasStarted && !hasEnded) end()
    super.onDetachedFromWindow()
  }

  override fun onPreDraw(): Boolean {
    check()
    return true
  }

  /** Finding its place means walking up the whole tree, so that is only done when it may have come into sight. */
  private fun check() {
    if (hasStarted || !isAttachedToWindow) return
    val now = System.nanoTime()
    val scrolled = list?.scrollY ?: 0
    if (measuredAt != 0L && scrolled - scrolledAt < remaining && now - measuredAt < RECHECK_NS) return checkLater()
    measuredAt = now
    scrolledAt = scrolled
    val view = target ?: return
    if (view.height == 0) return checkLater()
    view.getLocationInWindow(place)
    // Its own way does not count
    val top = place[1] - view.translationY - view.height * (1f - view.scaleY) / 2
    remaining = (top - rootView.height + margin * density).toInt() + 1
    if (remaining > 0) return checkLater()
    hasStarted = true
    viewTreeObserver.removeOnPreDrawListener(this)
    removeCallbacks(onCheck)
    Choreographer.getInstance().postFrameCallback(onFrame)
  }

  /** The page may stop moving, and with it the frames, before the last look. */
  private fun checkLater() {
    if (isCheckPosted) return
    isCheckPosted = true
    postDelayed(onCheck, RECHECK_NS / 1_000_000)
  }

  private fun step(now: Long) {
    if (hasEnded) return
    // A frame that came late must not make it jump
    val passed = if (lastFrame == 0L) 1f / 60 else min((now - lastFrame) / 1e9f, MAX_STEP)
    lastFrame = now
    elapsed += passed * 1000
    val time = elapsed - delay
    if (time > 0f) {
      val fade = EASE.getInterpolation((time / (if (duration > 0f) duration else FADE_MS)).coerceIn(0f, 1f))
      if (duration > 0f) move = fade else spring(passed)
      if (time >= (if (duration > 0f) duration else FADE_MS) && (duration > 0f || isAtRest())) return end()
      apply(fade)
    }
    Choreographer.getInstance().postFrameCallback(onFrame)
  }

  private fun spring(passed: Float) {
    var left = passed
    while (left > 0f) {
      val dt = min(left, 0.004f)
      speed += (500f * (1f - move) - 25f * speed) * dt
      move += speed * dt
      left -= dt
    }
  }

  private fun isAtRest() = abs(1f - move) < 0.002f && abs(speed) < 0.02f

  private fun end() {
    hasEnded = true
    Choreographer.getInstance().removeFrameCallback(onFrame)
    move = 1f
    apply(1f)
  }

  private fun apply(fade: Float) {
    val view = target ?: return
    val away = 1f - move
    view.alpha = fade
    view.translationX = fromX * density * away
    view.translationY = fromY * density * away
    val scale = 1f - (1f - fromScale) * away
    view.scaleX = scale
    view.scaleY = scale
  }

  private companion object {
    const val RECHECK_NS = 150_000_000L
    const val MAX_STEP = 0.034f
    const val FADE_MS = 300f

    /** `easeInOut` of framer-motion. */
    val EASE = PathInterpolator(0.42f, 0f, 0.58f, 1f)
  }
}
