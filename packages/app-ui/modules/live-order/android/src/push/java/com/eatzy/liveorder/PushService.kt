package com.eatzy.liveorder

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/** Android starts it for a push also when the app is closed. Nothing of React runs then. */
class PushService : FirebaseMessagingService() {
  override fun onMessageReceived(message: RemoteMessage) {
    val news = message.data
    val id = news["id"] ?: return
    val title = news["title"] ?: return
    // On screen the app tells it in its own way. Signed out, it is not for whoever holds the phone now
    if (LiveOrderModule.isInFront || !PushWish.isWanted(this, id)) return
    Notifications.createChannels(this)
    Notifications.tell(this, id, title, news["body"].orEmpty(), news["url"].orEmpty())
  }

  override fun onNewToken(token: String) {
    LiveOrderModule.onPushToken?.invoke(token)
  }
}
