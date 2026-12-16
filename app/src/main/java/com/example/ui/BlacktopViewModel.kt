package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.example.data.GameSettings
import com.example.data.GameSettingsRepository
import com.example.data.OrientationMode
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import org.json.JSONObject

sealed interface GameLoadState {
    data object Loading : GameLoadState
    data object Ready : GameLoadState
    data class WebGlError(val message: String) : GameLoadState
}

data class GameSummary(
    val level: Int = 1,
    val xp: Int = 0,
    val cash: Int = 0,
    val solvedCount: Int = 0,
    val totalCases: Int = 4,
    val cluesFound: Int = 0,
    val onTitle: Boolean = true,
    val modalOpen: Boolean = false,
    val carPaint: String = "Midnight Cobalt",
    val carDecal: String = "No Decal",
    val garageOpen: Boolean = false,
    val radioFreq: String = "66.6 FM",
    val radioStation: String = "KRVN Dead Air",
    val radioOn: Boolean = true,
    val activePassenger: String = "",
    val passengerDest: String = "",
    val passengerHostile: Boolean = false,
    val hitchCount: Int = 0,
    val hitchBanish: Int = 0,
    val engineHealth: Int = 100,
    val faultCount: Int = 0,
    val primaryFault: String = "All Systems Nominal",
    val highBeamsOn: Boolean = false,
    val markersFound: Int = 0,
    val markersTotal: Int = 8
)

data class BlacktopUiState(
    val loadState: GameLoadState = GameLoadState.Loading,
    val settings: GameSettings = GameSettings(),
    val summary: GameSummary = GameSummary(),
    val isMenuOpen: Boolean = false,
    val showResetConfirmation: Boolean = false
)

class BlacktopViewModel(
    private val settingsRepository: GameSettingsRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(BlacktopUiState())
    val uiState: StateFlow<BlacktopUiState> = _uiState.asStateFlow()

    init {
        viewModelScope.launch {
            settingsRepository.settingsFlow.collect { saved ->
                _uiState.update { it.copy(settings = saved) }
            }
        }
    }

    fun onGameReady() {
        _uiState.update { it.copy(loadState = GameLoadState.Ready) }
    }

    fun onWebGlError(message: String) {
        _uiState.update { it.copy(loadState = GameLoadState.WebGlError(message)) }
    }

    fun onRetryLoad() {
        _uiState.update { it.copy(loadState = GameLoadState.Loading) }
    }

    fun openMenu() {
        _uiState.update { it.copy(isMenuOpen = true) }
    }

    fun closeMenu() {
        _uiState.update { it.copy(isMenuOpen = false, showResetConfirmation = false) }
    }

    fun requestResetConfirmation() {
        _uiState.update { it.copy(showResetConfirmation = true) }
    }

    fun dismissResetConfirmation() {
        _uiState.update { it.copy(showResetConfirmation = false) }
    }

    fun onProgressReset() {
        _uiState.update {
            it.copy(
                isMenuOpen = false,
                showResetConfirmation = false,
                loadState = GameLoadState.Loading,
                summary = GameSummary()
            )
        }
    }

    fun updateSummaryFromJson(rawJson: String?) {
        if (rawJson.isNullOrBlank()) return
        try {
            val cleaned = rawJson.trim().removeSurrounding("\"")
                .replace("\\\"", "\"")
                .replace("\\\\", "\\")
            val obj = JSONObject(cleaned)
            _uiState.update {
                it.copy(
                    summary = GameSummary(
                        level = obj.optInt("level", 1),
                        xp = obj.optInt("xp", 0),
                        cash = obj.optInt("cash", 0),
                        solvedCount = obj.optInt("solvedCount", 0),
                        totalCases = obj.optInt("totalCases", 4),
                        cluesFound = obj.optInt("cluesFound", 0),
                        onTitle = obj.optBoolean("onTitle", true),
                        modalOpen = obj.optBoolean("modalOpen", false),
                        carPaint = obj.optString("carPaint", "Midnight Cobalt"),
                        carDecal = obj.optString("carDecal", "No Decal"),
                        garageOpen = obj.optBoolean("garageOpen", false),
                        radioFreq = obj.optString("radioFreq", "66.6 FM"),
                        radioStation = obj.optString("radioStation", "KRVN Dead Air"),
                        radioOn = obj.optBoolean("radioOn", true),
                        activePassenger = obj.optString("activePassenger", ""),
                        passengerDest = obj.optString("passengerDest", ""),
                        passengerHostile = obj.optBoolean("passengerHostile", false),
                        hitchCount = obj.optInt("hitchCount", 0),
                        hitchBanish = obj.optInt("hitchBanish", 0),
                        engineHealth = obj.optInt("engineHealth", 100),
                        faultCount = obj.optInt("faultCount", 0),
                        primaryFault = obj.optString("primaryFault", "All Systems Nominal"),
                        highBeamsOn = obj.optBoolean("highBeamsOn", false),
                        markersFound = obj.optInt("markersFound", 0),
                        markersTotal = obj.optInt("markersTotal", 8)
                    )
                )
            }
        } catch (_: Exception) {
            // Keep previous summary if JSON payload could not be parsed
        }
    }

    fun setSoundEnabled(enabled: Boolean) {
        viewModelScope.launch {
            settingsRepository.setSoundEnabled(enabled)
        }
    }

    fun setHapticsEnabled(enabled: Boolean) {
        viewModelScope.launch {
            settingsRepository.setHapticsEnabled(enabled)
        }
    }

    fun setOrientationMode(mode: OrientationMode) {
        viewModelScope.launch {
            settingsRepository.setOrientationMode(mode)
        }
    }

    class Factory(
        private val settingsRepository: GameSettingsRepository
    ) : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            return BlacktopViewModel(settingsRepository) as T
        }
    }
}
