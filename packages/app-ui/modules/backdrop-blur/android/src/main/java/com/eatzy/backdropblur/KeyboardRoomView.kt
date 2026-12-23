package com.eatzy.backdropblur

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Rect
import android.text.Editable
import android.text.TextWatcher
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver.OnGlobalFocusChangeListener
import android.widget.EditText
import android.widget.ScrollView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.uimanager.PointerEvents
import com.facebook.react.uimanager.ReactPointerEventsView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.max
import kotlin.math.min

/**
 * Keeps what is being typed in above the keyboard. Nothing is laid out and React does not render while the keyboard
 * moves: with the height of the keyboard in styles, each frame of it cost more than a tenth of a second.
 *
 * - The field is in a list of its own (a form): the list gets room below its content, and scrolls to the field.
 * - Otherwise (a chat): the child that holds the field goes up with the keyboard, and the list next to it goes along.
 *
 * It only does something while one of its own fields has the focus.
 */
@SuppressLint("ViewConstructor")
class KeyboardRoomView(context: Context, appContext: AppContext) :
  ExpoView(context, appContext), ReactPointerEventsView {
  /** How far the child has gone up, once it has stopped: React needs it to know where that can be touched. */
  private val onLift by EventDispatcher()

  /** Kept free below the field of a form, in dp. */
  var spaceBelow = 0f

  private var input: EditText? = null
  private var list: ScrollView? = null

  /** `null` in a form. */
  private var lifted: View? = null

  /** Room below the content of the list. */
  private var room = 0
  private var keyboard = 0
  private var isMoving = false
  private var isListening = false
  private var goal = 0
  private var before = 0
  private var scrollFrom = 0
  private var scrollTo = 0
  private var liftFrom = 0f
  private var toldLift = 0f
  private val place = IntArray(2)
  private val box = Rect()

  init {
    clipChildren = false
  }

  /** Only what is in it takes touches. */
  override fun getPointerEvents() = PointerEvents.BOX_NONE

  // React Native places the children. `ExpoView` is a `LinearLayout`, which would do that once more
  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) =
    setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) = Unit

  private val onFocus = OnGlobalFocusChangeListener { _, next ->
    if (next is EditText && next !== input) {
      if (holds(next)) take(next) else release()
    } else if (input != null && next !== input && !isMoving && keyboard == 0) release()
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    viewTreeObserver.addOnGlobalFocusChangeListener(onFocus)
    (findFocus() as? EditText)?.let { take(it) }
  }

  override fun onDetachedFromWindow() {
    viewTreeObserver.removeOnGlobalFocusChangeListener(onFocus)
    release()
    super.onDetachedFromWindow()
  }

  private fun holds(view: View): Boolean {
    var up = view.parent
    while (up != null) {
      if (up === this) return true
      up = up.parent
    }
    return false
  }

  private fun take(next: EditText) {
    val sameList = input != null && listAround(next) === list && lifted == null
    if (!sameList) release()
    input?.removeTextChangedListener(onText)
    input = next
    next.addTextChangedListener(onText)
    list = listAround(next)
    lifted = null
    if (list == null) {
      lifted = childAround(next)
      list = listIn(this)
    }
    listen(true)
    keyboard = heightOf(ViewCompat.getRootWindowInsets(this))
    // From one field to the next the keyboard stays where it is
    if (keyboard > 0) post { if (input === next && !isMoving) settle(isSmooth = true) }
  }

  private fun release() {
    input?.removeTextChangedListener(onText)
    setRoom(0)
    lifted?.translationY = 0f
    tellLift(0f)
    if (input != null) post { if (input == null) listen(false) }
    input = null
    list = null
    lifted = null
    keyboard = 0
    isMoving = false
  }

  private fun listen(value: Boolean) {
    if (isListening == value) return
    isListening = value
    ViewCompat.setWindowInsetsAnimationCallback(this, if (value) onKeyboard else null)
    ViewCompat.setOnApplyWindowInsetsListener(this, if (value) onInsets else null)
  }

  private fun listAround(view: View): ScrollView? {
    var up = view.parent
    while (up != null && up !== this) {
      if (up is ScrollView) return up
      up = up.parent
    }
    return null
  }

  private fun childAround(view: View): View? {
    var at: View = view
    while (at.parent !== this) at = at.parent as? View ?: return null
    return at
  }

  private fun listIn(group: ViewGroup): ScrollView? {
    for (i in 0 until group.childCount) {
      val child = group.getChildAt(i)
      if (child is ScrollView) return child
      if (child is ViewGroup) listIn(child)?.let { return it }
    }
    return null
  }

  private fun heightOf(insets: WindowInsetsCompat?) = insets?.getInsets(WindowInsetsCompat.Type.ime())?.bottom ?: 0

  /** How much of a view a keyboard of that height covers, from below. */
  private fun coveredOf(view: View, height: Int): Int {
    if (height == 0) return 0
    view.getLocationInWindow(place)
    val bottom = place[1] - view.translationY + view.height
    return max(0, (bottom - (rootView.height - height)).toInt())
  }

  private fun setRoom(value: Int) {
    val list = list ?: return
    if (room == value) return
    room = value
    // The list goes on behind the field and the keyboard
    list.clipToPadding = false
    list.setPadding(list.paddingLeft, list.paddingTop, list.paddingRight, value)
  }

  private fun lastScroll(room: Int): Int {
    val list = list ?: return 0
    return max(0, (list.getChildAt(0)?.height ?: 0) - (list.height - list.paddingTop - room))
  }

  /** Where the list of a form has to be for the field, or the line being typed, to be seen. */
  private fun scrollForField(): Int {
    val list = list ?: return 0
    val input = input ?: return 0
    val now = list.scrollY
    if (list.childCount == 0) return now
    input.getDrawingRect(box)
    // A field that scrolls by itself
    box.offsetTo(0, 0)
    list.offsetDescendantRectToMyCoords(input, box)
    val space = list.height - room
    val gap = min((spaceBelow * resources.displayMetrics.density).toInt(), space / 3)
    val fits = box.height() + gap <= space
    val bottom = if (fits) box.bottom else min(box.bottom, box.top + caretBottom(input))
    var next = now
    if (bottom + gap > next + space) next = bottom + gap - space
    if (fits && box.top < next) next = box.top - gap / 4
    return next.coerceIn(0, lastScroll(room))
  }

  private fun caretBottom(input: EditText): Int {
    val layout = input.layout ?: return input.height
    val line = layout.getLineForOffset(max(0, input.selectionEnd))
    return layout.getLineBottom(line) + input.totalPaddingTop - input.scrollY
  }

  private val onText = object : TextWatcher {
    override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) = Unit
    override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) = Unit

    /** The field may have grown by a line. */
    override fun afterTextChanged(s: Editable?) {
      if (lifted != null || isMoving || keyboard == 0) return
      postDelayed({ if (!isMoving && keyboard > 0 && lifted == null) scrollSmoothly(scrollForField()) }, GROW_MS)
    }
  }

  private fun scrollSmoothly(y: Int) {
    val list = list ?: return
    if (list.scrollY != y) list.smoothScrollTo(0, y)
  }

  /** Everything where it belongs with the keyboard as it is now. */
  private fun settle(isSmooth: Boolean) {
    val list = list
    val lifted = lifted
    if (lifted != null) {
      val lift = coveredOf(lifted, keyboard)
      val by = lift - room
      setRoom(lift)
      lifted.translationY = -lift.toFloat()
      if (by != 0 && list != null) list.scrollTo(0, (list.scrollY + by).coerceIn(0, lastScroll(room)))
      tellLift(lift.toFloat())
    } else if (list != null) {
      setRoom(coveredOf(list, keyboard))
      val y = if (keyboard > 0) scrollForField() else min(list.scrollY, lastScroll(0))
      if (isSmooth) scrollSmoothly(y) else list.scrollTo(0, y)
    }
  }

  private fun tellLift(px: Float) {
    if (toldLift == px) return
    toldLift = px
    onLift(mapOf("lift" to px / resources.displayMetrics.density))
  }

  private val onInsets = androidx.core.view.OnApplyWindowInsetsListener { view, insets ->
    // Another keyboard, or its row of suggestions: that changes without a movement
    val next = heightOf(insets)
    if (!isMoving && input != null && next != keyboard && next > 0 && keyboard > 0) {
      keyboard = next
      settle(isSmooth = true)
    }
    ViewCompat.onApplyWindowInsets(view, insets)
  }

  private val onKeyboard = object : WindowInsetsAnimationCompat.Callback(DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
    private fun isIt(animation: WindowInsetsAnimationCompat) =
      input != null && animation.typeMask and WindowInsetsCompat.Type.ime() != 0

    override fun onPrepare(animation: WindowInsetsAnimationCompat) {
      if (isIt(animation)) isMoving = true
    }

    override fun onStart(
      animation: WindowInsetsAnimationCompat,
      bounds: WindowInsetsAnimationCompat.BoundsCompat,
    ): WindowInsetsAnimationCompat.BoundsCompat {
      if (!isIt(animation)) return bounds
      before = keyboard
      goal = heightOf(ViewCompat.getRootWindowInsets(this@KeyboardRoomView))
      val list = list
      val lifted = lifted
      scrollFrom = list?.scrollY ?: 0
      liftFrom = -(lifted?.translationY ?: 0f)
      // All of the room from the start: with more of it in each frame, each would be laid out again
      if (goal > 0) (lifted ?: list)?.let { setRoom(coveredOf(it, goal)) }
      scrollTo = when {
        lifted != null -> 0
        goal > 0 -> scrollForField()
        else -> min(scrollFrom, lastScroll(0))
      }
      return bounds
    }

    override fun onProgress(
      insets: WindowInsetsCompat,
      running: MutableList<WindowInsetsAnimationCompat>,
    ): WindowInsetsCompat {
      if (!isMoving || running.none { isIt(it) }) return insets
      val now = heightOf(insets)
      val list = list
      val lifted = lifted
      if (lifted != null) {
        val lift = coveredOf(lifted, now)
        lifted.translationY = -lift.toFloat()
        list?.scrollTo(0, (scrollFrom + lift - liftFrom).toInt().coerceIn(0, lastScroll(lift)))
      } else if (list != null && goal != before && scrollFrom != scrollTo) {
        val part = ((now - before).toFloat() / (goal - before)).coerceIn(0f, 1f)
        list.scrollTo(0, scrollFrom + ((scrollTo - scrollFrom) * part).toInt())
      }
      return insets
    }

    override fun onEnd(animation: WindowInsetsAnimationCompat) {
      if (!isIt(animation)) return
      isMoving = false
      keyboard = heightOf(ViewCompat.getRootWindowInsets(this@KeyboardRoomView))
      if (keyboard > 0) {
        val lifted = lifted
        if (lifted != null) tellLift(-lifted.translationY)
        // The sheet around it may have moved meanwhile
        else settle(isSmooth = true)
        return
      }
      setRoom(0)
      lifted?.translationY = 0f
      tellLift(0f)
      if (input?.hasFocus() != true) release()
    }
  }

  private companion object {
    /** By then React has laid out the field anew. */
    const val GROW_MS = 60L
  }
}
