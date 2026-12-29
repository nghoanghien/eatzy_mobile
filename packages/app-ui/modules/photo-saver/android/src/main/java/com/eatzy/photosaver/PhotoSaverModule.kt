package com.eatzy.photosaver

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.IOException
import java.net.URL
import javax.net.ssl.HttpsURLConnection

/** Saves a picture among the photos, where the scanner of a bank app finds it. Needs no permission from Android 10 on. */
class PhotoSaverModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("EatzyPhotoSaver")

    AsyncFunction("save") { url: String, name: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return@AsyncFunction false
      val picture = if (url.startsWith(FILE)) File(url.removePrefix(FILE)).readBytes() else download(url)
      val photos = context.contentResolver
      val row = ContentValues().apply {
        put(MediaStore.Images.Media.DISPLAY_NAME, "$name.png")
        put(MediaStore.Images.Media.MIME_TYPE, "image/png")
        put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/Eatzy")
        put(MediaStore.Images.Media.IS_PENDING, 1)
      }
      val photo = photos.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, row) ?: return@AsyncFunction false
      try {
        photos.openOutputStream(photo)?.use { it.write(picture) } ?: throw IOException("No room for the picture")
        photos.update(photo, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null)
        true
      } catch (failure: IOException) {
        photos.delete(photo, null, null)
        throw failure
      }
    }
  }

  private fun download(url: String): ByteArray {
    val connection = URL(url).openConnection() as? HttpsURLConnection ?: throw IOException("Only over https")
    connection.connectTimeout = TIMEOUT_MS
    connection.readTimeout = TIMEOUT_MS
    try {
      if (connection.responseCode != 200) throw IOException("No picture: ${connection.responseCode}")
      return connection.inputStream.use { it.readBytes() }
    } finally {
      connection.disconnect()
    }
  }

  private companion object {
    const val TIMEOUT_MS = 10_000
    const val FILE = "file://"
  }
}
