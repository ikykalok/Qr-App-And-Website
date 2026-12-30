package com.ikylalok.qr.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.ikylalok.qr.R
import com.ikylalok.qr.data.SharedTokenHex

object QrColors {
    val Canvas = Color(SharedTokenHex.CANVAS_BASE)
    val CanvasFog = Color(SharedTokenHex.CANVAS_FOG)
    val Lilac = CanvasFog
    val Ink = Color(SharedTokenHex.INK_PRIMARY)
    val InkHover = Color(SharedTokenHex.INK_HOVER)
    val CtaDark = Color(SharedTokenHex.CTA_DARK)
    val Bone = Color(SharedTokenHex.CTA_TEXT)
    val Muted = Color(SharedTokenHex.INK_SECONDARY)
    val Subtle = Color(SharedTokenHex.INK_MUTED)
    val AccentCobalt = Color(SharedTokenHex.ACCENT_COBALT)
    val Panel = Color(SharedTokenHex.SURFACE_PANEL)
    val ControlSurface = Color(SharedTokenHex.SURFACE_CONTROL)
    val SliderFill = Color(SharedTokenHex.SURFACE_SLIDER_FILL)
    val Line = Color(SharedTokenHex.HAIRLINE)
    val White = Color(SharedTokenHex.SURFACE_GLASS)
    val GoodGreen = Color(SharedTokenHex.SEMANTIC_SUCCESS)
    val GoodBg = Color(SharedTokenHex.SEMANTIC_SUCCESS_BG)
    val WarnAmber = Color(SharedTokenHex.SEMANTIC_WARN)
    val WarnBg = Color(SharedTokenHex.SEMANTIC_WARN_BG)
    val ErrorRed = Color(SharedTokenHex.SEMANTIC_DANGER)
    val ErrorBorder = Color(SharedTokenHex.SEMANTIC_DANGER)
    val ErrorBg = Color(SharedTokenHex.SEMANTIC_DANGER_BG)
}

val GeneralSansFontFamily = FontFamily(
    Font(R.font.general_sans_regular, FontWeight.Normal),
    Font(R.font.general_sans_medium, FontWeight.Medium),
    Font(R.font.general_sans_semibold, FontWeight.SemiBold),
    Font(R.font.general_sans_bold, FontWeight.Bold),
)

private val QrColorScheme = lightColorScheme(
    primary = QrColors.CtaDark,
    onPrimary = QrColors.Bone,
    secondary = QrColors.Muted,
    onSecondary = QrColors.White,
    tertiary = QrColors.AccentCobalt,
    background = QrColors.Canvas,
    onBackground = QrColors.Ink,
    surface = QrColors.Panel,
    onSurface = QrColors.Ink,
    surfaceVariant = QrColors.ControlSurface,
    onSurfaceVariant = QrColors.Muted,
    outline = QrColors.Line,
    error = QrColors.ErrorBorder,
)

private val QrTypography = Typography(
    displayLarge = TextStyle(
        fontFamily = GeneralSansFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 44.sp,
        lineHeight = 45.sp,
        letterSpacing = (-0.035).em,
    ),
    headlineMedium = TextStyle(
        fontFamily = GeneralSansFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 22.sp,
        lineHeight = 26.sp,
        letterSpacing = (-0.02).em,
    ),
    bodyLarge = TextStyle(
        fontFamily = GeneralSansFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        lineHeight = 24.sp,
        letterSpacing = (-0.01).em,
    ),
    bodyMedium = TextStyle(
        fontFamily = GeneralSansFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        letterSpacing = (-0.01).em,
    ),
    labelMedium = TextStyle(
        fontFamily = GeneralSansFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.02.em,
        fontFeatureSettings = "tnum",
    ),
)

fun monoTextStyle(
    size: TextUnit = 12.sp,
    weight: FontWeight = FontWeight.Medium,
    color: Color = QrColors.Ink,
): TextStyle = TextStyle(
    fontFamily = GeneralSansFontFamily,
    fontWeight = weight,
    fontSize = size,
    lineHeight = size * 1.35f,
    letterSpacing = 0.02.em,
    fontFeatureSettings = "tnum",
    color = color,
)

@Composable
fun QrTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = QrColorScheme,
        typography = QrTypography,
        content = content,
    )
}
