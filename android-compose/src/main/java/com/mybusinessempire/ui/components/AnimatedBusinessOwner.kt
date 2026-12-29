package com.mybusinessempire.ui.components

import androidx.annotation.DrawableRes
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.mybusinessempire.R
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

/**
 * High-level behavioral animation states for the Young CEO character.
 */
enum class OwnerAnimationState {
    IDLE,
    WALKING,
    GREETING,
    SPEAKING,
    CELEBRATING,
}

/**
 * Open-space Indian market district backgrounds matching your drawable resources.
 */
enum class MarketDistrict(
    val displayName: String,
    val city: String,
    @DrawableRes val backgroundRes: Int,
) {
    DALAL_STREET("Dalal Street", "Mumbai", R.drawable.bg_dalal_street),
    ZAVERI_BAZAAR("Zaveri Bazaar", "Mumbai & Delhi", R.drawable.bg_zaveri_bazaar),
    CRAWFORD_MARKET("Crawford Market", "Mumbai", R.drawable.bg_crawford_market),
    LINKING_ROAD("Linking Road", "Mumbai", R.drawable.bg_linking_road),
    CHANDNI_CHOWK("Chandni Chowk", "New Delhi", R.drawable.bg_chandni_chowk),
    BKC("BKC Promenade", "Mumbai", R.drawable.bg_bkc),
}

private val IDLE_FRAMES = listOf(
    R.drawable.ceo_idle,
    R.drawable.ceo_confident,
)

private val WALK_FRAMES = listOf(
    R.drawable.ceo_walk_1,
    R.drawable.ceo_walk_2,
    R.drawable.ceo_walk_3,
    R.drawable.ceo_walk_4,
)

private val SPEAKING_FRAMES = listOf(
    R.drawable.ceo_idle,
    R.drawable.ceo_talk_open,
    R.drawable.ceo_present,
    R.drawable.ceo_talk_o,
    R.drawable.ceo_point_talk,
)

/**
 * Reusable Character Animation Controller (`AnimatedBusinessOwner`).
 *
 * Features:
 * - Instant frame swaps (no blurry crossfade) for crisp 2D cartoon lip-sync.
 * - IDLE: alternates `ceo_idle` <-> `ceo_confident` every 3s with gentle ±3dp breathing bob.
 * - GREETING: displays `ceo_wave`.
 * - SPEAKING: rapidly loops lip-sync & gesture frames every 150ms–200ms (`175ms` default).
 * - CELEBRATING: displays `ceo_happy_laugh` with an energetic upward bounce.
 * - Automatically returns to IDLE when [speechBubbleText] clears or [isAudioPlaying] becomes false
 *   (or after [autoReturnDurationMs] for one-shot Greeting / Celebrating clips).
 * - Mirrors cleanly horizontally (`scaleX = -1f`) when [facingLeft] is true.
 * - Draws a soft oval drop shadow underneath the sneakers to ground the character on the plaza.
 */
