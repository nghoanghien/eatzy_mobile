package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BlendMode
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RecordingCanvas
import android.graphics.RenderNode
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import android.view.ViewTreeObserver
import androidx.annotation.RequiresApi
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.lang.ref.WeakReference
import kotlin.math.ceil

/**
 * Same picture as CSS `backdrop-filter: blur()`, on Android 10 and up. `RenderEffect` only exists from Android 12 and
 * the usual libraries redraw the page with the CPU below that, so the blur is built out of small GPU layers instead:
 * the page is shrunk about 16 times ([BackdropSnapshot]), mirrored at the edges as Chrome does, then averaged three
 * times over.
 */
@SuppressLint("ViewConstructor")
class BackdropBlurView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ViewTreeObserver.OnPreDrawListener {
  /** Standard deviation in dp, the number that CSS `blur()` takes. */
  var radius = 24f
    set(value) {
      field = value
      lastVersion = -1
      invalidate()
    }

  /**
   * Which page lies behind. A new picture of it takes a few frames, in which the colors of the page before would still
   * be there, so the last picture of every page is kept for the moment it comes back.
   */
  var page = 0
    set(value) {
      if (field == value) return
      field = value
      handler.removeCallbacks(keepPicture)
      isKeeping = false
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) pictures[value]?.let { blur?.record(it) }
      lastVersion = -1
      invalidate()
    }
  private val pictures = HashMap<Int, Bitmap>()
  private var latest: Bitmap? = null
  private var isKeeping = false
  private val keepPicture = Runnable {
    isKeeping = false
    // A copy, as the picture itself goes back to the renderer
    latest?.copy(Bitmap.Config.ARGB_8888, false)?.let { pictures[page] = it }
  }

  private val handler = Handler(Looper.getMainLooper())
  private val blur = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) LayeredBlur() else null
  private var snapshot: BackdropSnapshot? = null
  private val own = IntArray(2)
  private val other = IntArray(2)
  private var lastX = 0
  private var lastY = 0
  private var lastSource: WeakReference<BackdropSourceView>? = null
  private var lastVersion = -1
  private var lastTaken = 0L
  private var isWaiting = false
  private val lookAgain = Runnable {
    isWaiting = false
    invalidate()
  }

  init {
    setWillNotDraw(false)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnPreDrawListener(this)
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnPreDrawListener(this)
    letGo()
    super.onDetachedFromWindow()
  }

  /**
   * In the background the system may take the GPU back from the app. The window gets a new surface when it returns, but
   * the renderer of the snapshot does not, and drawing without one ends the app. So it goes with the window, and the
   * last picture that was copied stays until there is a new one.
   */
  override fun onWindowVisibilityChanged(visibility: Int) {
    super.onWindowVisibilityChanged(visibility)
    if (visibility == VISIBLE) {
      invalidate()
      return
    }
    letGo()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) pictures[page]?.let { blur?.record(it) }
  }

  private fun letGo() {
    handler.removeCallbacksAndMessages(null)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) snapshot?.release()
    snapshot = null
    latest = null
    isKeeping = false
    isWaiting = false
    lastVersion = -1
  }

  /** Any change on screen passes here first. */
  override fun onPreDraw(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || blur == null) return true
    val source = BackdropSourceView.behind(this)
    if (source?.content == null || width == 0 || height == 0) return true
    if (source !== lastSource?.get()) {
      lastSource = WeakReference(source)
      lastVersion = -1
    }
    getLocationInWindow(own)
    source.getLocationInWindow(other)
    val x = own[0] - other[0]
    val y = own[1] - other[1]
    if (source.version == lastVersion && x == lastX && y == lastY) return true
    if (y >= source.height || y + height <= 0 || !isSeen()) return true
    val now = SystemClock.uptimeMillis()
    // Each picture draws the page once more. Not the first one, nor when the glass itself has moved
    val left = lastTaken + source.refreshMs - now
    if (left > 0 && lastVersion != -1 && x == lastX && y == lastY) {
      if (!isWaiting) {
        isWaiting = true
        handler.postDelayed(lookAgain, left)
      }
      return true
    }
    lastTaken = now
    lastVersion = source.version
    lastX = x
    lastY = y
    // Right after this frame: the window must be the first to take in what has changed, or it would not redraw it
    handler.postAtFrontOfQueue { takeSnapshot(source) }
    return true
  }

  private fun isSeen(): Boolean {
    if (!isShown) return false
    var view: View? = this
    while (view != null) {
      if (view.alpha <= 0f || (view is MorphView && view.isAway())) return false
      view = view.parent as? View
    }
    return true
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun takeSnapshot(source: BackdropSourceView) {
    val content = source.content
    if (blur == null || !isAttachedToWindow || windowVisibility != VISIBLE || content == null || !content.hasDisplayList()) return
    val scale = (radius * resources.displayMetrics.density / LayeredBlur.SMALL_SIGMA).coerceAtLeast(1f)
    val columns = ceil(width / scale).toInt().coerceAtLeast(LayeredBlur.MARGIN)
    val rows = ceil(height / scale).toInt().coerceAtLeast(LayeredBlur.MARGIN)
    var target = snapshot
    if (target == null || target.columns != columns || target.rows != rows) {
      target?.release()
      pictures.clear()
      target = BackdropSnapshot(columns, rows, handler) { picture ->
        blur.record(picture)
        invalidate()
        latest = picture
        if (!isKeeping) {
          isKeeping = true
          handler.postDelayed(keepPicture, KEEP_EVERY_MS)
        }
      }
      snapshot = target
    }
    if (!target.take(content, lastX.toFloat(), lastY.toFloat(), width, height)) {
      // Skipped by the system: once more with the next frame
      lastVersion = -1
      invalidate()
    }
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q || !canvas.isHardwareAccelerated) return
    blur?.draw(canvas, width, height)
  }

  private companion object {
    /** Not every picture: copying one back from the GPU takes a moment. */
    const val KEEP_EVERY_MS = 600L
  }
}

