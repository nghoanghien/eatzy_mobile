package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.Bitmap
import android.graphics.BlurMaskFilter
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Process
import android.os.SystemClock
import android.view.Choreographer
import android.view.MotionEvent
import android.view.SurfaceControl
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.ViewGroup
import android.view.animation.PathInterpolator

/** What differs from app to app. */
private class SplashLook(val tagline: String, val color: Int, val glow: Int)

private fun lookOf(packageName: String): SplashLook {
  val green = Color.parseColor("#78C841")
  val lime = Color.parseColor("#B4E50D")
  val black = Color.parseColor("#0B0C0E")
  val leaf = Color.parseColor("#84CC16")
  return when {
    "driver" in packageName -> SplashLook("DRIVER", black, leaf)
    "restaurant" in packageName -> SplashLook("FOR RESTAURANTS", green, lime)
    "superadmin" in packageName -> SplashLook("SUPER ADMIN", black, leaf)
    else -> SplashLook("DISCOVER AMAZING FOOD", green, lime)
  }
}

/**
 * The opening screen, it comes in as `SplashScreen` on the web does. It is there from the moment the app starts and draws
 * on a surface and a thread of its own: while the pages are built below it neither the UI thread nor React has any time
 * left, and a splash that needs them stands still.
 *
 * It draws without the GPU, and only what moves: that is shared with the pages, which took seconds longer next to a
 * splash that kept it busy.
 */
@SuppressLint("ViewConstructor")
class SplashView private constructor(activity: Activity) : SurfaceView(activity), SurfaceHolder.Callback {
  private val look = lookOf(activity.packageName)
  private val dp = resources.displayMetrics.density
  private val worker = HandlerThread("eatzy-splash", Process.THREAD_PRIORITY_DISPLAY).apply { start() }
  private val handler = Handler(worker.looper)

  // For the worker only
  private var painter: SplashPainter? = null
  private var hasSurface = false
  private var startedAt = 0L
  private var leavingAt = 0L
  private var isDrawn = false

  @Volatile private var isWanted = true

  init {
    setZOrderOnTop(true)
    holder.setFormat(PixelFormat.TRANSLUCENT)
    holder.addCallback(this)
  }

  /** Nothing below can be touched before it can be seen. */
  @SuppressLint("ClickableViewAccessibility")
  override fun onTouchEvent(event: MotionEvent) = isWanted

  override fun surfaceCreated(holder: SurfaceHolder) = Unit

  override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
    val fonts = context.applicationContext
    handler.post {
      painter = SplashPainter(fonts, look, dp, width.toFloat(), height.toFloat())
      isDrawn = false
      val isFirst = !hasSurface
      hasSurface = true
      if (isFirst) draw()
    }
  }

  override fun surfaceDestroyed(holder: SurfaceHolder) {
    // Nobody may draw on it once this has returned
    val gone = java.util.concurrent.CountDownLatch(1)
    if (handler.post { hasSurface = false; gone.countDown() }) {
      gone.await(500, java.util.concurrent.TimeUnit.MILLISECONDS)
    }
  }

  private fun draw() {
    val picture = painter ?: return
    if (!hasSurface) return
    val now = SystemClock.uptimeMillis()
    if (startedAt == 0L) startedAt = now
    val age = now - startedAt
    if (leavingAt == 0L && ((!isWanted && age >= VISIBLE_MS) || age >= LIMIT_MS)) {
      leavingAt = now
      isWanted = false
    }
    val left = if (leavingAt == 0L) 1f else 1f - (now - leavingAt) / LEAVE_MS.toFloat()
    if (left < 1f && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      if (surfaceControl.isValid) SurfaceControl.Transaction().setAlpha(surfaceControl, left).apply()
    } else {
      val canvas = try {
        holder.surface.lockCanvas(if (isDrawn && left == 1f) picture.moving(age) else null)
      } catch (_: RuntimeException) {
        // The surface went away in the meantime
        null
      }
      if (canvas != null) {
        try {
          if (left < 1f) canvas.drawColor(Color.TRANSPARENT, PorterDuff.Mode.CLEAR)
          if (left > 0f) picture.draw(canvas, age, left)
        } finally {
          holder.surface.unlockCanvasAndPost(canvas)
        }
        isDrawn = true
      }
    }
    if (left > 0f) return Choreographer.getInstance().postFrameCallback { draw() }
    // The UI thread may be busy for a while
    tellGone()
    post { remove() }
  }

  /**
   * React is done with the first page then, but it is not on the screen yet: it is a few frames later, however long the
   * UI thread takes for those.
   */
  private fun leaveOnceDrawn() {
    var frames = 0
    lateinit var onFrame: Choreographer.FrameCallback
    onFrame = Choreographer.FrameCallback {
      if (++frames >= DRAWN_FRAMES) isWanted = false
      else Choreographer.getInstance().postFrameCallback(onFrame)
    }
    Choreographer.getInstance().postFrameCallback(onFrame)
  }

  private var isGone = false
  private var onGone: (() -> Unit)? = null

  /** Calls back once nothing of it can be seen, at once if that is so already. */
  private fun whenGone(call: () -> Unit) {
    synchronized(this) {
      if (!isGone) {
        onGone = call
        return
      }
    }
    call()
  }

  private fun tellGone() {
    val call = synchronized(this) {
      isGone = true
      onGone.also { onGone = null }
    }
    call?.invoke()
  }

  private fun remove() {
    tellGone()
    if (current === this) current = null
    (parent as? ViewGroup)?.removeView(this)
    worker.quitSafely()
  }

  companion object {
    /** The logo, the name and the bar have come in by then. */
    private const val VISIBLE_MS = 1300L
    private const val LEAVE_MS = 600L
    private const val DRAWN_FRAMES = 3

    /** Goes by itself then, in case the app never says that it is ready. */
    private const val LIMIT_MS = 9000L

    @Volatile private var current: SplashView? = null

    fun show(activity: Activity) {
      current?.remove()
      val splash = SplashView(activity)
      current = splash
      // Over the whole window, the bars of the system included
      (activity.window.decorView as ViewGroup).addView(
        splash,
        ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT),
      )
    }

    fun hide(onGone: () -> Unit) {
      val splash = current ?: return onGone()
      splash.whenGone(onGone)
      splash.post { splash.leaveOnceDrawn() }
    }

    fun drop(activity: Activity) {
      current?.takeIf { it.context === activity }?.remove()
    }
  }
}

