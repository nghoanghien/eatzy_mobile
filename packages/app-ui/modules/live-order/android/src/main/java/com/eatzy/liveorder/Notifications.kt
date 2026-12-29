package com.eatzy.liveorder

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class LiveCard : Record {
  @Field val title: String = ""
  @Field val status: String = ""
  @Field val detail: String = ""
  @Field val short: String = ""
  @Field val step: Int = 0
  @Field val steps: Int = 0
  @Field val tint: String = "#84CC16"
  @Field val endsAt: Double? = null
  @Field val url: String = ""
}

class News : Record {
  @Field val id: String = ""
  @Field val title: String = ""
  @Field val body: String = ""
  @Field val url: String = ""
}

internal object Notifications {
  const val CARD_ID = 7301
  private const val CARD_CHANNEL = "eatzy-live"
  private const val NEWS_CHANNEL = "eatzy-news"

  fun manager(context: Context): NotificationManager = context.getSystemService(NotificationManager::class.java)

  fun createChannels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val card = NotificationChannel(CARD_CHANNEL, "Live orders", NotificationManager.IMPORTANCE_DEFAULT)
    // It changes often, and the news makes the sound
    card.setSound(null, null)
    val news = NotificationChannel(NEWS_CHANNEL, "Order updates", NotificationManager.IMPORTANCE_HIGH)
    manager(context).createNotificationChannels(listOf(card, news))
  }

  fun tell(context: Context, news: News) {
    val notification = builder(context, NEWS_CHANNEL, news.url)
      .setContentTitle(news.title)
      .setContentText(news.body)
      .setStyle(NotificationCompat.BigTextStyle().bigText(news.body))
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setAutoCancel(true)
      .build()
    manager(context).notify(news.id, 0, notification)
  }

  fun cardOf(context: Context, card: LiveCard, isOngoing: Boolean): Notification {
    val builder = builder(context, CARD_CHANNEL, card.url)
      .setContentTitle(card.status)
      .setContentText("${card.title} · ${card.detail}")
      .setSubText(card.short)
      .setColor(Color.parseColor(card.tint))
      .setOngoing(isOngoing)
      .setAutoCancel(!isOngoing)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
    if (card.steps > 0) builder.setProgress(card.steps, card.step, false)
    card.endsAt?.let {
      builder.setWhen(it.toLong()).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
    }
    // By their names, as the libraries of this version of Expo do not know Android 16 yet
    builder.extras.putBoolean("android.requestPromotedOngoing", isOngoing)
    builder.extras.putCharSequence("android.shortCriticalText", card.short)
    return builder.build()
  }

  private fun builder(context: Context, channel: String, url: String): NotificationCompat.Builder {
    val open = Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(context.packageName)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    return NotificationCompat.Builder(context, channel)
      .setSmallIcon(R.drawable.eatzy_bag)
      .setContentIntent(PendingIntent.getActivity(context, url.hashCode(), open, flags))
  }
}
