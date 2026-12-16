package com.example.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Bundle
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.io.File
import java.util.Locale
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicLong
import kotlin.coroutines.resume
import kotlin.random.Random
import kotlinx.coroutines.CancellableContinuation
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull

/**
 * Offline Android TextToSpeech paranormal voice actor featuring:
 *  1. Dynamic Pitch/Rate Jitter (unstable EVP variance on every utterance)
 *  2. Shadow Speak Dissonance Layer (dual-tone overlapping chorus offset by 100ms)
 *  3. Static Fade Volume Ramping (materializes 0.2 -> 1.0 and dissipates -> 0.5)
 */
class ParanormalVoiceEngine(context: Context) {

    private val appContext = context.applicationContext
    private val cacheDir = File(appContext.cacheDir, "evp_voice").apply { mkdirs() }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val isReady = AtomicBoolean(false)
    private val isMuted = AtomicBoolean(false)
    private val isPaused = AtomicBoolean(false)
    private val utteranceCounter = AtomicLong(0L)
    private val pendingSyntheses = ConcurrentHashMap<String, CancellableContinuation<Boolean>>()

    private val playerLock = Any()
    private val activePlayers = mutableListOf<MediaPlayer>()
    private var activePlaybackJob: Job? = null
    private var tts: TextToSpeech? = null

