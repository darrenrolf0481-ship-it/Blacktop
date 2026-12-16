package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val BlacktopColorScheme = darkColorScheme(
    primary = SodiumGold,
    onPrimary = OnSodiumGold,
    primaryContainer = SodiumGlowContainer,
    onPrimaryContainer = CreamText,
    secondary = DinerCyan,
    onSecondary = AsphaltInk,
    secondaryContainer = DinerCyanContainer,
    onSecondaryContainer = DinerCyan,
    tertiary = MotelNeonPink,
    onTertiary = CreamText,
    error = RadioCrimson,
    onError = CreamText,
    errorContainer = RadioCrimsonContainer,
    onErrorContainer = CreamText,
    background = AsphaltInk,
    onBackground = CreamText,
    surface = NightSurface,
    onSurface = CreamText,
    surfaceVariant = NightSurfaceElevated,
    onSurfaceVariant = MutedSlate,
    surfaceContainerHigh = NightSurfaceHigh,
    outline = OutlineAmber,
    outlineVariant = NightSurfaceHigh
)

private val BlacktopShapes = Shapes(
    small = RoundedCornerShape(8.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun BlacktopTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = BlacktopColorScheme,
        typography = BlacktopTypography,
        shapes = BlacktopShapes,
        content = content
    )
}
