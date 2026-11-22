package com.eatzy.backdropblur

import android.view.View

/**
 * Whether something that moves is open. React says so with a prop, but only after it has rendered, which can take half
 * a second. So a tap may [tell] it ahead of that, and React then only confirms.
 */
class OpenState(private val view: View, private val set: (Boolean) -> Unit) {
  /** All that share a name are told together: a sheet and the shade behind it. */
  var name = ""

  /** What React said last. */
  private var asked = false

  /** What a tap said, until React says the same. */
  private var told: Boolean? = null

  /** React never agreed, so the tap did not change anything there. */
  private val giveIn = Runnable {
    told = null
    set(asked)
  }

  fun ask(value: Boolean) {
    asked = value
    if (told == null) return set(value)
    if (told != value) return
    told = null
    view.removeCallbacks(giveIn)
  }

  private fun tell(value: Boolean) {
    if (told == null && asked == value) return
    told = value
    view.removeCallbacks(giveIn)
    view.postDelayed(giveIn, PATIENCE_MS)
    set(value)
  }

  fun onAttached() {
    all.add(this)
  }

  fun onDetached() {
    all.remove(this)
    view.removeCallbacks(giveIn)
    told = null
  }

  companion object {
    private const val PATIENCE_MS = 3000L

    /** Those on the screen. For the UI thread only. */
    private val all = LinkedHashSet<OpenState>()

    fun tell(name: String, value: Boolean) = all.filter { it.name == name }.forEach { it.tell(value) }
  }
}