    private val gameAudioAttributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_GAME)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()

    init {
        tts = TextToSpeech(appContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                val engine = tts ?: return@TextToSpeech
                val langResult = engine.setLanguage(Locale.US)
                if (langResult != TextToSpeech.LANG_MISSING_DATA &&
                    langResult != TextToSpeech.LANG_NOT_SUPPORTED
                ) {
                    engine.setAudioAttributes(gameAudioAttributes)
                    engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String?) = Unit

                        override fun onDone(utteranceId: String?) {
                            if (utteranceId != null) {
                                pendingSyntheses.remove(utteranceId)?.resume(true)
                            }
                        }

                        @Deprecated("Deprecated in Java")
                        override fun onError(utteranceId: String?) {
                            if (utteranceId != null) {
                                pendingSyntheses.remove(utteranceId)?.resume(false)
                            }
                        }

                        override fun onError(utteranceId: String?, errorCode: Int) {
                            if (utteranceId != null) {
                                pendingSyntheses.remove(utteranceId)?.resume(false)
                            }
                        }
                    })
                    isReady.set(true)
                }
            }
        }
    }

    fun isAvailable(): Boolean = isReady.get()

    fun setMuted(muted: Boolean) {
        isMuted.set(muted)
        if (muted) stop()
    }

    fun setPaused(paused: Boolean) {
        isPaused.set(paused)
        if (paused) stop()
    }

    /**
     * Speaks an eerie radio clip using Jitter, Static Fade volume ramping,
     * and (for haunted styles) the Shadow Speak dual-tone dissonance layer.
     */
    fun speak(text: String, style: String): Boolean {
        if (!isReady.get() || isMuted.get() || isPaused.get() || text.isBlank()) {
            return false
        }
        val engine = tts ?: return false

        stop()

        val useShadowDissonance = style in setOf("spiritbox", "whisper", "broadcast")
        activePlaybackJob = scope.launch {
            val handled = if (useShadowDissonance) {
                shadowSpeak(engine, text, style)
            } else {
                speakWithStaticFade(engine, text, style)
            }
            if (!handled && isActive && !isMuted.get() && !isPaused.get()) {
                fallbackDirectSpeak(engine, text, style)
            }
        }
        return true
    }

    /**
     * Shadow Speak ("Chorus of the Damned"):
     * Synthesizes a jittered primary voice + a slightly higher whisper twin,
     * then plays both overlapped with a 100ms offset and live Static Fade volume ramp.
     */
    private suspend fun shadowSpeak(
        engine: TextToSpeech,
        text: String,
        style: String
    ): Boolean {
        val (basePitch, baseRate, baseGain) = profileFor(style)
        val primaryPitch = jitter(basePitch, 0.05)
        val primaryRate = jitter(baseRate, 0.04)

        // Slightly higher whisper voice creates unsettling acoustic beating against primary
        val shadowBasePitch = (basePitch + 0.13f).coerceAtMost(0.92f)
        val shadowPitch = jitter(shadowBasePitch, 0.05)
        val shadowRate = jitter((baseRate - 0.03f).coerceAtLeast(0.55f), 0.03)

        val seq = utteranceCounter.incrementAndGet()
        val primaryFile = File(cacheDir, "evp_p_$seq.wav")
        val shadowFile = File(cacheDir, "evp_s_$seq.wav")

        val okPrimary = synthesizeClip(engine, text, primaryPitch, primaryRate, primaryFile, "p_$seq")
        if (!okPrimary || isMuted.get() || isPaused.get()) {
            primaryFile.delete()
            return false
        }

        val okShadow = synthesizeClip(engine, text, shadowPitch, shadowRate, shadowFile, "s_$seq")
        if (isMuted.get() || isPaused.get()) {
            primaryFile.delete()
            shadowFile.delete()
            return true
        }

        // Launch primary voice immediately and Shadow Speak twin 100ms later inside structured scope
        coroutineScope {
            launch {
                playWithVolumeRamp(primaryFile, baseGain, leftWeight = 1.0f, rightWeight = 0.86f)
            }
            if (okShadow) {
                launch {
                    try {
                        delay(100L)
                        if (isActive && !isMuted.get() && !isPaused.get()) {
                            playWithVolumeRamp(
                                shadowFile,
                                baseGain * 0.72f,
                                leftWeight = 0.82f,
                                rightWeight = 1.0f
                            )
                        } else {
                            shadowFile.delete()
                        }
                    } catch (t: Throwable) {
                        shadowFile.delete()
                        throw t
                    }
                }
            } else {
                shadowFile.delete()
            }
        }
        return true
    }

    private suspend fun speakWithStaticFade(
        engine: TextToSpeech,
        text: String,
        style: String
    ): Boolean {
        val (basePitch, baseRate, baseGain) = profileFor(style)
        val finalPitch = jitter(basePitch, 0.05)
        val finalRate = jitter(baseRate, 0.04)
        val seq = utteranceCounter.incrementAndGet()
        val clipFile = File(cacheDir, "evp_v_$seq.wav")

        val ok = synthesizeClip(engine, text, finalPitch, finalRate, clipFile, "v_$seq")
        if (!ok || isMuted.get() || isPaused.get()) {
            clipFile.delete()
            return false
        }
        playWithVolumeRamp(clipFile, baseGain, leftWeight = 1.0f, rightWeight = 1.0f)
        return true
    }

    private suspend fun synthesizeClip(
        engine: TextToSpeech,
        text: String,
        pitch: Float,
        rate: Float,
        outFile: File,
        tag: String
    ): Boolean {
        val utteranceId = "blacktop_synth_$tag"
        return withTimeoutOrNull(4500L) {
            suspendCancellableCoroutine { cont ->
                pendingSyntheses[utteranceId] = cont
                cont.invokeOnCancellation { pendingSyntheses.remove(utteranceId) }
                try {
                    engine.setPitch(pitch)
                    engine.setSpeechRate(rate)
                    val res = engine.synthesizeToFile(text, Bundle(), outFile, utteranceId)
                    if (res != TextToSpeech.SUCCESS) {
                        pendingSyntheses.remove(utteranceId)
                        if (cont.isActive) cont.resume(false)
                    }
                } catch (_: Exception) {
                    pendingSyntheses.remove(utteranceId)
                    if (cont.isActive) cont.resume(false)
                }
            }
        } == true && outFile.exists() && outFile.length() > 44L
    }

    /**
     * Plays a synthesized clip with live Static Fade envelope ramping:
     * starts at 0.2 -> spikes to 1.0 -> dissipates back to 0.5 (and softens at tail).
     */
    private suspend fun playWithVolumeRamp(
        file: File,
        masterScale: Float,
        leftWeight: Float,
        rightWeight: Float
    ) {
        val player = MediaPlayer()
        var registered = false
        var releasedEarly = false
        try {
            player.setAudioAttributes(gameAudioAttributes)
            player.setDataSource(file.absolutePath)
            player.prepare()
            val durationMs = player.duration.coerceAtLeast(600).toLong()

            synchronized(playerLock) {
                if (isMuted.get() || isPaused.get()) {
                    releasedEarly = true
                    player.release()
                    return
                }
                activePlayers.add(player)
                registered = true
            }

            // Start quiet at 0.2 so the voice bleeds in through the veil
            val initialGain = (0.2f * masterScale).coerceIn(0f, 1f)
            player.setVolume(initialGain * leftWeight, initialGain * rightWeight)
            player.start()

            val startTime = System.currentTimeMillis()
            val stepMs = 28L
            while (player.isPlaying && !isMuted.get() && !isPaused.get()) {
                val elapsed = (System.currentTimeMillis() - startTime).coerceAtLeast(0L)
                val progress = (elapsed.toFloat() / durationMs.toFloat()).coerceIn(0f, 1f)

                // Static Fade curve: 0.2 -> spike 1.0 (at 28%) -> dissipate to 0.5 (at 85%) -> soft fade
                val envelope = when {
                    progress < 0.28f -> {
                        val t = progress / 0.28f
                        0.2f + 0.8f * t
                    }
                    progress < 0.85f -> {
                        val t = (progress - 0.28f) / 0.57f
                        1.0f - 0.5f * t
                    }
                    else -> {
                        val t = (progress - 0.85f) / 0.15f
                        0.5f - 0.32f * t
                    }
                }
                // Subtle battery-dying tremor modulation
                val tremor = 0.94f + Random.nextFloat() * 0.10f
                val gain = (envelope * masterScale * tremor).coerceIn(0f, 1f)
                try {
                    player.setVolume(gain * leftWeight, gain * rightWeight)
                } catch (_: IllegalStateException) {
                    break
                }
                delay(stepMs)
            }
        } catch (_: Exception) {
            // Gracefully ignore playback interruption
        } finally {
            val shouldRelease = if (registered) {
                synchronized(playerLock) { activePlayers.remove(player) }
            } else {
                !releasedEarly
            }
            if (shouldRelease) {
                try {
                    if (player.isPlaying) player.stop()
                } catch (_: Exception) {
                    // Ignore
                }
                try {
                    player.release()
                } catch (_: Exception) {
                    // Ignore
                }
            }
            file.delete()
        }
    }

    private fun fallbackDirectSpeak(engine: TextToSpeech, text: String, style: String) {
        val (basePitch, baseRate, baseGain) = profileFor(style)
        try {
            engine.setPitch(jitter(basePitch, 0.05))
            engine.setSpeechRate(jitter(baseRate, 0.04))
            val params = Bundle().apply {
                putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, baseGain)
            }
            engine.speak(
                text,
                TextToSpeech.QUEUE_FLUSH,
                params,
                "blacktop_evp_fallback_${System.currentTimeMillis()}"
            )
        } catch (_: Exception) {
            // Ignore fallback error
        }
    }

    private fun jitter(base: Float, spread: Double): Float {
        val delta = Random.nextDouble(-spread, spread).toFloat()
        return (base + delta).coerceIn(0.32f, 1.45f)
    }

    private fun profileFor(style: String): Triple<Float, Float, Float> = when (style) {
        "whisper" -> Triple(0.54f, 0.68f, 0.78f)
        "numbers" -> Triple(0.92f, 0.76f, 0.84f)
        "caller" -> Triple(1.04f, 0.92f, 0.86f)
        "broadcast" -> Triple(0.72f, 0.80f, 0.86f)
        "spiritbox" -> Triple(0.46f, 0.64f, 0.85f)
        "dj" -> Triple(0.84f, 0.88f, 0.82f)
        else -> Triple(0.70f, 0.78f, 0.82f)
    }

    fun stop() {
        activePlaybackJob?.cancel()
        activePlaybackJob = null
        synchronized(playerLock) {
            for (p in activePlayers) {
                try {
                    if (p.isPlaying) p.stop()
                } catch (_: Exception) {
                    // Ignore
                }
                try {
                    p.release()
                } catch (_: Exception) {
                    // Ignore
                }
            }
            activePlayers.clear()
        }
        try {
            tts?.stop()
        } catch (_: Exception) {
            // Ignore shutdown races
        }
    }

    fun release() {
        isReady.set(false)
        stop()
        scope.cancel()
        try {
            tts?.shutdown()
        } catch (_: Exception) {
            // Ignore shutdown races
        }
        tts = null
        cacheDir.listFiles()?.forEach { it.delete() }
    }
}
