package com.eatzy.backdropblur

import android.app.Activity
import android.app.Application
import android.content.Context
import android.os.Bundle
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Found by the autolinking of Expo. Starts what has to be there before any JavaScript runs. */
class SplashPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(
      object : ApplicationLifecycleListener {
        override fun onCreate(application: Application) = AppFonts.load(application)
      },
    )

  override fun createReactActivityLifecycleListeners(activityContext: Context): List<ReactActivityLifecycleListener> =
    listOf(
      object : ReactActivityLifecycleListener {
        override fun onCreate(activity: Activity, savedInstanceState: Bundle?) = SplashView.show(activity)

        override fun onDestroy(activity: Activity) = SplashView.drop(activity)
      },
    )
}

class SplashModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("EatzySplash")
    /** The app is ready: it goes as soon as it has been seen long enough. Resolves once it has gone. */
    AsyncFunction("hide") { promise: Promise -> SplashView.hide { promise.resolve(null) } }
    /** Until the fonts are there. They have been loading since the app started. */
    Function("awaitFonts") { AppFonts.await() }
  }
}