@RequiresApi(Build.VERSION_CODES.Q)
internal inline fun RenderNode.record(width: Int, height: Int, block: RecordingCanvas.() -> Unit) {
  setPosition(0, 0, width, height)
  val canvas = beginRecording()
  try {
    canvas.block()
  } finally {
    endRecording()
  }
}

@RequiresApi(Build.VERSION_CODES.Q)
private class LayeredBlur {
  private val mirrored = RenderNode("blur-mirrored")
  private val passes = List(OFFSETS.size) { RenderNode("blur-pass-$it") }
  private val smooth = Paint(Paint.FILTER_BITMAP_FLAG)
  private var columns = 0
  private var rows = 0

  init {
    // Drawn four times over each other, each adding a quarter of the light
    val share = Paint().apply {
      alpha = 64
      blendMode = BlendMode.PLUS
    }
    mirrored.setUseCompositingLayer(true, share)
    passes.forEachIndexed { i, node -> node.setUseCompositingLayer(true, if (i == passes.lastIndex) null else share) }
  }

  /**
   * [picture] has to be a bitmap. As a `RenderNode` it would work as well, but the renderer walks through a node once
   * for each time it is drawn, and 9 x 4 x 4 x 4 walks through the whole page took over a second per frame.
   */
  fun record(picture: Bitmap) {
    columns = picture.width
    rows = picture.height
    val fullWidth = columns + 2 * MARGIN
    val fullHeight = rows + 2 * MARGIN
    mirrored.record(fullWidth, fullHeight) {
      translate(MARGIN.toFloat(), MARGIN.toFloat())
      for (i in -1..1) for (j in -1..1) {
        save()
        translate((i * columns).toFloat(), (j * rows).toFloat())
        scale(if (i == 0) 1f else -1f, if (j == 0) 1f else -1f, columns / 2f, rows / 2f)
        drawBitmap(picture, 0f, 0f, smooth)
        restore()
      }
    }
    var previous = mirrored
    passes.forEachIndexed { i, node ->
      val from = previous
      node.record(fullWidth, fullHeight) {
        for (dx in SIDES) for (dy in SIDES) {
          save()
          translate(dx * OFFSETS[i], dy * OFFSETS[i])
          drawRenderNode(from)
          restore()
        }
      }
      previous = node
    }
  }

  fun draw(canvas: Canvas, width: Int, height: Int) {
    if (columns == 0) return
    canvas.save()
    canvas.clipRect(0, 0, width, height)
    canvas.scale(width / columns.toFloat(), height / rows.toFloat())
    canvas.translate(-MARGIN.toFloat(), -MARGIN.toFloat())
    canvas.drawRenderNode(passes.last())
    canvas.restore()
  }

  companion object {
    /** Together they spread as a Gaussian of [SMALL_SIGMA] does: the squares add up to 4.5 squared. */
    val OFFSETS = floatArrayOf(1.5f, 2.5f, 3.5f)
    val SIDES = floatArrayOf(-1f, 1f)
    const val SMALL_SIGMA = 4.5f
    /** Must hold all the offsets. */
    const val MARGIN = 8
  }
}
