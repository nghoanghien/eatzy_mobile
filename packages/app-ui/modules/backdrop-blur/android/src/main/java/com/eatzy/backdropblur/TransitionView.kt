package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.view.Choreographer
import android.view.MotionEvent
import android.view.SurfaceView
import android.view.TextureView
import android.view.VelocityTracker
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import com.facebook.react.R
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import com.facebook.react.uimanager.events.NativeGestureUtil
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.pow

/**
 * Slides or fades its only child in and out. React Native only says whether it is open: with the position in React as
 * well, any render on the way could put a closing sheet back to where it was, and `Animated` cannot prevent that.
 */
@SuppressLint("ViewConstructor")
class TransitionView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  private val onRest by EventDispatcher()

  /** A finger has pulled it down far enough. It is on its way out by then. */
  private val onPullAway by EventDispatcher()

  /** `bottom`, `right` or `fade`. */
  var kind = "bottom"
    set(value) {
      field = value
      apply()
    }
  var closedOpacity = 1f
    set(value) {
      field = value
      apply()
    }

  /** `fade`: how far to the right it is when closed, in dp. */
  var shift = 0f
  var stiffness = 100f
  var damping = 20f

  /** In milliseconds, instead of the spring. */
  var duration = 0f

  /** Does not wait for calm frames, see [waitForCalm]. */
  var isEager = false

  /** `bottom`: a finger can pull it down, from where nothing scrolls or from a list that is at its top. */
  var isPullable = false
  val state = OpenState(this) { setIsOpen(it) }
  private var isOpen = false

  /** 0: closed, 1: open. */
  private var progress = 0f
  private var speed = 0f
  private var from = 0f
  private var elapsed = 0f
  private var calmFramesToWait = 0
  private var waitingSince = 0L
  private var lastFrame = 0L
  private var isRunning = false
  private var hasReported = false
  private val slop = ViewConfiguration.get(context).scaledTouchSlop
  private var downX = 0f
  private var downY = 0f
  private var canPull = false
  private var isPulling = false

  /** The shade behind it goes along with it, as after a pull. */
  private var hasShade = false
  private var tracker: VelocityTracker? = null
  private val onFrame = Choreographer.FrameCallback { now -> step(now) }

  init {
    // The shadow of the child reaches out of it
    clipChildren = false
  }

  /** Touches next to the child belong to what is behind it. */
  override fun getPointerEvents() = PointerEvents.BOX_NONE

  private fun setIsOpen(value: Boolean) {
    if (isOpen == value) return
    isOpen = value
    from = progress
    elapsed = 0f
    hasReported = false
    isPulling = false
    hasShade = false
    run()
  }

  private fun target() = if (isOpen) 1f else 0f

  private fun run(isBack: Boolean = false) {
    if (isRunning || isPulling || !isAttachedToWindow || progress == target()) return
    isRunning = true
    lastFrame = 0L
    calmFramesToWait = if (isOpen && !isEager && !isBack) CALM_FRAMES else 0
    waitingSince = 0L
    // Shadows and round corners are drawn once, then only the picture of them moves
    setLayerType(LAYER_TYPE_HARDWARE, null)
    Choreographer.getInstance().postFrameCallback(onFrame)
  }

  private fun step(now: Long) {
    if (!isRunning) return
    if (calmFramesToWait > 0) {
      waitForCalm(now)
      apply()
      Choreographer.getInstance().postFrameCallback(onFrame)
      return
    }
    // A frame that came late must not make the sheet jump
    val passed = if (lastFrame == 0L) 1f / 60 else min((now - lastFrame) / 1e9f, MAX_STEP)
    lastFrame = now
    val isDone = if (duration > 0f) moveByTime(passed) else moveBySpring(passed)
    if (isDone) {
      progress = target()
      speed = 0f
      isRunning = false
      setLayerType(LAYER_TYPE_NONE, null)
    }
    apply()
    if (hasShade) shade()
    // Told a little early: React takes a while to answer, and the last few pixels are hardly seen
    if (!hasReported && (isDone || (isOpen && progress > NEARLY_OPEN))) {
      hasReported = true
      onRest(mapOf("isOpen" to isOpen))
    }
    if (!isDone) Choreographer.getInstance().postFrameCallback(onFrame)
  }

  /**
   * Opening something makes React change a lot at once, and the page behind is drawn into a picture. It starts to move
   * when that is over and the frames come in time again: moving meanwhile, it would halt right after the start.
   */
  private fun waitForCalm(now: Long) {
    if (waitingSince == 0L) waitingSince = now
    val isLate = lastFrame != 0L && now - lastFrame > LATE_FRAME_NS
    lastFrame = now
    val isReady = (getChildAt(0)?.height ?: 0) > 0
    if (isLate || !isReady) calmFramesToWait = CALM_FRAMES else calmFramesToWait--
    if (isReady && now - waitingSince > MAX_WAIT_NS) calmFramesToWait = 0
    if (calmFramesToWait == 0) lastFrame = 0L
  }

  private fun moveByTime(passed: Float): Boolean {
    elapsed += passed * 1000
    val t = (elapsed / duration).coerceIn(0f, 1f)
    val eased = when {
      isOpen -> 1 - (1 - t).pow(3)
      t < 0.5f -> 4 * t.pow(3)
      else -> 1 - (2 - 2 * t).pow(3) / 2
    }
    progress = from + (target() - from) * eased
    return t >= 1f
  }

  /** Ends where it is going, without swinging past it. */
  private fun moveBySpring(passed: Float): Boolean {
    val goal = target()
    val side = goal > progress
    var left = passed
    while (left > 0f) {
      val dt = min(left, 0.004f)
      speed += (stiffness * (goal - progress) - damping * speed) * dt
      progress += speed * dt
      left -= dt
    }
    val isPast = if (side) progress >= goal else progress <= goal
    return isPast || (abs(goal - progress) < 0.001f && abs(speed) < 0.02f)
  }

  private fun apply() {
    val child = getChildAt(0)
    val away = 1f - progress
    // What is outside of the screen is not drawn. One pixel of it has the whole sheet drawn before it starts to move
    val peek = if (calmFramesToWait > 0 && progress == 0f) 1f else 0f
    translationX = when (kind) {
      "right" -> (child?.width?.takeIf { it > 0 } ?: width) * away - peek
      "fade" -> shift * resources.displayMetrics.density * away
      else -> 0f
    }
    translationY = if (kind == "bottom") (child?.height?.takeIf { it > 0 } ?: height) * away - peek else 0f
    alpha = (closedOpacity + (1f - closedOpacity) * progress).coerceIn(0f, 1f)
  }

  override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
    if (!isPullable || kind != "bottom") return false
    when (event.actionMasked) {
      MotionEvent.ACTION_DOWN -> {
        downX = event.x
        downY = event.y
        canPull = isOpen && progress > NEARLY_OPEN && !isTakenAt(this, event.x, event.y)
      }
      MotionEvent.ACTION_POINTER_DOWN -> canPull = false
      MotionEvent.ACTION_MOVE -> {
        val down = event.y - downY
        if (!canPull || !isOpen || down <= slop || down < abs(event.x - downX) * 1.3f) return false
        canPull = false
        startPull(event)
        return true
      }
    }
    return false
  }

  /** Whether something under the finger moves by itself when that goes down. */
  private fun isTakenAt(group: ViewGroup, x: Float, y: Float): Boolean {
    for (i in 0 until group.childCount) {
      val child = group.getChildAt(i)
      if (child.visibility != VISIBLE || child.alpha == 0f) continue
      val inX = x + group.scrollX - child.left - child.translationX
      val inY = y + group.scrollY - child.top - child.translationY
      if (inX < 0 || inY < 0 || inX > child.width || inY > child.height) continue
      if (child.canScrollVertically(-1) || child is SurfaceView || child is TextureView) return true
      if (child.getTag(R.id.view_tag_native_id) == OWN_DRAG) return true
      if (child is ViewGroup && isTakenAt(child, inX, inY)) return true
    }
    return false
  }

  private fun startPull(event: MotionEvent) {
    isPulling = true
    Choreographer.getInstance().removeFrameCallback(onFrame)
    isRunning = false
    speed = 0f
    downY = event.y
    tracker = VelocityTracker.obtain()
    setLayerType(LAYER_TYPE_HARDWARE, null)
    // Whatever was pressed in it is not pressed any more
    NativeGestureUtil.notifyNativeGestureStarted(this, event)
    parent?.requestDisallowInterceptTouchEvent(true)
  }

  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(event: MotionEvent): Boolean {
    if (!isPulling) return false
    val size = (getChildAt(0)?.height ?: 0).toFloat()
    if (size <= 0f) return false
    // The view itself stands still, its picture moves: what counts is where the finger is on the screen
    val onScreen = MotionEvent.obtain(event).apply { setLocation(event.rawX, event.rawY) }
    tracker?.addMovement(onScreen)
    onScreen.recycle()
    when (event.actionMasked) {
      MotionEvent.ACTION_MOVE -> {
        pull(event, size)
        apply()
        shade()
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> endPull(event, size)
    }
    return true
  }

  private var rawFrom = Float.NaN

  private fun pull(event: MotionEvent, size: Float) {
    if (rawFrom.isNaN()) rawFrom = event.rawY
    progress = (1f - (event.rawY - rawFrom) / size).coerceIn(0f, 1f)
  }

  private fun endPull(event: MotionEvent, size: Float) {
    tracker?.computeCurrentVelocity(1000)
    val density = resources.displayMetrics.density
    val velocity = (tracker?.yVelocity ?: 0f) / density
    tracker?.recycle()
    tracker = null
    rawFrom = Float.NaN
    isPulling = false
    NativeGestureUtil.notifyNativeGestureEnded(this, event)
    val pulled = (1f - progress) * size / density
    val isAway = event.actionMasked == MotionEvent.ACTION_UP &&
      (velocity > FLING || (pulled > min(PULL_FAR, size / density * 0.3f) && velocity > -FLING / 3))
    speed = -velocity * density / size
    if (isAway) {
      onPullAway(mapOf())
      OpenState.tell(state.name, false)
      // Nobody else goes by this name
      if (isOpen) setIsOpen(false)
      return
    }
    hasShade = true
    if (progress < 1f) run(isBack = true) else setLayerType(LAYER_TYPE_NONE, null)
  }

  /** What lies behind it gets lighter with it. */
  private fun shade() {
    val around = parent as? ViewGroup ?: return
    for (i in 0 until around.childCount) {
      val other = around.getChildAt(i) as? TransitionView ?: continue
      if (other === this || other.kind != "fade" || !other.isOpen || other.isRunning) continue
      other.progress = progress
      other.apply()
    }
  }

  // React Native places the child. `ExpoView` is a `LinearLayout`, which would do that once more
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = apply()

  private val onChildLayout = View.OnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> if (!isRunning) apply() }

  override fun onViewAdded(child: View) {
    super.onViewAdded(child)
    child.addOnLayoutChangeListener(onChildLayout)
    apply()
  }

  override fun onViewRemoved(child: View) {
    child.removeOnLayoutChangeListener(onChildLayout)
    super.onViewRemoved(child)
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
    super.onDetachedFromWindow()
  }

  private companion object {
    /** `nativeID` of what can be dragged up and down in it. */
    const val OWN_DRAG = "own-drag"

    /** In dp a second, and in dp. */
    const val FLING = 900f
    const val PULL_FAR = 150f
    const val MAX_STEP = 0.034f
    const val NEARLY_OPEN = 0.988f
    const val CALM_FRAMES = 2
    const val LATE_FRAME_NS = 25_000_000L
    const val MAX_WAIT_NS = 120_000_000L
  }
}
