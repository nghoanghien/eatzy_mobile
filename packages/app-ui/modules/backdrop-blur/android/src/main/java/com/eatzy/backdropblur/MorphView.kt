package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Outline
import android.graphics.Paint
import android.graphics.Rect
import android.view.Choreographer
import android.view.View
import android.view.ViewOutlineProvider
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * One box that turns into another, as a shared `layoutId` of framer-motion does. It covers the screen and shows only
 * what lies inside the box. The two contents stretch along with it, as pictures: nothing is laid out or drawn again on
 * the way.
 *
 * Its children, in this order: the background, what the open box holds and what the closed one holds. All three are
 * placed where they belong when they are at rest.
 */
@SuppressLint("ViewConstructor")
class MorphView(context: Context, appContext: AppContext) : ExpoView(context, appContext), ReactPointerEventsView {
  private val onRest by EventDispatcher()
  private val density = resources.displayMetrics.density

  /** Left, top, width, height and corner radius, in dp. */
  private var closedBox = FloatArray(5)
  private var openBox = FloatArray(5)
  val state = OpenState(this) { setIsOpen(it) }
  private var isOpen = false

  /** React has put the closed box away, so this one stands in for it even at rest. */
  private var isShown = false

  /** 0: closed, 1: open. */
  private var progress = 0f
  private var speed = 0f
  private var lastFrame = 0L
  private var isRunning = false
  private val box = Rect()
  private var corner = 0f
  private val border = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = density
    color = 0x33FFFFFF
  }

  private val onFrame = Choreographer.FrameCallback { now -> step(now) }

  /** Touches next to the box belong to what is behind it. */
  override fun getPointerEvents() = PointerEvents.BOX_NONE

  init {
    clipToOutline = true
    outlineProvider = object : ViewOutlineProvider() {
      override fun getOutline(view: View, outline: Outline) = outline.setRoundRect(box, corner)
    }
  }

  fun setClosedBox(value: List<Float>) {
    closedBox = value.toFloatArray()
    apply()
  }

  fun setOpenBox(value: List<Float>) {
    openBox = value.toFloatArray()
    apply()
    run()
  }

  fun setIsShown(value: Boolean) {
    isShown = value
    invalidate()
  }

  private fun setIsOpen(value: Boolean) {
    if (isOpen == value) return
    isOpen = value
    run()
  }

  /** Closed, and React shows the box that is closed by itself: nothing in it is drawn. */
  internal fun isAway() = !isShown && !isOpen && !isRunning

  private fun isMeasured() = openBox.size == 5 && closedBox.size == 5 && openBox[3] > 0f && closedBox[3] > 0f

  private fun run() {
    if (isRunning || !isAttachedToWindow || !isMeasured() || progress == target()) return
    isRunning = true
    setLayers(View.LAYER_TYPE_HARDWARE)
    lastFrame = 0L
    Choreographer.getInstance().postFrameCallback(onFrame)
  }

  private fun setLayers(type: Int) {
    getChildAt(1)?.setLayerType(type, null)
    getChildAt(2)?.setLayerType(type, null)
  }

  private fun target() = if (isOpen) 1f else 0f

  private fun step(now: Long) {
    if (!isRunning) return
    // A frame that came late must not make the box jump
    var left = if (lastFrame == 0L) 1f / 60 else min((now - lastFrame) / 1e9f, MAX_STEP)
    lastFrame = now
    val stiffness = if (isOpen) 150f else 100f
    // Close to where it would not swing at all
    val damping = if (isOpen) 23f else 19f
    while (left > 0f) {
      val dt = min(left, 0.004f)
      speed += (stiffness * (target() - progress) - damping * speed) * dt
      progress += speed * dt
      left -= dt
    }
    val isDone = abs(target() - progress) < 0.001f && abs(speed) < 0.02f
    if (isDone) {
      progress = target()
      speed = 0f
      isRunning = false
      setLayers(View.LAYER_TYPE_NONE)
    }
    apply()
    if (isDone) onRest(mapOf("isOpen" to isOpen))
    else Choreographer.getInstance().postFrameCallback(onFrame)
  }

  private fun between(i: Int) = (closedBox[i] + (openBox[i] - closedBox[i]) * progress) * density

  private fun apply() {
    if (!isMeasured()) return
    val x = between(0)
    val y = between(1)
    box.set(x.roundToInt(), y.roundToInt(), (x + between(2)).roundToInt(), (y + between(3)).roundToInt())
    corner = between(4)
    // The two contents change over in the first half of the way
    val half = (progress / 0.5f).coerceIn(0f, 1f)
    getChildAt(0)?.alpha = half.coerceAtLeast(0.01f)
    getChildAt(1)?.let {
      stretch(it, openBox)
      it.alpha = sqrt(1f - (half - 1f) * (half - 1f))
    }
    getChildAt(2)?.let {
      stretch(it, closedBox)
      it.alpha = (1f - progress / 0.4f).coerceIn(0f, 1f)
    }
    invalidateOutline()
    invalidate()
  }

  /** Fills the box with a child that has the size of [rest]. */
  private fun stretch(child: View, rest: FloatArray) {
    child.pivotX = 0f
    child.pivotY = 0f
    child.translationX = between(0) - rest[0] * density
    child.translationY = between(1) - rest[1] * density
    child.scaleX = between(2) / (rest[2] * density)
    child.scaleY = between(3) / (rest[3] * density)
  }

  // React Native places the children. `ExpoView` is a `LinearLayout`, which would put them next to each other
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    apply()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    state.onAttached()
    apply()
    run()
  }

  override fun onDetachedFromWindow() {
    state.onDetached()
    Choreographer.getInstance().removeFrameCallback(onFrame)
    isRunning = false
    setLayers(View.LAYER_TYPE_NONE)
    super.onDetachedFromWindow()
  }

  override fun dispatchDraw(canvas: Canvas) {
    if (isAway()) return
    super.dispatchDraw(canvas)
    val half = border.strokeWidth / 2
    canvas.drawRoundRect(
      box.left + half, box.top + half, box.right - half, box.bottom - half, corner - half, corner - half, border
    )
  }

  private companion object {
    const val MAX_STEP = 0.034f
  }
}
