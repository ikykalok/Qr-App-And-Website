package com.ikylalok.qr.ui.studio

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.RotateLeft
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ikylalok.qr.ui.theme.GeneralSansFontFamily
import com.ikylalok.qr.ui.theme.QrColors
import kotlin.math.abs
import kotlin.math.roundToInt

@Composable
fun StudioSlider(
    label: String,
    value: Float,
    min: Float,
    max: Float,
    step: Float,
    defaultValue: Float,
    formatValue: (Float) -> String,
    onChange: (Float) -> Unit,
    onDragStateChange: ((Boolean) -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val pct = ((value - min) / (max - min)).coerceIn(0f, 1f)
    val isChanged = abs(value - defaultValue) > 0.0001f
    val latestOnChange by rememberUpdatedState(onChange)
    val latestOnDragStateChange by rememberUpdatedState(onDragStateChange)
    val haptics = LocalHapticFeedback.current

    fun snapAndEmit(fraction: Float) {
        val raw = min + fraction.coerceIn(0f, 1f) * (max - min)
        val snapped = (raw / step).roundToInt() * step
        val clamped = snapped.coerceIn(min, max)
        latestOnChange(clamped)
    }

    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        BoxWithConstraints(
            modifier = Modifier
                .weight(1f)
                .height(38.dp)
                .clip(RoundedCornerShape(9.dp))
                .background(QrColors.ControlSurface)
                .border(1.dp, QrColors.Ink.copy(alpha = 0.06f), RoundedCornerShape(9.dp))
                .semantics { contentDescription = "$label ${formatValue(value)}" },
        ) {
            val widthPx = with(LocalDensity.current) { maxWidth.toPx() }.coerceAtLeast(1f)

            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .pointerInput(min, max, step, widthPx) {
                        detectTapGestures(
                            onDoubleTap = {
                                haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                latestOnChange(defaultValue)
                            },
                            onTap = { offset -> snapAndEmit(offset.x / widthPx) },
                        )
                    }
                    .pointerInput(min, max, step, widthPx) {
                        detectDragGestures(
                            onDragStart = { offset ->
                                latestOnDragStateChange?.invoke(true)
                                snapAndEmit(offset.x / widthPx)
                            },
                            onDragEnd = { latestOnDragStateChange?.invoke(false) },
                            onDragCancel = { latestOnDragStateChange?.invoke(false) },
                            onDrag = { change, _ ->
                                change.consume()
                                snapAndEmit(change.position.x / widthPx)
                            },
                        )
                    },
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth(pct)
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(
                                    QrColors.AccentCobalt.copy(alpha = 0.12f),
                                    QrColors.AccentCobalt.copy(alpha = 0.22f),
                                )
                            )
                        ),
                )

                if (pct > 0.01f) {
                    Box(
                        modifier = Modifier
                            .fillMaxHeight()
                            .fillMaxWidth(pct),
                        contentAlignment = Alignment.CenterEnd,
                    ) {
                        Box(
                            modifier = Modifier
                                .width(2.dp)
                                .fillMaxHeight()
                                .background(QrColors.AccentCobalt.copy(alpha = 0.6f)),
                        )
                    }
                }

                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = label,
                        fontFamily = GeneralSansFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 13.sp,
                        color = QrColors.Ink,
                    )
                    Text(
                        text = formatValue(value),
                        fontFamily = GeneralSansFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 12.sp,
                        color = QrColors.Ink,
                        style = TextStyle(fontFeatureSettings = "tnum"),
                    )
                }
            }
        }

        if (isChanged) {
            Box(
                modifier = Modifier
                    .width(34.dp)
                    .height(38.dp)
                    .clip(RoundedCornerShape(9.dp))
                    .background(QrColors.ControlSurface)
                    .border(1.dp, QrColors.Ink.copy(alpha = 0.06f), RoundedCornerShape(9.dp))
                    .clickable {
                        haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        onChange(defaultValue)
                    },
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.RotateLeft,
                    contentDescription = "Reset $label",
                    tint = QrColors.Muted,
                    modifier = Modifier.size(15.dp),
                )
            }
        }
    }
}
