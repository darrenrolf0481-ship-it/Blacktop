package com.example.ui

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color as AndroidColor
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.audio.ParanormalVoiceEngine
import java.io.IOException

private const val LOCAL_ORIGIN_HOST = "blacktop.local"
private const val GAME_ENTRY_URL = "https://$LOCAL_ORIGIN_HOST/index.html"
private const val ASSET_ROOT = "blackroad"

@Stable
class BlacktopWebController {
    internal var webView: WebView? = null
    private var lastInsets: IntArray = intArrayOf(0, 0, 0, 0)
    private var lastMuted: Boolean = false

    fun syncSafeInsets(topDp: Int, rightDp: Int, bottomDp: Int, leftDp: Int) {
        lastInsets = intArrayOf(topDp, rightDp, bottomDp, leftDp)
        evalJs("window.__blacktop && window.__blacktop.setSafeInsets($topDp,$rightDp,$bottomDp,$leftDp);")
    }

    fun setMuted(muted: Boolean) {
        lastMuted = muted
        evalJs("window.__blacktop && window.__blacktop.setMuted(${if (muted) "true" else "false"});")
    }

    fun setAppPaused(paused: Boolean) {
        evalJs("window.__blacktop && window.__blacktop.setAppPaused(${if (paused) "true" else "false"});")
    }

    fun reapplyHostState() {
        syncSafeInsets(lastInsets[0], lastInsets[1], lastInsets[2], lastInsets[3])
        setMuted(lastMuted)
    }

    fun handleBack(onResult: (String) -> Unit) {
        val wv = webView
        if (wv == null) {
            onResult("in_game")
            return
        }
        wv.evaluateJavascript("window.__blacktop ? window.__blacktop.handleBack() : 'in_game'") { raw ->
            val cleaned = raw?.trim()?.removeSurrounding("\"") ?: "in_game"
            onResult(cleaned)
        }
    }

    fun openPanel(panelId: String) {
        val safeId = panelId.filter { it.isLetterOrDigit() || it == '_' || it == '-' }
        evalJs("window.__blacktop && window.__blacktop.openPanel('$safeId');")
    }

    fun openGarage(fastTravel: Boolean = true) {
        evalJs("window.__blacktop && window.__blacktop.openGarage(${if (fastTravel) "true" else "false"});")
    }

    fun openRadio() {
        evalJs("window.__blacktop && window.__blacktop.openRadio();")
    }

    fun stepRadio(delta: Int) {
        evalJs("window.__blacktop && window.__blacktop.stepRadio($delta);")
    }

    fun playRadioClip() {
        evalJs("window.__blacktop && window.__blacktop.playRadioClip();")
    }

    fun toggleRadio() {
        evalJs("window.__blacktop && window.__blacktop.toggleRadio();")
    }

    fun summonHitchhiker() {
        evalJs("window.__blacktop && window.__blacktop.summonHitchhiker();")
    }

    fun openDiagnostics() {
        evalJs("window.__blacktop && window.__blacktop.openDiagnostics();")
    }

    fun toggleHighBeams() {
        evalJs("window.__blacktop && window.__blacktop.toggleHighBeams();")
    }

    fun fetchSummary(onSummary: (String?) -> Unit) {
        val wv = webView
        if (wv == null) {
            onSummary(null)
            return
        }
        wv.evaluateJavascript("window.__blacktop ? window.__blacktop.getSummary() : null") { raw ->
            onSummary(raw)
        }
    }

    fun resetProgress() {
        evalJs("window.__blacktop && window.__blacktop.resetProgress();")
    }

    fun reloadGame() {
        webView?.loadUrl(GAME_ENTRY_URL)
    }

    private fun evalJs(script: String) {
        webView?.evaluateJavascript(script, null)
    }
}

private class BlacktopJsBridge(
    private val context: Context,
    private val voiceEngine: ParanormalVoiceEngine,
    private val isHapticsEnabled: () -> Boolean,
    private val onGameReady: () -> Unit,
    private val onWebGlError: (String) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())

    @JavascriptInterface
    fun haptic(kind: String) {
        if (!isHapticsEnabled()) return
        mainHandler.post {
            performVibration(context, kind)
        }
    }

    @JavascriptInterface
    fun speakVoice(text: String, style: String): Boolean {
        return voiceEngine.speak(text, style)
    }

    @JavascriptInterface
    fun stopVoice() {
        voiceEngine.stop()
    }

    @JavascriptInterface
    fun onGameReady() {
        mainHandler.post { onGameReady.invoke() }
    }

    @JavascriptInterface
    fun onWebGlError(message: String) {
        mainHandler.post { onWebGlError.invoke(message) }
    }
}

private fun performVibration(context: Context, kind: String) {
    val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val mgr = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
        mgr?.defaultVibrator
    } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    } ?: return

    if (!vibrator.hasVibrator()) return

    val (durationMs, amplitude) = when (kind) {
        "impact" -> 55L to 220
        "heavy" -> 32L to 175
        "medium" -> 18L to 125
        else -> 10L to 85
    }

    try {
        if (kind == "spray" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val timings = longArrayOf(0, 18, 28, 22, 24, 16)
            val amps = intArrayOf(0, 110, 0, 145, 0, 95)
            vibrator.vibrate(VibrationEffect.createWaveform(timings, amps, -1))
            return
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            vibrator.vibrate(VibrationEffect.createOneShot(durationMs, amplitude))
        } else {
            @Suppress("DEPRECATION")
            vibrator.vibrate(durationMs)
        }
    } catch (_: SecurityException) {
        // Ignore if device restricts vibration
    }
}

