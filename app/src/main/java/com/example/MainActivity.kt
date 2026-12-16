package com.example

import android.content.Context
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.GameSettingsRepository
import com.example.data.OrientationMode
import com.example.ui.BlacktopScreen
import com.example.ui.BlacktopViewModel
import com.example.ui.theme.BlacktopTheme
import java.io.File

class MainActivity : ComponentActivity() {

    private val settingsRepository by lazy {
        GameSettingsRepository(applicationContext)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        clearStaleWebViewVariationsSeeds()
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT)
        )

        setContent {
            BlacktopTheme {
                val viewModel: BlacktopViewModel = viewModel(
                    factory = BlacktopViewModel.Factory(settingsRepository)
                )
                val uiState by viewModel.uiState.collectAsStateWithLifecycle()

                LaunchedEffect(uiState.settings.orientationMode) {
                    val target = when (uiState.settings.orientationMode) {
                        OrientationMode.AUTO -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                        OrientationMode.LANDSCAPE -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                        OrientationMode.PORTRAIT -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                    }
                    if (requestedOrientation != target) {
                        requestedOrientation = target
                    }
                }

                BlacktopScreen(
                    viewModel = viewModel,
                    onExitApp = { finish() }
                )
            }
        }
    }

    /**
     * Removes any empty or unsigned Chromium variations seed placeholders from app_webview/
     * before WebView initializes so Chromium skips invalid seed parsing while preserving all
     * saved game localStorage data.
     */
    private fun clearStaleWebViewVariationsSeeds() {
        try {
            val webViewDir = getDir("webview", Context.MODE_PRIVATE)
            listOf("variations_seed", "variations_seed_new", "variations_stamp").forEach { name ->
                val target = File(webViewDir, name)
                if (target.exists()) {
                    target.delete()
                }
            }
        } catch (_: Exception) {
            // Non-fatal; WebView continues with default configuration
        }
    }
}
