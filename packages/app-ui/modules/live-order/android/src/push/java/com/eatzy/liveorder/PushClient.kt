package com.eatzy.liveorder

import com.google.firebase.messaging.FirebaseMessaging

internal object PushClient {
  /** `null` on a phone without the services of Google, or without a connection the first time. */
  fun askToken(onToken: (String?) -> Unit) {
    try {
      FirebaseMessaging.getInstance().token.addOnCompleteListener { onToken(if (it.isSuccessful) it.result else null) }
    } catch (_: IllegalStateException) {
      onToken(null)
    }
  }

  /** The server hears that it is gone with the next push. */
  fun dropToken() {
    try {
      FirebaseMessaging.getInstance().deleteToken()
    } catch (_: IllegalStateException) {
      // Never had one
    }
  }
}
