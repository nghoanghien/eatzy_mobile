package com.eatzy.liveorder

import android.content.Context
import android.content.Intent
import androidx.core.content.ContextCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Notifications made by the phone itself, and the live card in the notification that stays. */
class LiveOrderModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val service: Intent
    get() = Intent(context, LiveOrderService::class.java)

  override fun definition() = ModuleDefinition {
    Name("EatzyLiveOrder")

    Events("onTick", "onOpen", "onPushToken")

    OnCreate {
      Notifications.createChannels(context)
      LiveOrderService.onTick = { sendEvent("onTick") }
      onPushToken = { sendEvent("onPushToken", mapOf("token" to it)) }
    }

    OnActivityEntersForeground { isInFront = true }
    OnActivityEntersBackground { isInFront = false }

    OnDestroy {
      LiveOrderService.onTick = null
      onPushToken = null
      isInFront = false
      LiveOrderService.card = null
      appContext.reactContext?.stopService(service)
    }

    AsyncFunction("notify") { news: News ->
      Notifications.tell(context, news.id, news.title, news.body, news.url)
    }

    /** Says whether the card is there. Android lets an app start the service only while it is on screen. */
    AsyncFunction("show") { _: String, card: LiveCard ->
      LiveOrderService.card = card
      if (LiveOrderService.isRunning) {
        Notifications.manager(context).notify(Notifications.CARD_ID, Notifications.cardOf(context, card, true))
        return@AsyncFunction true
      }
      try {
        ContextCompat.startForegroundService(context, service)
        true
      } catch (_: IllegalStateException) {
        false
      }
    }

    /** The last state stays as a notification that can be swiped away. */
    AsyncFunction("end") { card: LiveCard?, _: Double ->
      LiveOrderService.card = null
      context.stopService(service)
      Notifications.manager(context).cancel(Notifications.CARD_ID)
      if (card != null)
        Notifications.manager(context).notify(Notifications.CARD_ID + 1, Notifications.cardOf(context, card, false))
    }

    /** The address of this phone for pushes, which may come from now on. */
    AsyncFunction("startPush") { promise: Promise ->
      PushWish.set(context, true)
      PushClient.askToken { promise.resolve(it) }
    }

    Function("setPushChats") { areWanted: Boolean -> PushWish.setChats(context, areWanted) }

    /** Signed out: works also without a connection. */
    Function("stopPush") {
      PushWish.set(context, false)
      PushClient.dropToken()
    }

    /** The service of the card does it. */
    Function("setFollowing") { _: Boolean -> }
  }

  companion object {
    @Volatile var isInFront = false
      private set
    var onPushToken: ((String) -> Unit)? = null
      private set
  }
}
