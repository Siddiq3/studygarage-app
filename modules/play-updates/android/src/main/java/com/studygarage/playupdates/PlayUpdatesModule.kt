package com.studygarage.playupdates

import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.net.Uri
import android.os.Build
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Asks Google Play whether a newer build is live for this user/device, and runs Play's own update screen.
class PlayUpdatesModule : Module() {
    private val context get() = requireNotNull(appContext.reactContext).applicationContext
    private val manager by lazy { AppUpdateManagerFactory.create(context) }

    private val pending = listOf(
        UpdateAvailability.UPDATE_AVAILABLE,
        UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS
    )

    // Play only answers for Play-installed release builds; debug/sideloaded builds skip the check.
    private fun supported(): Boolean {
        if (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) return false
        return runCatching {
            if (Build.VERSION.SDK_INT >= 30)
                context.packageManager.getInstallSourceInfo(context.packageName).installingPackageName == "com.android.vending"
            else
                @Suppress("DEPRECATION") context.packageManager.getInstallerPackageName(context.packageName) == "com.android.vending"
        }.getOrDefault(false)
    }

    private fun openStore(activity: Activity) {
        val id = activity.packageName
        try {
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$id")).setPackage("com.android.vending"))
        } catch (_: android.content.ActivityNotFoundException) {
            activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$id")))
        }
    }

    override fun definition() = ModuleDefinition {
        Name("StudyGaragePlayUpdates")

        AsyncFunction("check") { promise: Promise ->
            if (!supported()) return@AsyncFunction promise.resolve(mapOf("available" to false, "versionCode" to 0.0))
            manager.appUpdateInfo
                .addOnSuccessListener { info ->
                    promise.resolve(mapOf(
                        "available" to (info.updateAvailability() in pending),
                        "versionCode" to info.availableVersionCode().toDouble()
                    ))
                }
                .addOnFailureListener { promise.reject(CodedException("UPDATE_CHECK", "Google Play update check unavailable", it)) }
        }

        // Resolves "completed", "cancelled" or "store" (fell back to the Play listing).
        AsyncFunction("startUpdate") { promise: Promise ->
            val activity = appContext.currentActivity
                ?: return@AsyncFunction promise.reject(CodedException("NO_ACTIVITY", "No foreground activity", null))
            activity.runOnUiThread {
                val fallback = {
                    runCatching { openStore(activity) }
                        .onSuccess { promise.resolve("store") }
                        .onFailure { promise.reject(CodedException("UPDATE_OPEN", "Google Play could not open", it)) }
                }
                if (!supported()) {
                    fallback()
                    return@runOnUiThread
                }
                // Play update intents are single-use, so fetch fresh info every attempt.
                manager.appUpdateInfo
                    .addOnSuccessListener { info ->
                        if (info.updateAvailability() in pending && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) {
                            manager.startUpdateFlow(info, activity, AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build())
                                .addOnSuccessListener { result ->
                                    promise.resolve(if (result == Activity.RESULT_OK) "completed" else "cancelled")
                                }
                                .addOnFailureListener { fallback() }
                        } else fallback()
                    }
                    .addOnFailureListener { fallback() }
            }
        }
    }
}