@Composable
fun AnimatedBusinessOwner(
    state: OwnerAnimationState,
    facingLeft: Boolean = false,
    characterHeight: Dp = 250.dp,
    lipSyncIntervalMs: Long = 175L,
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
) {
    var idleIndex by remember { mutableIntStateOf(0) }
    var walkIndex by remember { mutableIntStateOf(0) }
    var speakIndex by remember { mutableIntStateOf(0) }

    // Drive instant frame swaps using exact coroutine delays (zero crossfade blur!)
    LaunchedEffect(state, lipSyncIntervalMs) {
        when (state) {
            OwnerAnimationState.IDLE -> {
                idleIndex = 0
                while (true) {
                    delay(3_000L)
                    idleIndex = (idleIndex + 1) % IDLE_FRAMES.size
                }
            }

            OwnerAnimationState.WALKING -> {
                walkIndex = 0
                while (true) {
                    delay(145L)
                    walkIndex = (walkIndex + 1) % WALK_FRAMES.size
                }
            }

            OwnerAnimationState.SPEAKING -> {
                speakIndex = 0
                val stepMs = lipSyncIntervalMs.coerceIn(150L, 200L)
                while (true) {
                    delay(stepMs)
                    speakIndex = (speakIndex + 1) % SPEAKING_FRAMES.size
                }
            }

            OwnerAnimationState.GREETING,
            OwnerAnimationState.CELEBRATING -> Unit
        }
    }

    @DrawableRes
    val activeDrawable = when (state) {
        OwnerAnimationState.IDLE -> IDLE_FRAMES[idleIndex]
        OwnerAnimationState.WALKING -> WALK_FRAMES[walkIndex]
        OwnerAnimationState.GREETING -> R.drawable.ceo_wave
        OwnerAnimationState.SPEAKING -> SPEAKING_FRAMES[speakIndex]
        OwnerAnimationState.CELEBRATING -> R.drawable.ceo_happy_laugh
    }

    // Subtle breathing bob in IDLE (±3dp) & lively upward bounce in CELEBRATING
    val infiniteTransition = rememberInfiniteTransition(label = "owner_motion")

    val breathingOffsetY by infiniteTransition.animateFloat(
        initialValue = -3f,
        targetValue = 3f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1_500, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "breathing_y",
    )

    val celebrateBounceY by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = -18f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 360, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "celebrate_bounce",
    )

    val shadowScale by infiniteTransition.animateFloat(
        initialValue = 1.0f,
        targetValue = 0.80f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 360, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "shadow_scale",
    )

    val offsetYDp = when (state) {
        OwnerAnimationState.IDLE -> breathingOffsetY
        OwnerAnimationState.CELEBRATING -> celebrateBounceY
        OwnerAnimationState.WALKING, OwnerAnimationState.GREETING, OwnerAnimationState.SPEAKING -> 0f
    }

    val effectiveShadowScale = if (state == OwnerAnimationState.CELEBRATING) shadowScale else 1f
    val charWidth = characterHeight * 0.72f

    Box(
        modifier = modifier
            .width(charWidth)
            .height(characterHeight + 18.dp)
            .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier),
        contentAlignment = Alignment.BottomCenter,
    ) {
        // Soft grounded oval drop shadow directly beneath sneakers
        Canvas(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 2.dp)
                .size(width = charWidth * 0.56f * effectiveShadowScale, height = 18.dp),
        ) {
            drawOval(
                brush = Brush.radialGradient(
                    colors = listOf(
                        Color.Black.copy(alpha = 0.34f * effectiveShadowScale),
                        Color.Black.copy(alpha = 0.14f * effectiveShadowScale),
                        Color.Transparent,
                    ),
                    center = Offset(size.width / 2f, size.height / 2f),
                    radius = size.width / 2f,
                ),
                topLeft = Offset.Zero,
                size = Size(size.width, size.height),
            )
        }

        // Crisp instant-swap PNG sprite (no Crossfade!)
        Image(
            painter = painterResource(id = activeDrawable),
            contentDescription = "Young CEO - ${state.name}",
            contentScale = ContentScale.Fit,
            modifier = Modifier
                .height(characterHeight)
                .width(charWidth)
                .offset { IntOffset(0, offsetYDp.dp.toPx().roundToInt()) }
                .graphicsLayer {
                    scaleX = if (facingLeft) -1f else 1f
                },
        )
    }
}

