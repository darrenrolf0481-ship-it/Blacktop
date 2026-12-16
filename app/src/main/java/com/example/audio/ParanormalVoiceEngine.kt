package com.example.audio

import android.content.Context
import android.media.AudioAttributes
import android.os.Bundle
import android.speech.tts.TextToSpeech
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Offline Android TextToSpeech voice engine tuned for eerie Hollow County
 * paranormal radio broadcasts, EVP whispers, numbers stations, and phantom callers.
 */
class ParanormalVoiceEngine(context: Context) {

    private val isReady = AtomicBoolean(false)
    private val isMuted = AtomicBoolean(false)
    private val isPaused = AtomicBoolean(false)
    private var tts: TextToSpeech? = null

    init {
        tts = TextToSpeech(context.applicationContext) { status ->
            if (status == TextToSpeech.SUCCESS) {
                val engine = tts ?: return@TextToSpeech
                val langResult = engine.setLanguage(Locale.US)
                if (langResult != TextToSpeech.LANG_MISSING_DATA &&
                    langResult != TextToSpeech.LANG_NOT_SUPPORTED
                ) {
                    engine.setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build()
                    )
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
     * Speaks a chilling radio clip with station-specific pitch, cadence, and volume.
     * Returns true if native TTS accepted the utterance, false so JS can run its spectral fallback.
     */
    fun speak(text: String, style: String): Boolean {
        if (!isReady.get() || isMuted.get() || isPaused.get() || text.isBlank()) {
            return false
        }
        val engine = tts ?: return false

        val (pitch, rate, volume) = when (style) {
            "whisper" -> Triple(0.54f, 0.68f, 0.72f)
            "numbers" -> Triple(0.92f, 0.76f, 0.80f)
            "caller" -> Triple(1.06f, 0.94f, 0.84f)
            "broadcast" -> Triple(0.74f, 0.80f, 0.82f)
            "spiritbox" -> Triple(0.46f, 0.64f, 0.78f)
            "dj" -> Triple(0.84f, 0.88f, 0.80f)
            else -> Triple(0.70f, 0.78f, 0.80f)
        }

        return try {
            engine.setPitch(pitch)
            engine.setSpeechRate(rate)
            val params = Bundle().apply {
                putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume)
            }
            val result = engine.speak(
                text,
                TextToSpeech.QUEUE_FLUSH,
                params,
                "blacktop_evp_${System.currentTimeMillis()}"
            )
            result == TextToSpeech.SUCCESS
        } catch (_: Exception) {
            false
        }
    }

    fun stop() {
        try {
            tts?.stop()
        } catch (_: Exception) {
            // Ignore shutdown races
        }
    }

    fun release() {
        isReady.set(false)
        try {
            tts?.stop()
            tts?.shutdown()
        } catch (_: Exception) {
            // Ignore shutdown races
        }
        tts = null
    }
}
