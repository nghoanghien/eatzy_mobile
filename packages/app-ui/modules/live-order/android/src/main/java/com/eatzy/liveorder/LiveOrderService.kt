package com.eatzy.liveorder

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.ServiceCompat

/** Keeps the app going while it is not on screen. The live card is the notification that Android wants for it. */
class LiveOrderService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private val tick = object : Runnable {
    override fun run() {
      onTick?.invoke()
      handler.postDelayed(this, TICK_MS)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val card = card
    if (card == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    ServiceCompat.startForeground(
      this, Notifications.CARD_ID, Notifications.cardOf(this, card, true), ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
    )
    isRunning = true
    handler.removeCallbacks(tick)
    handler.postDelayed(tick, TICK_MS)
    return START_NOT_STICKY
  }

  /** Android 15 ends this kind of service after six hours. */
  override fun onTimeout(startId: Int, fgsType: Int) = stopSelf()

  /** The app was swiped away: nobody is left to follow the order. */
  override fun onTaskRemoved(rootIntent: Intent?) = stopSelf()

  override fun onDestroy() {
    handler.removeCallbacks(tick)
    isRunning = false
    super.onDestroy()
  }

  companion object {
    private const val TICK_MS = 5000L
    var onTick: (() -> Unit)? = null
    @Volatile var card: LiveCard? = null
    @Volatile var isRunning = false
      private set
  }
}
