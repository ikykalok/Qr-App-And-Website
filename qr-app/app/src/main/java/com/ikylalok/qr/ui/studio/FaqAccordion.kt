package com.ikylalok.qr.ui.studio

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ikylalok.qr.data.SharedContent
import com.ikylalok.qr.ui.theme.GeneralSansFontFamily
import com.ikylalok.qr.ui.theme.QrColors

@Composable
fun FaqAccordion(modifier: Modifier = Modifier) {
    var openIndex by remember { mutableStateOf<Int?>(null) }
    val faqItems = SharedContent.faqItems

    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(Color.White.copy(alpha = 0.86f))
            .border(1.dp, QrColors.Ink.copy(alpha = 0.08f), RoundedCornerShape(18.dp))
            .padding(horizontal = 16.dp, vertical = 8.dp),
    ) {
        faqItems.forEachIndexed { idx, item ->
            val isOpen = openIndex == idx
            val plusRotation by animateFloatAsState(
                targetValue = if (isOpen) 180f else 0f,
                animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
                label = "faqIcon",
            )
            val verticalArmRotation by animateFloatAsState(
                targetValue = if (isOpen) 0f else 90f,
                animationSpec = tween(220),
                label = "faqArm",
            )

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { openIndex = if (isOpen) null else idx },
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = item.question,
                        fontFamily = GeneralSansFontFamily,
                        fontWeight = FontWeight.Medium,
                        fontSize = 15.sp,
                        lineHeight = 20.sp,
                        color = QrColors.Ink,
                        modifier = Modifier
                            .weight(1f)
                            .padding(end = 16.dp),
                    )
                    Box(
                        modifier = Modifier
                            .size(14.dp)
                            .rotate(plusRotation),
                        contentAlignment = Alignment.Center,
                    ) {
                        Box(
                            modifier = Modifier
                                .width(12.dp)
                                .height(1.5.dp)
                                .background(if (isOpen) QrColors.Ink else QrColors.Muted),
                        )
                        Box(
                            modifier = Modifier
                                .width(12.dp)
                                .height(1.5.dp)
                                .rotate(verticalArmRotation)
                                .background(if (isOpen) QrColors.Ink else QrColors.Muted),
                        )
                    }
                }

                AnimatedVisibility(
                    visible = isOpen,
                    enter = fadeIn(tween(180)) + expandVertically(tween(240)),
                    exit = fadeOut(tween(140)) + shrinkVertically(tween(200)),
                ) {
                    Text(
                        text = item.answer,
                        fontFamily = GeneralSansFontFamily,
                        fontWeight = FontWeight.Normal,
                        fontSize = 14.sp,
                        lineHeight = 21.sp,
                        color = QrColors.Muted,
                        modifier = Modifier.padding(bottom = 16.dp),
                    )
                }
            }

            if (idx < faqItems.lastIndex) {
                HorizontalDivider(color = QrColors.Line, thickness = 1.dp)
            }
        }
    }
}
