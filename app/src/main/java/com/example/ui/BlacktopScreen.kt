package com.example.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.example.R

@Composable
fun BlacktopScreen(
    viewModel: BlacktopViewModel,
    onExitApp: () -> Unit
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val webController = remember { BlacktopWebController() }

    val openConsole: () -> Unit = {
        webController.fetchSummary { json ->
            viewModel.updateSummaryFromJson(json)
        }
        viewModel.openMenu()
    }

    BackHandler(enabled = true) {
        if (uiState.isMenuOpen) {
            viewModel.closeMenu()
        } else {
            webController.handleBack { outcome ->
                when (outcome) {
                    "closed_modal", "closed_garage", "closed_radio", "closed_diag" -> Unit
                    "on_title" -> onExitApp()
                    else -> openConsole()
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
    ) {
        // Full-bleed edge-to-edge 3D WebGL highway game
        BlacktopWebViewHost(
            controller = webController,
            isSoundEnabled = uiState.settings.isSoundEnabled,
            isHapticsEnabled = uiState.settings.isHapticsEnabled,
            onGameReady = viewModel::onGameReady,
            onWebGlError = viewModel::onWebGlError,
            modifier = Modifier
                .fillMaxSize()
                .testTag("blacktop_webview")
        )

        // Subtle, always-accessible 48dp native Field Console trigger inside safe drawing insets
        Box(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(top = 10.dp, end = 8.dp),
            contentAlignment = Alignment.TopEnd
        ) {
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = MaterialTheme.colorScheme.surface.copy(alpha = 0.72f),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                tonalElevation = 4.dp
            ) {
                IconButton(
                    onClick = openConsole,
                    modifier = Modifier
                        .size(48.dp)
                        .testTag("menu_button")
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Tune,
                        contentDescription = stringResource(R.string.menu_button_desc),
                        tint = MaterialTheme.colorScheme.primary
                    )
                }
            }
        }

        // Atmospheric loading curtain while Three.js builds Hollow County
        AnimatedVisibility(
            visible = uiState.loadState is GameLoadState.Loading,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            LoadingVeil()
        }

        // Graceful WebGL fallback overlay if graphics initialization ever fails
        val errorState = uiState.loadState as? GameLoadState.WebGlError
        if (errorState != null) {
            WebGlErrorOverlay(
                onRetry = {
                    viewModel.onRetryLoad()
                    webController.reloadGame()
                }
            )
        }

        // Native Material 3 Field Console Sheet
        if (uiState.isMenuOpen) {
            FieldConsoleSheet(
                uiState = uiState,
                onDismiss = viewModel::closeMenu,
                onOpenGarage = {
                    viewModel.closeMenu()
                    webController.openGarage(fastTravel = true)
                },
                onOpenRadio = {
                    viewModel.closeMenu()
                    webController.openRadio()
                },
                onPrevStation = {
                    webController.stepRadio(-1)
                    webController.fetchSummary { viewModel.updateSummaryFromJson(it) }
                },
                onNextStation = {
                    webController.stepRadio(1)
                    webController.fetchSummary { viewModel.updateSummaryFromJson(it) }
                },
                onPlayVoiceClip = {
                    webController.playRadioClip()
                },
                onSummonHitchhiker = {
                    viewModel.closeMenu()
                    webController.summonHitchhiker()
                },
                onOpenDiagnostics = {
                    viewModel.closeMenu()
                    webController.openDiagnostics()
                },
                onToggleHighBeams = {
                    webController.toggleHighBeams()
                    webController.fetchSummary { viewModel.updateSummaryFromJson(it) }
                },
                onOpenGamePanel = { panelId ->
                    viewModel.closeMenu()
                    webController.openPanel(panelId)
                },
                onSoundChanged = viewModel::setSoundEnabled,
                onHapticsChanged = viewModel::setHapticsEnabled,
                onOrientationChanged = viewModel::setOrientationMode,
                onRequestReset = viewModel::requestResetConfirmation,
                onConfirmReset = {
                    viewModel.onProgressReset()
                    webController.resetProgress()
                },
                onDismissReset = viewModel::dismissResetConfirmation
            )
        }
    }
}

@Composable
private fun LoadingVeil() {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(
                        MaterialTheme.colorScheme.background,
                        MaterialTheme.colorScheme.surface,
                        MaterialTheme.colorScheme.background
                    )
                )
            )
            .testTag("loading_overlay"),
        contentAlignment = Alignment.Center
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
            modifier = Modifier.padding(24.dp)
        ) {
            Text(
                text = stringResource(R.string.loading_title),
                style = MaterialTheme.typography.displaySmall,
                color = MaterialTheme.colorScheme.onBackground
            )
            Text(
                text = stringResource(R.string.loading_subtitle),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
                textAlign = TextAlign.Center
            )
            Spacer(modifier = Modifier.height(8.dp))
            CircularProgressIndicator(
                modifier = Modifier.size(32.dp),
                strokeWidth = 2.5.dp,
                color = MaterialTheme.colorScheme.primary,
                trackColor = MaterialTheme.colorScheme.surfaceVariant
            )
        }
    }
}

@Composable
private fun WebGlErrorOverlay(onRetry: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background.copy(alpha = 0.94f))
            .padding(24.dp),
        contentAlignment = Alignment.Center
    ) {
        Surface(
            modifier = Modifier.widthIn(max = 420.dp),
            shape = MaterialTheme.shapes.large,
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.WarningAmber,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(36.dp)
                )
                Text(
                    text = stringResource(R.string.webgl_error_title),
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = stringResource(R.string.webgl_error_body),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center
                )
                Spacer(modifier = Modifier.height(4.dp))
                Button(
                    onClick = onRetry,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary
                    ),
                    modifier = Modifier
                        .height(48.dp)
                        .testTag("retry_webgl_button")
                ) {
                    Text(
                        text = stringResource(R.string.action_retry).uppercase(),
                        style = MaterialTheme.typography.labelLarge
                    )
                }
            }
        }
    }
}
