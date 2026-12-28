package si.motoservice.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val Colors = lightColorScheme(
    primary = Rust,
    onPrimary = Color.White,
    primaryContainer = RustSoft,
    onPrimaryContainer = Rust,
    secondaryContainer = RustSoft,
    onSecondaryContainer = Rust,
    background = Page,
    onBackground = Ink,
    surface = Page,
    onSurface = Ink,
    onSurfaceVariant = Muted,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color.White,
    surfaceContainer = Color.White,
    surfaceContainerHigh = Color.White,
    surfaceContainerHighest = Color.White,
    outline = Line,
    outlineVariant = Line,
    error = OverdueColor,
)

@Composable
fun MotoServiceTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Colors, typography = Typography, content = content)
}