/**
 * Full Open-Space Market Scene hosting the background district, floating speech bubble,
 * grounded `AnimatedBusinessOwner`, auto-return-to-IDLE logic, and an interactive preview bar.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BusinessOwnerMarketPreviewScreen(
    modifier: Modifier = Modifier,
) {
    var selectedMarket by remember { mutableStateOf(MarketDistrict.CRAWFORD_MARKET) }
    var animState by remember { mutableStateOf(OwnerAnimationState.IDLE) }
    var facingLeft by remember { mutableStateOf(false) }
    var speechBubbleText by remember { mutableStateOf<String?>(null) }
    var isAudioPlaying by remember { mutableStateOf(false) }

    // Automatically return to IDLE when speech bubble closes or voiceover finishes
    LaunchedEffect(animState, speechBubbleText, isAudioPlaying) {
        when (animState) {
            OwnerAnimationState.SPEAKING -> {
                if (speechBubbleText == null && !isAudioPlaying) {
                    animState = OwnerAnimationState.IDLE
                } else {
                    // Demo timeout simulating voiceover ending after 4 seconds
                    delay(4_000L)
                    speechBubbleText = null
                    isAudioPlaying = false
                    animState = OwnerAnimationState.IDLE
                }
            }

            OwnerAnimationState.GREETING -> {
                delay(2_200L)
                animState = OwnerAnimationState.IDLE
            }

            OwnerAnimationState.CELEBRATING -> {
                delay(2_800L)
                animState = OwnerAnimationState.IDLE
            }

            OwnerAnimationState.IDLE,
            OwnerAnimationState.WALKING -> Unit
        }
    }

    Box(modifier = modifier.fillMaxSize()) {
        // 1. Full-screen open-space market district background
        Image(
            painter = painterResource(id = selectedMarket.backgroundRes),
            contentDescription = selectedMarket.displayName,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )

        // Subtle warm bottom vignette for crisp foreground contrast
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(220.dp)
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Transparent, Color(0xAA0F172A)),
                    ),
                ),
        )

        // 2. Top Market District Selector Bar
        FlowRow(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .padding(horizontal = 12.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            MarketDistrict.entries.forEach { market ->
                FilterChip(
                    selected = market == selectedMarket,
                    onClick = {
                        selectedMarket = market
                        animState = OwnerAnimationState.GREETING // Wave when entering a market!
                    },
                    label = {
                        Text(
                            text = market.displayName,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    },
                )
            }
        }

        // 3. Foreground Character + Optional Speech Bubble grounded on plaza floor
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 110.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            if (speechBubbleText != null) {
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = Color.White,
                    shadowElevation = 8.dp,
                    modifier = Modifier.padding(horizontal = 24.dp, vertical = 6.dp),
                ) {
                    Text(
                        text = speechBubbleText!!,
                        color = Color(0xFF0F172A),
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                    )
                }
            }

            AnimatedBusinessOwner(
                state = animState,
                facingLeft = facingLeft,
                characterHeight = 250.dp,
                lipSyncIntervalMs = 175L,
            )
        }

        // 4. Interactive Preview Test Button Bar
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = Color(0xDD0F172A),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(12.dp),
        ) {
            Column(
                modifier = Modifier.padding(10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = "${selectedMarket.displayName} (${selectedMarket.city}) • State: ${animState.name}",
                    color = Color(0xFFFDE047),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                Spacer(Modifier.height(6.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp, Alignment.CenterHorizontally),
                ) {
                    PreviewStateButton("Idle", Color(0xFF334155)) {
                        speechBubbleText = null
                        isAudioPlaying = false
                        animState = OwnerAnimationState.IDLE
                    }
                    PreviewStateButton("Walk", Color(0xFF0EA5E9)) {
                        speechBubbleText = null
                        animState = OwnerAnimationState.WALKING
                    }
                    PreviewStateButton("Greet", Color(0xFF2563EB)) {
                        speechBubbleText = null
                        animState = OwnerAnimationState.GREETING
                    }
                    PreviewStateButton("Speak", Color(0xFFD97706)) {
                        speechBubbleText = "Welcome! Best deal in ${selectedMarket.displayName} today!"
                        isAudioPlaying = true
                        animState = OwnerAnimationState.SPEAKING
                    }
                    PreviewStateButton("Party", Color(0xFF16A34A)) {
                        speechBubbleText = null
                        animState = OwnerAnimationState.CELEBRATING
                    }
                    PreviewStateButton(if (facingLeft) "→" else "←", Color(0xFF7C3AED)) {
                        facingLeft = !facingLeft
                    }
                }
            }
        }
    }
}

@Composable
private fun PreviewStateButton(
    label: String,
    containerColor: Color,
    onClick: () -> Unit,
) {
    Button(
        onClick = onClick,
        colors = ButtonDefaults.buttonColors(containerColor = containerColor),
        shape = RoundedCornerShape(12.dp),
        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 10.dp, vertical = 6.dp),
    ) {
        Text(text = label, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = Color.White)
    }
}

@Preview(showBackground = true, widthDp = 840, heightDp = 412)
@Composable
private fun AnimatedBusinessOwnerLandscapePreview() {
    BusinessOwnerMarketPreviewScreen()
}