/** Sizes in dp, as in the classes of the web. */
private class SplashPainter(
  context: Context,
  private val look: SplashLook,
  private val dp: Float,
  private val width: Float,
  private val height: Float,
) {
  private val headline = Typeface.createFromAsset(context.assets, "fonts/Antonio-Bold.ttf")
  private val body = Typeface.createFromAsset(context.assets, "fonts/Inter-Medium.ttf")

  private val paper = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE }
  private val letters = text(headline, 48f, -0.05f, look.color)
  private val name = text(headline, 36f, 0.025f, Color.WHITE)
  private val tagline = text(body, 14f, 0.1f, Color.WHITE)
  private val lights = listOf(
    // The middle, and half the size
    light(Color.WHITE, width + (150 - 240) * dp, (240 - 150) * dp, 240 * dp),
    light(look.glow, (210 - 150) * dp, height + (150 - 210) * dp, 210 * dp),
  )
  private val shadow = shadow()

  /** What stands still. */
  private val ground = Bitmap.createBitmap(width.toInt(), height.toInt(), Bitmap.Config.ARGB_8888).also {
    val canvas = Canvas(it)
    canvas.drawColor(look.color)
    for (light in lights) canvas.drawCircle(light.x, light.y, light.radius, light.paint)
  }
  private val copy = Paint()

  /** What has to be drawn again at this age. */
  fun moving(age: Long): Rect {
    val area = Rect()
    if (age < LOGO_MS + SETTLE_MS) {
      area.union(0, (height / 2 - 220 * dp).toInt(), width.toInt(), (height / 2 + 220 * dp).toInt())
    }
    if (age >= BAR_AT_MS) {
      val half = (32 * dp).toInt()
      val middle = width.toInt() / 2
      area.union(middle - half, (height - 56 * dp).toInt(), middle + half, (height - 46 * dp).toInt())
    }
    return area
  }

  private val quad = { t: Float -> 1 - (1 - t) * (1 - t) }
  private val cubic = { t: Float -> 1 - (1 - t) * (1 - t) * (1 - t) }
  private val inOut = PathInterpolator(0.42f, 0f, 0.58f, 1f)

  private fun text(font: Typeface, size: Float, spacing: Float, ink: Int) =
    Paint(Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG).apply {
      typeface = font
      textSize = size * dp
      letterSpacing = spacing
      color = ink
      textAlign = Paint.Align.CENTER
    }

  private class Light(val x: Float, val y: Float, val radius: Float, val paint: Paint)

  private fun light(color: Int, x: Float, y: Float, radius: Float): Light {
    val strong = Color.argb(15, Color.red(color), Color.green(color), Color.blue(color))
    val none = Color.argb(0, Color.red(color), Color.green(color), Color.blue(color))
    val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.DITHER_FLAG)
    paint.shader =
      RadialGradient(x, y, radius, intArrayOf(strong, strong, none), floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP)
    return Light(x, y, radius, paint)
  }

  /** `0 25px 50px rgba(0,0,0,0.25)`, blurred once. */
  private fun shadow(): Bitmap {
    val room = ROOM * dp
    val side = (BADGE * dp + 2 * room).toInt()
    val picture = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(64, 0, 0, 0)
      maskFilter = BlurMaskFilter(43 * dp, BlurMaskFilter.Blur.NORMAL)
    }
    Canvas(picture).drawRoundRect(room, room, side - room, side - room, ROUND * dp, ROUND * dp, paint)
    return picture
  }

  private fun part(age: Long, delay: Long, duration: Long) = ((age - delay) / duration.toFloat()).coerceIn(0f, 1f)

  fun draw(canvas: Canvas, age: Long, alpha: Float) {
    if (alpha < 1f) canvas.saveLayerAlpha(0f, 0f, width, height, (alpha * 255).toInt()) else canvas.save()
    canvas.drawBitmap(ground, 0f, 0f, copy)
    if (canvas.quickReject(0f, height / 2 - 220 * dp, width, height / 2 + 220 * dp, Canvas.EdgeType.AA)) Unit
    else drawLogo(canvas, quad(part(age, 0, 500)), cubic(part(age, 300, LOGO_MS - 300)))
    drawBar(canvas, quad(part(age, BAR_AT_MS, 800)), age)
    canvas.restore()
  }

  private fun drawLogo(canvas: Canvas, logo: Float, title: Float) {
    if (logo <= 0f) return
    val x = width / 2
    val y = height / 2
    // Badge 112, space 32, name 40, space 4, tagline 20
    val top = y - 104 * dp
    if (logo < 1f) {
      canvas.saveLayerAlpha(0f, y - 220 * dp, width, y + 220 * dp, (logo * 255).toInt())
    } else canvas.save()
    canvas.scale(0.8f + 0.2f * logo, 0.8f + 0.2f * logo, x, y)

    val half = BADGE / 2 * dp
    canvas.save()
    canvas.translate(x, top + half)
    canvas.rotate(3f)
    canvas.drawBitmap(shadow, -shadow.width / 2f, -shadow.height / 2f + 25 * dp, null)
    canvas.drawRoundRect(-half, -half, half, half, ROUND * dp, ROUND * dp, paper)
    write(canvas, "EZ", letters, 0f, 0f)
    canvas.restore()

    val drop = 20 * (1 - title) * dp
    name.alpha = (title * 255).toInt()
    tagline.alpha = (title * 0.8f * 255).toInt()
    write(canvas, "EATZY", name, x, top + 164 * dp + drop)
    write(canvas, look.tagline, tagline, x, top + 198 * dp + drop)
    canvas.restore()
  }

  /** Around the middle of its capitals. */
  private fun write(canvas: Canvas, text: String, paint: Paint, x: Float, middle: Float) {
    paint.getTextBounds(text, 0, 1, bounds)
    canvas.drawText(text, x, middle - bounds.exactCenterY(), paint)
  }

  private val bounds = Rect()

  private fun drawBar(canvas: Canvas, bar: Float, age: Long) {
    if (bar <= 0f) return
    val whole = 60 * dp
    val left = (width - whole * bar) / 2
    val right = left + whole * bar
    val bottom = height - 48 * dp
    val top = bottom - 6 * dp
    paper.alpha = (bar * 0.2f * 255).toInt()
    canvas.drawRoundRect(left, top, right, bottom, 3 * dp, 3 * dp, paper)
    paper.alpha = (bar * 255).toInt()
    val at = left + whole * (2 * inOut.getInterpolation(age % 1500 / 1500f) - 1)
    if (at < right && at + whole > left) {
      canvas.drawRoundRect(maxOf(at, left), top, minOf(at + whole, right), bottom, 3 * dp, 3 * dp, paper)
    }
    paper.alpha = 255
  }

  private companion object {
    const val BADGE = 112f
    const val ROUND = 28f

    /** The name is there by then. */
    const val LOGO_MS = 700L

    /** Every buffer of the surface gets the last picture. */
    const val SETTLE_MS = 150L
    const val BAR_AT_MS = 500L

    /** Around the badge, for its shadow. */
    const val ROOM = 90f
  }
}
