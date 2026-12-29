package com.eatzy.liveorder

import android.content.Context

/** Whether somebody is signed in who wants pushes. Kept, as a push may come while the app is closed. */
internal object PushWish {
  private const val KEY = "isOn"
  private const val CHATS = "areChatsOn"

  private fun store(context: Context) = context.getSharedPreferences("eatzy-push", Context.MODE_PRIVATE)

  /** `id` of the news. Messages can be turned off in the settings of the app. */
  fun isWanted(context: Context, id: String): Boolean =
    store(context).getBoolean(KEY, false) && (!id.startsWith("chat-") || store(context).getBoolean(CHATS, true))

  fun set(context: Context, isOn: Boolean) = store(context).edit().putBoolean(KEY, isOn).apply()

  fun setChats(context: Context, areOn: Boolean) = store(context).edit().putBoolean(CHATS, areOn).apply()
}