private fun mimeTypeForPath(path: String): String = when {
    path.endsWith(".html", ignoreCase = true) -> "text/html"
    path.endsWith(".js", ignoreCase = true) -> "application/javascript"
    path.endsWith(".css", ignoreCase = true) -> "text/css"
    path.endsWith(".svg", ignoreCase = true) -> "image/svg+xml"
    path.endsWith(".png", ignoreCase = true) -> "image/png"
    path.endsWith(".jpg", ignoreCase = true) || path.endsWith(".jpeg", ignoreCase = true) -> "image/jpeg"
    path.endsWith(".json", ignoreCase = true) -> "application/json"
    else -> "application/octet-stream"
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun BlacktopWebViewHost(
    controller: BlacktopWebController,
    isSoundEnabled: Boolean,
    isHapticsEnabled: Boolean,
    onGameReady: () -> Unit,
    onWebGlError: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val currentHaptics by rememberUpdatedState(isHapticsEnabled)
    val currentOnReady by rememberUpdatedState(onGameReady)
    val currentOnError by rememberUpdatedState(onWebGlError)

    val appContext = LocalContext.current.applicationContext
    val voiceEngine = remember(appContext) { ParanormalVoiceEngine(appContext) }

    DisposableEffect(voiceEngine) {
        onDispose {
            voiceEngine.release()
        }
    }

    val density = LocalDensity.current
    val layoutDirection = LocalLayoutDirection.current
    val safeDrawing = WindowInsets.safeDrawing
    val topDp = with(density) { safeDrawing.getTop(density).toDp().value.toInt() }
    val bottomDp = with(density) { safeDrawing.getBottom(density).toDp().value.toInt() }
    val leftDp = with(density) { safeDrawing.getLeft(density, layoutDirection).toDp().value.toInt() }
    val rightDp = with(density) { safeDrawing.getRight(density, layoutDirection).toDp().value.toInt() }

    LaunchedEffect(topDp, rightDp, bottomDp, leftDp) {
        controller.syncSafeInsets(topDp, rightDp, bottomDp, leftDp)
    }

    LaunchedEffect(isSoundEnabled) {
        controller.setMuted(!isSoundEnabled)
        voiceEngine.setMuted(!isSoundEnabled)
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_PAUSE -> {
                    voiceEngine.setPaused(true)
                    controller.setAppPaused(true)
                    controller.webView?.onPause()
                }
                Lifecycle.Event.ON_RESUME -> {
                    controller.webView?.onResume()
                    controller.setAppPaused(false)
                    voiceEngine.setPaused(false)
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    AndroidView(
        modifier = modifier,
        factory = { context ->
            WebView(context).apply {
                layoutParams = ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                )
                setBackgroundColor(AndroidColor.parseColor("#070A14"))
                setLayerType(View.LAYER_TYPE_HARDWARE, null)
                isHapticFeedbackEnabled = true
                overScrollMode = View.OVER_SCROLL_NEVER

                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    mediaPlaybackRequiresUserGesture = false
                    useWideViewPort = true
                    loadWithOverviewMode = true
                    builtInZoomControls = false
                    displayZoomControls = false
                    setSupportZoom(false)
                    allowFileAccess = false
                    allowContentAccess = false
                    cacheMode = WebSettings.LOAD_DEFAULT
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        safeBrowsingEnabled = false
                    }
                }

                addJavascriptInterface(
                    BlacktopJsBridge(
                        context = context.applicationContext,
                        voiceEngine = voiceEngine,
                        isHapticsEnabled = { currentHaptics },
                        onGameReady = {
                            controller.reapplyHostState()
                            currentOnReady()
                        },
                        onWebGlError = { msg -> currentOnError(msg) }
                    ),
                    "BlacktopAndroid"
                )

                webChromeClient = WebChromeClient()

                webViewClient = object : WebViewClient() {
                    override fun shouldInterceptRequest(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): WebResourceResponse? {
                        val uri = request?.url ?: return null
                        if (uri.host != LOCAL_ORIGIN_HOST) {
                            return WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null, null)
                        }
                        val rawPath = uri.path.orEmpty().trimStart('/').ifEmpty { "index.html" }
                        if (rawPath == "favicon.ico") {
                            return WebResourceResponse("image/x-icon", null, 204, "No Content", null, null)
                        }
                        if (rawPath.contains("..")) {
                            return WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null, null)
                        }
                        return try {
                            val stream = context.assets.open("$ASSET_ROOT/$rawPath")
                            WebResourceResponse(mimeTypeForPath(rawPath), "UTF-8", stream)
                        } catch (_: IOException) {
                            WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null)
                        }
                    }

                    override fun shouldOverrideUrlLoading(
                        view: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        return request?.url?.host != LOCAL_ORIGIN_HOST
                    }

                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        controller.reapplyHostState()
                    }

                    override fun onRenderProcessGone(
                        view: WebView?,
                        detail: RenderProcessGoneDetail?
                    ): Boolean {
                        currentOnError("Graphics renderer restarted. Tap Retry to resume.")
                        return true
                    }
                }

                controller.webView = this
                loadUrl(GAME_ENTRY_URL)
            }
        },
        onRelease = { webView ->
            controller.webView = null
            webView.stopLoading()
            webView.removeJavascriptInterface("BlacktopAndroid")
            webView.destroy()
        }
    )
}
