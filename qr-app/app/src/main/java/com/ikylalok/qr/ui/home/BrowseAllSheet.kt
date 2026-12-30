package com.ikylalok.qr.ui.home

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ikylalok.qr.data.ArtworkItem
import com.ikylalok.qr.data.ArtworksCatalog
import com.ikylalok.qr.ui.bitmap.ArtworkBitmapCache
import com.ikylalok.qr.ui.theme.GeneralSansFontFamily
import com.ikylalok.qr.ui.theme.QrColors
import com.ikylalok.qr.ui.theme.monoTextStyle
import kotlin.random.Random

@Composable
fun BrowseAllSheet(
    onDismiss: () -> Unit,
    onSelectArtwork: (indexInCatalog: Int) -> Unit,
    onEditArtwork: (artworkId: Int) -> Unit,
) {
    BackHandler(onBack = onDismiss)

    var query by remember { mutableStateOf("") }

    val filtered = remember(query) {
        val q = query.trim().lowercase()
        if (q.isEmpty()) {
            ArtworksCatalog.artworks.mapIndexed { idx, item -> idx to item }
        } else {
            ArtworksCatalog.artworks.mapIndexedNotNull { idx, item ->
                if (item.title.lowercase().contains(q) || item.id.toString() == q) {
                    idx to item
                } else {
                    null
                }
            }
        }
    }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(QrColors.Canvas.copy(alpha = 0.96f))
            .windowInsetsPadding(WindowInsets.safeDrawing),
    ) {
        val columns = when {
            maxWidth >= 900.dp -> 4
            maxWidth >= 600.dp -> 3
            else -> 2
        }

        Column(modifier = Modifier.fillMaxSize()) {
            // Header
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "ALL ${ArtworksCatalog.TOTAL_ARTWORKS}",
                        style = monoTextStyle(size = 13.sp, weight = FontWeight.SemiBold, color = QrColors.Ink),
                    )
                    Box(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(QrColors.ControlSurface)
                            .padding(horizontal = 8.dp, vertical = 3.dp),
                    ) {
                        Text(
                            text = "${filtered.size} / ${ArtworksCatalog.TOTAL_ARTWORKS}",
                            style = monoTextStyle(size = 11.sp, weight = FontWeight.Medium, color = QrColors.Muted),
                        )
                    }
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .height(34.dp)
                            .clip(CircleShape)
                            .background(QrColors.White)
                            .border(1.dp, QrColors.Line, CircleShape)
                            .clickable {
                                val randIdx = Random.nextInt(ArtworksCatalog.TOTAL_ARTWORKS)
                                onSelectArtwork(randIdx)
                            }
                            .padding(horizontal = 12.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Shuffle,
                                contentDescription = null,
                                tint = QrColors.Ink,
                                modifier = Modifier.size(14.dp),
                            )
                            Text(
                                text = "Surprise Me",
                                fontFamily = GeneralSansFontFamily,
                                fontWeight = FontWeight.Medium,
                                fontSize = 12.sp,
                                color = QrColors.Ink,
                            )
                        }
                    }

                    Box(
                        modifier = Modifier
                            .height(34.dp)
                            .clip(CircleShape)
                            .background(QrColors.White)
                            .border(1.dp, QrColors.Line, CircleShape)
                            .clickable(onClick = onDismiss)
                            .padding(horizontal = 12.dp),
                        contentAlignment = Alignment.Center,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(
                                text = "Close",
                                fontFamily = GeneralSansFontFamily,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 12.sp,
                                color = QrColors.Ink,
                            )
                            Icon(
                                imageVector = Icons.Rounded.Close,
                                contentDescription = "Close",
                                tint = QrColors.Ink,
                                modifier = Modifier.size(14.dp),
                            )
                        }
                    }
                }
            }

            // Live search input
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp)
                    .padding(bottom = 12.dp)
                    .height(40.dp)
                    .clip(CircleShape)
                    .background(QrColors.White)
                    .border(1.dp, QrColors.Line, CircleShape)
                    .padding(horizontal = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Search,
                    contentDescription = null,
                    tint = QrColors.Subtle,
                    modifier = Modifier.size(17.dp),
                )
                Box(modifier = Modifier.weight(1f)) {
                    if (query.isEmpty()) {
                        Text(
                            text = "Search by title or number",
                            fontFamily = GeneralSansFontFamily,
                            fontSize = 13.sp,
                            color = QrColors.Subtle,
                        )
                    }
                    BasicTextField(
                        value = query,
                        onValueChange = { query = it },
                        singleLine = true,
                        textStyle = TextStyle(
                            fontFamily = GeneralSansFontFamily,
                            fontWeight = FontWeight.Medium,
                            fontSize = 13.sp,
                            color = QrColors.Ink,
                        ),
                        cursorBrush = SolidColor(QrColors.AccentCobalt),
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                if (query.isNotEmpty()) {
                    Icon(
                        imageVector = Icons.Rounded.Close,
                        contentDescription = "Clear search",
                        tint = QrColors.Muted,
                        modifier = Modifier
                            .size(17.dp)
                            .clickable { query = "" },
                    )
                }
            }

            HorizontalDivider(color = QrColors.Ink.copy(alpha = 0.075f))

            LazyVerticalGrid(
                columns = GridCells.Fixed(columns),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                itemsIndexed(
                    items = filtered,
                    key = { _, pair -> pair.second.id },
                ) { _, (catalogIdx, item) ->
                    BrowseCard(
                        item = item,
                        onOpenLightbox = { onSelectArtwork(catalogIdx) },
                        onEdit = { onEditArtwork(item.id) },
                    )
                }
            }
        }
    }
}

@Composable
private fun BrowseCard(
    item: ArtworkItem,
    onOpenLightbox: () -> Unit,
    onEdit: () -> Unit,
) {
    val context = LocalContext.current
    var thumb by remember(item.id) {
        mutableStateOf<ImageBitmap?>(ArtworkBitmapCache.getThumbImmediate(item.id))
    }

    LaunchedEffect(item.id) {
        if (thumb == null) {
            thumb = ArtworkBitmapCache.loadThumb(context, item)
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .shadow(4.dp, RoundedCornerShape(14.dp), clip = false)
            .clip(RoundedCornerShape(14.dp))
            .background(QrColors.White)
            .border(1.dp, QrColors.Line, RoundedCornerShape(14.dp))
            .clickable(onClick = onOpenLightbox)
            .padding(8.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(1f)
                .clip(RoundedCornerShape(8.dp))
                .background(QrColors.White),
        ) {
            val bmp = thumb
            if (bmp != null) {
                Image(
                    bitmap = bmp,
                    contentDescription = "QR code: ${item.title}",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 2.dp, vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = "${item.id.toString().padStart(2, '0')} · ${item.title}",
                fontFamily = GeneralSansFontFamily,
                fontWeight = FontWeight.Medium,
                fontSize = 12.sp,
                color = QrColors.Ink,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                style = TextStyle(fontFeatureSettings = "tnum"),
                modifier = Modifier.weight(1f),
            )

            Box(
                modifier = Modifier
                    .clip(CircleShape)
                    .background(QrColors.ControlSurface)
                    .clickable(onClick = onEdit)
                    .padding(horizontal = 10.dp, vertical = 4.dp),
            ) {
                Text(
                    text = "Edit",
                    fontFamily = GeneralSansFontFamily,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 11.sp,
                    color = QrColors.Ink,
                )
            }
        }
    }
}
