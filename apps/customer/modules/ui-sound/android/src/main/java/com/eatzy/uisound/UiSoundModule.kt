package com.eatzy.uisound

import android.media.AudioAttributes
import android.media.SoundPool
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Short sounds that answer a tap. They lie decoded in memory, so they start at once, and they count as sounds of the
 * interface: silent and vibrate mode mute them and music goes on playing.
 */
class UiSoundModule : Module() {
  private val files = mapOf(
    "tap" to R.raw.ui_tap,
    "open" to R.raw.ui_open,
    "close" to R.raw.ui_close,
    "count1" to R.raw.ui_count1,
    "count2" to R.raw.ui_count2,
    "count3" to R.raw.ui_count3,
    "count4" to R.raw.ui_count4,
    "count5" to R.raw.ui_count5,
    "count6" to R.raw.ui_count6,
    "added" to R.raw.ui_added,
    "removed" to R.raw.ui_removed,
    "like" to R.raw.ui_like,
    "unlike" to R.raw.ui_unlike,
    "tick" to R.raw.ui_tick,
    "slideBack" to R.raw.ui_slide_back,
    "confirmed" to R.raw.ui_confirmed,
    "ordered" to R.raw.ui_ordered,
    "sent" to R.raw.ui_sent,
    "received" to R.raw.ui_received,
    "success" to R.raw.ui_success,
    "warning" to R.raw.ui_warning,
    "error" to R.raw.ui_error,
  )

  private var pool: SoundPool? = null
  private var ids = emptyMap<String, Int>()

  override fun definition() = ModuleDefinition {
    Name("EatzyUiSound")

    OnCreate {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
      val sounds = SoundPool.Builder().setMaxStreams(4).setAudioAttributes(attributes).build()
      pool = sounds
      // Decoded on a thread of the pool
      ids = files.mapValues { (_, file) -> sounds.load(context, file, 1) }
    }

    OnDestroy {
      pool?.release()
      pool = null
    }

    Function("play") { name: String, volume: Float ->
      val id = ids[name] ?: 0
      pool?.play(id, volume, volume, 1, 0, 1f) ?: 0
    }
  }
}
