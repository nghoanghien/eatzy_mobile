package com.eatzy.backdropblur

import android.graphics.Bitmap
import android.graphics.ColorSpace
import android.graphics.HardwareRenderer
import android.graphics.PixelFormat
import android.graphics.RenderNode
import android.hardware.HardwareBuffer
import android.media.Image
import android.media.ImageReader
import android.os.Build
import android.os.Handler
import androidx.annotation.RequiresApi

/**
 * Draws a part of the page, shrunk to [columns] x [rows], into a bitmap that stays on the GPU. Halved step by step, so
 * that every pixel of the page counts. [onPicture] gets the result, usually before the next frame.
 */
@RequiresApi(Build.VERSION_CODES.Q)
internal class BackdropSnapshot(
  val columns: Int,
  val rows: Int,
  handler: Handler,
  private val onPicture: (Bitmap) -> Unit
) {
  private val quarter = RenderNode("backdrop-4").apply { setUseCompositingLayer(true, null) }
  private val eighth = RenderNode("backdrop-8").apply { setUseCompositingLayer(true, null) }
  private val small = RenderNode("backdrop-16")
  private val reader = ImageReader.newInstance(
    columns,
    rows,
    PixelFormat.RGBA_8888,
    MAX_IMAGES,
    HardwareBuffer.USAGE_GPU_SAMPLED_IMAGE or HardwareBuffer.USAGE_GPU_COLOR_OUTPUT
  )
  private val renderer = HardwareRenderer()
  /** The picture on screen and the one before, which the renderer may still be reading. */
  private val inUse = ArrayDeque<Image>()
  private var isReleased = false

  init {
    renderer.setContentRoot(small)
    renderer.setSurface(reader.surface)
    renderer.isOpaque = false
    reader.setOnImageAvailableListener({ receive() }, handler)
  }

  /** `false` when the system left the frame out. */
  fun take(content: RenderNode, x: Float, y: Float, width: Int, height: Int): Boolean {
    quarter.record(columns * 4, rows * 4) {
      scale(columns * 4f / width, rows * 4f / height)
      translate(-x, -y)
      drawRenderNode(content)
    }
    eighth.record(columns * 2, rows * 2) {
      scale(0.5f, 0.5f)
      drawRenderNode(quarter)
    }
    small.record(columns, rows) {
      scale(0.5f, 0.5f)
      drawRenderNode(eighth)
    }
    val result = renderer.createRenderRequest().setVsyncTime(System.nanoTime()).syncAndDraw()
    return result and HardwareRenderer.SYNC_FRAME_DROPPED == 0
  }

  private fun receive() {
    if (isReleased) return
    val image = reader.acquireLatestImage() ?: return
    val buffer = image.hardwareBuffer
    val picture = buffer?.let { Bitmap.wrapHardwareBuffer(it, ColorSpace.get(ColorSpace.Named.SRGB)) }
    buffer?.close()
    if (picture == null) {
      image.close()
      return
    }
    inUse.addLast(image)
    while (inUse.size > 2) inUse.removeFirst().close()
    onPicture(picture)
  }

  fun release() {
    isReleased = true
    renderer.setContentRoot(null)
    // Not `setSurface(null)`: that is a null pointer inside Android 11, and `destroy` lets go of the surface anyway
    renderer.destroy()
    inUse.forEach { it.close() }
    inUse.clear()
    reader.close()
  }

  private companion object {
    /** Two in use, one to receive and one that is being drawn. */
    const val MAX_IMAGES = 4
  }
}
