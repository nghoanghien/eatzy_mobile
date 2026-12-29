package com.eatzy.liveorder

/** Built without google-services.json: this phone has no address for pushes. */
internal object PushClient {
  fun askToken(onToken: (String?) -> Unit) = onToken(null)

  fun dropToken() {}
}
