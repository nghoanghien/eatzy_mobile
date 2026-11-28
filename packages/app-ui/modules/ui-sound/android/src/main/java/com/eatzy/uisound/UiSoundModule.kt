package com.eatzy.uisound

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Short sounds that answer a tap. They lie decoded in memory, so they start at once, and music goes on playing. They are
 * as loud as media, for that is what the volume keys change: the sounds of the system stay quiet whatever one presses.
 * Media also plays in silent and vibrate mode, so that is checked here.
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
    "grab" to R.raw.ui_grab,
    "tick" to R.raw.ui_tick,
    "slideBack" to R.raw.ui_slide_back,
    "confirmed" to R.raw.ui_confirmed,
    "ordered" to R.raw.ui_ordered,
    "sent" to R.raw.ui_sent,
    "received" to R.raw.ui_received,
    "ping" to R.raw.ui_ping,
    "found" to R.raw.ui_found,
    "success" to R.raw.ui_success,
    "warning" to R.raw.ui_warning,
    "error" to R.raw.ui_error,
  )

  private var audio: AudioManager? = null
  private var pool: SoundPool? = null
  private var ids = emptyMap<String, Int>()

  override fun definition() = ModuleDefinition {
    Name("EatzyUiSound")

    OnCreate {
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_MEDIA)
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
      val isAllowed = audio?.ringerMode == AudioManager.RINGER_MODE_NORMAL
      if (isAllowed) pool?.play(ids[name] ?: 0, volume, volume, 1, 0, 1f) ?: 0 else 0
    }
  }
}
