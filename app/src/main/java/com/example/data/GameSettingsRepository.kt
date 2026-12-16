package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.blacktopSettingsStore: DataStore<Preferences> by preferencesDataStore(
    name = "blacktop_settings"
)

enum class OrientationMode {
    AUTO,
    LANDSCAPE,
    PORTRAIT
}

data class GameSettings(
    val isSoundEnabled: Boolean = true,
    val isHapticsEnabled: Boolean = true,
    val orientationMode: OrientationMode = OrientationMode.AUTO
)

class GameSettingsRepository(private val context: Context) {

    private object Keys {
        val SOUND_ENABLED = booleanPreferencesKey("sound_enabled")
        val HAPTICS_ENABLED = booleanPreferencesKey("haptics_enabled")
        val ORIENTATION_MODE = stringPreferencesKey("orientation_mode")
    }

    val settingsFlow: Flow<GameSettings> = context.blacktopSettingsStore.data.map { prefs ->
        val rawOrientation = prefs[Keys.ORIENTATION_MODE]
        val mode = OrientationMode.entries.firstOrNull { it.name == rawOrientation }
            ?: OrientationMode.AUTO
        GameSettings(
            isSoundEnabled = prefs[Keys.SOUND_ENABLED] ?: true,
            isHapticsEnabled = prefs[Keys.HAPTICS_ENABLED] ?: true,
            orientationMode = mode
        )
    }

    suspend fun setSoundEnabled(enabled: Boolean) {
        context.blacktopSettingsStore.edit { it[Keys.SOUND_ENABLED] = enabled }
    }

    suspend fun setHapticsEnabled(enabled: Boolean) {
        context.blacktopSettingsStore.edit { it[Keys.HAPTICS_ENABLED] = enabled }
    }

    suspend fun setOrientationMode(mode: OrientationMode) {
        context.blacktopSettingsStore.edit { it[Keys.ORIENTATION_MODE] = mode.name }
    }
}
