package com.eatzy.backdropblur

import android.content.Context
import android.graphics.Typeface
import android.util.Log
import com.facebook.react.common.assets.ReactFontManager
import kotlin.concurrent.thread

/**
 * The fonts in `assets/fonts` (see build.gradle), named as in the styles. All of them come from one thread, before React
 * Native draws any text: its table of fonts loses some when several threads write to it.
 */
object AppFonts {
  private const val FOLDER = "fonts"
  private var loading: Thread? = null

  fun load(context: Context) {
    if (loading != null) return
    val assets = context.applicationContext.assets
    loading = thread(name = "eatzy-fonts") {
      for (file in assets.list(FOLDER).orEmpty()) {
        try {
          val font = Typeface.createFromAsset(assets, "$FOLDER/$file")
          ReactFontManager.getInstance().setTypeface(file.substringBeforeLast('.'), Typeface.NORMAL, font)
        } catch (error: RuntimeException) {
          // React Native looks for it in the same folder when a text needs it
          Log.w("EatzyFonts", "Could not load $file", error)
        }
      }
    }
  }

  fun await() {
    loading?.join()
  }
}
