"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Grid3x3,
  HelpCircle,
  Search,
  Shuffle,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ARTWORKS, TOTAL_ARTWORKS, type ArtworkItem } from "@/data/visualcodes/artworks";
import { Backdrop } from "./Backdrop";

type GalleryMode = "spiral" | "orbit" | "helix" | "tunnel" | "wave";

const MODES: { id: GalleryMode; label: string; keycap: string }[] = [
  { id: "spiral", label: "Spiral", keycap: "1" },
  { id: "orbit", label: "Orbit", keycap: "2" },
  { id: "helix", label: "Helix", keycap: "3" },
  { id: "tunnel", label: "Tunnel", keycap: "4" },
  { id: "wave", label: "Wave", keycap: "5" },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: "1 – 5", action: "Switch 3D formation" },
  { keys: "Scroll / ↑ ↓", action: "Travel through gallery" },
  { keys: "← →", action: "Rotate formation" },
  { keys: "+ / −", action: "Zoom camera" },
  { keys: "Enter / Space", action: "Open centered card" },
  { keys: "Esc", action: "Close open overlay" },
];

const ITEM_SIZE = 100;
const AUTO_ROTATE_DEG = 5.6;
const DEPTH_FOG = 0.56;
const PARALLAX_STRENGTH = 1;
const FLOAT_PCT = 100;
const SPIRAL_RADIUS_FACTOR = 0.74;
const SPIRAL_SCALE = 1.24;
const ORBIT_RADIUS_FACTOR = 1.42;
const ORBIT_SCALE = 0.78;
const ORBIT_ZOOM_MIN = -1.25;
const ORBIT_ZOOM_MAX = 0.85;
const ORBIT_ZOOM_DEFAULT = -0.55;
const GENERIC_ZOOM_MIN = -0.55;
const GENERIC_ZOOM_MAX = 0.45;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const FRONT_RES_MULT = 2;
const HOVER_SLOWDOWN = 0.32;
const HOVER_SCALE = 1.06;
const CORNER_RADIUS = 10;
const PARALLAX_ORIGIN = { x: 84, y: 54 };
const PARALLAX_CAMERA = 16;
const PARALLAX_TITLE = 5;
const DEPTH_JITTER = 0.4;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function wrapMod(val: number, mod: number): number {
  return ((val % mod) + mod) % mod;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 1831565813) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildInterleavedSequence(): number[] {
  const originals = Array.from({ length: 48 }, (_, i) => i);
  const additions = Array.from({ length: Math.max(0, ARTWORKS.length - 48) }, (_, i) => 48 + i);

  const rngA = createRng(7919);
  for (let i = originals.length - 1; i > 0; i--) {
    const j = Math.floor(rngA() * (i + 1));
    [originals[i], originals[j]] = [originals[j], originals[i]];
  }

  const rngB = createRng(4242);
  for (let i = additions.length - 1; i > 0; i--) {
    const j = Math.floor(rngB() * (i + 1));
    [additions[i], additions[j]] = [additions[j], additions[i]];
  }

  const seq: number[] = [];
  let oi = 0;
  let ai = 0;
  while (oi < originals.length || ai < additions.length) {
    if (oi < originals.length) {
      seq.push(originals[oi++]);
    }
    const batch =
      ai + 3 <= additions.length ? (seq.length % 7 === 0 ? 4 : 3) : additions.length - ai;
    for (let k = 0; k < batch && ai < additions.length; k++) {
      seq.push(additions[ai++]);
    }
  }
  return seq;
}

const INTERLEAVED_SEQUENCE = buildInterleavedSequence();

function getResponsiveConfig(width: number) {
  if (width <= 809.98) {
    return {
      fov: 70,
      cameraDistance: 7.5,
      ringRadius: 4.5,
      rowSpacing: 5.8,
      cardSize: 1.15,
      perRing: 10,
    };
  }
  if (width < 1024) {
    return {
      fov: 60,
      cameraDistance: 11,
      ringRadius: 6.5,
      rowSpacing: 5,
      cardSize: 1.48,
      perRing: 12,
    };
  }
  return {
    fov: 50,
    cameraDistance: 13,
    ringRadius: 7.8,
    rowSpacing: 7,
    cardSize: 1.68,
    perRing: 12,
  };
}

interface GalleryCard {
  index: number;
  row: number;
  slot: number;
  globeY: number;
  globeRadius: number;
  globeAngle: number;
  spiralAngle: number;
  spiralBaseY: number;
  sourceIndex: number;
  depth: number;
  floatDuration: number;
  floatDelay: number;
  floatTilt: number;
}

interface LayoutMetrics {
  cfg: ReturnType<typeof getResponsiveConfig>;
  totalCards: number;
  numRings: number;
  perRing: number;
  perspective: number;
  unit: number;
  cardSize: number;
  ringRadius: number;
  spiralRadius: number;
  orbitRadius: number;
  totalHeight: number;
  viewportW: number;
  viewportH: number;
  cards: GalleryCard[];
  initialRotation: number;
}

interface AnimState {
  rotation: number;
  spinBoost: number;
  scroll: number;
  scrollTarget: number;
  orbitZoom: number;
  orbitZoomTarget: number;
  zoomOffset: number;
  zoomOffsetTarget: number;
  speedFactor: number;
  pointerX: number;
  pointerY: number;
  parallaxX: number;
  parallaxY: number;
  hoveredCard: HTMLDivElement | null;
  touchY: number | null;
  touchX: number | null;
  touchVelY: number;
  touchLastTime: number;
}

interface ModePoint {
  x: number;
  y: number;
  z: number;
  depth: number;
  reach: number;
  scale: number;
  extraOpacity: number;
}

function computeSingleModePos(
  modeIdx: number,
  card: GalleryCard,
  st: AnimState,
  layout: LayoutMetrics
): ModePoint {
  const { totalCards, numRings, perRing, unit, perspective, ringRadius, cfg } = layout;

  if (modeIdx === 0) {
    const sAngle = card.spiralAngle + st.rotation;
    const sRad = (layout.spiralRadius + card.depth) * unit;
    const rawY = card.spiralBaseY + st.scroll;
    const halfH = layout.totalHeight / 2;
    const wrappedY = wrapMod(rawY + halfH, layout.totalHeight) - halfH;
    const x = Math.sin(sAngle) * sRad;
    const y = wrappedY * unit;
    const depth = Math.cos(sAngle) * sRad;
    const z = depth + st.zoomOffset * perspective;
    const yAbs = Math.abs(y);
    const fadeStart = layout.viewportH * 0.54;
    const fadeEnd = layout.viewportH * 0.78;
    const extraOpacity =
      yAbs >= fadeEnd
        ? 0
        : yAbs <= fadeStart
          ? 1
          : 1 - (yAbs - fadeStart) / (fadeEnd - fadeStart);
    return { x, y, z, depth, reach: sRad, scale: SPIRAL_SCALE, extraOpacity };
  }

  if (modeIdx === 1) {
    const gAngle = card.globeAngle + st.rotation;
    const gRad = (layout.orbitRadius + card.depth) * unit;
    const x = Math.sin(gAngle) * card.globeRadius * gRad;
    const y = -card.globeY * gRad;
    const depth = Math.cos(gAngle) * card.globeRadius * gRad;
    const z = depth + st.orbitZoom * perspective;
    return { x, y, z, depth, reach: gRad, scale: ORBIT_SCALE, extraOpacity: 1 };
  }

  if (modeIdx === 2) {
    const strand = card.index % 2;
    const step = Math.floor(card.index / 2);
    const totalSteps = Math.ceil(totalCards / 2);
    const helixHeight = totalSteps * cfg.rowSpacing * 0.28;
    const baseY = (step / totalSteps - 0.5) * helixHeight;
    const halfH = helixHeight / 2;
    const wrappedY = wrapMod(baseY + st.scroll * 1.15 + halfH, helixHeight) - halfH;
    const angle = step * 0.44 + strand * Math.PI + st.rotation * 1.1;
    const hRad = (ringRadius * 0.8 + card.depth * 0.6) * unit;
    const x = Math.sin(angle) * hRad;
    const y = wrappedY * unit;
    const depth = Math.cos(angle) * hRad;
    const z = depth + st.zoomOffset * perspective;
    const yAbs = Math.abs(y);
    const fadeStart = layout.viewportH * 0.54;
    const fadeEnd = layout.viewportH * 0.78;
    const extraOpacity =
      yAbs >= fadeEnd
        ? 0
        : yAbs <= fadeStart
          ? 1
          : 1 - (yAbs - fadeStart) / (fadeEnd - fadeStart);
    return { x, y, z, depth, reach: hRad, scale: 1.08, extraOpacity };
  }

  if (modeIdx === 3) {
    const zProgress = wrapMod(card.row / numRings + st.scroll * 0.014, 1);
    const zWorld = (-7.6 + zProgress * 8.2) * perspective;
    const tAngle = (card.slot / perRing) * Math.PI * 2 + card.row * 0.28 + st.rotation * 0.7;
    const radialJitter = card.slot % 2 === 0 ? 0.32 : -0.22;
    const tRad = (ringRadius * 1.02 + radialJitter + card.depth * 0.5) * unit;
    const x = Math.sin(tAngle) * tRad;
    const y = Math.cos(tAngle) * tRad * 0.78;
    const z = zWorld + st.zoomOffset * perspective * 0.65;
    const depth = z + 0.12 * perspective;
    const zInPersp = z / perspective;
    const extraOpacity =
      zInPersp < -2.45
        ? 0
        : smoothstep(-2.45, -1.65, zInPersp) * (1 - smoothstep(0.84, 1, zProgress));
    return { x, y, z, depth, reach: tRad, scale: 1.04, extraOpacity };
  }

  const rows = 4;
  const cols = Math.ceil(totalCards / rows);
  const row = card.index % rows;
  const col = Math.floor(card.index / rows);
  const u = wrapMod(col / cols + st.scroll * 0.008 + st.rotation * 0.015, 1);
  const spreadX = ringRadius * 11.2 * unit;
  const x = (u - 0.5) * spreadX;
  const phase = (u - 0.5) * Math.PI * 9.5 + row * 1.1 + st.rotation * 0.65;
  const y =
    ((row - 1.5) * cfg.rowSpacing * 0.44 + Math.sin(phase) * cfg.rowSpacing * 0.34) * unit;
  const reach = ringRadius * 0.72 * unit;
  const depth = Math.cos(phase) * (ringRadius * 0.68 + card.depth * 0.45) * unit;
  const z = depth + st.zoomOffset * perspective;
  const xAbs = Math.abs(x);
  const xFadeStart = layout.viewportW * 0.48;
  const xFadeEnd = layout.viewportW * 0.7;
  const edgeWrap = Math.min(u, 1 - u);
  const screenFade =
    xAbs >= xFadeEnd
      ? 0
      : xAbs <= xFadeStart
        ? 1
        : 1 - (xAbs - xFadeStart) / (xFadeEnd - xFadeStart);
  const extraOpacity = screenFade * clamp(edgeWrap / 0.03, 0, 1);
  return { x, y, z, depth, reach, scale: 1.0, extraOpacity };
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

function QrBrandMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3.25" y="3.25" width="1.5" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="11.25" y="3.25" width="1.5" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3.25" y="11.25" width="1.5" height="1.5" rx="0.4" fill="currentColor" />
      <rect x="9.5" y="9.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="12.5" y="9.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="9.5" y="12.5" width="2" height="2" rx="0.5" fill="currentColor" />
      <rect x="12.5" y="12.5" width="2" height="2" rx="0.5" fill="#3B5BFF" />
    </svg>
  );
}

export function GalleryHome() {
  const router = useRouter();
  const [mode, setMode] = useState<GalleryMode>("spiral");
  const [aboutOpen, setAboutOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browseQuery, setBrowseQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [closingViewer, setClosingViewer] = useState(false);
  const [viewport, setViewport] = useState({ width: 1440, height: 900 });
  const [cursorVisible, setCursorVisible] = useState(false);
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number }>({
    left: 4,
    width: 72,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const browseRef = useRef<HTMLDivElement | null>(null);
  const browseInputRef = useRef<HTMLInputElement | null>(null);
  const modeDockRef = useRef<HTMLDivElement | null>(null);
  const modeBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cameraRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<{ back: (HTMLDivElement | null)[]; front: (HTMLDivElement | null)[] }>({
    back: [],
    front: [],
  });
  const titleWrapRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);

  const modeWeightsRef = useRef<number[]>([1, 0, 0, 0, 0]);
  const targetModeIdxRef = useRef<number>(0);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const activeIndexRef = useRef<number | null>(null);
  const browseOpenRef = useRef<boolean>(false);
  const resumeRafRef = useRef<(() => void) | null>(null);
  const preloadedFullRef = useRef<Set<number>>(new Set());
  const preloadedRawRef = useRef<Set<number>>(new Set());

  const updateIndicator = useCallback(() => {
    const idx = MODES.findIndex((m) => m.id === mode);
    const btn = modeBtnRefs.current[idx];
    if (btn) {
      setIndicatorStyle({ left: btn.offsetLeft, width: btn.offsetWidth });
    }
  }, [mode]);

  useEffect(() => {
    targetModeIdxRef.current = MODES.findIndex((m) => m.id === mode);
    updateIndicator();
  }, [mode, updateIndicator]);

  useEffect(() => {
    updateIndicator();
  }, [viewport.width, updateIndicator]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    browseOpenRef.current = browseOpen;
    if (activeIndex !== null || browseOpen) {
      pressedKeysRef.current.clear();
    } else {
      resumeRafRef.current?.();
    }
  }, [activeIndex, browseOpen]);

  const animStateRef = useRef<AnimState>({
    rotation: 0,
    spinBoost: 0,
    scroll: 0,
    scrollTarget: 0,
    orbitZoom: ORBIT_ZOOM_DEFAULT,
    orbitZoomTarget: ORBIT_ZOOM_DEFAULT,
    zoomOffset: 0,
    zoomOffsetTarget: 0,
    speedFactor: 1,
    pointerX: 0,
    pointerY: 0,
    parallaxX: 0,
    parallaxY: 0,
    hoveredCard: null,
    touchY: null,
    touchX: null,
    touchVelY: 0,
    touchLastTime: 0,
  });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w > 0 && h > 0) {
        setViewport((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h }
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = useMemo<LayoutMetrics>(() => {
    const cfg = getResponsiveConfig(viewport.width);
    const { perRing } = cfg;
    const totalCards = TOTAL_ARTWORKS;
    const numRings = Math.ceil(totalCards / perRing);
    const perspective = viewport.height / 2 / Math.tan((cfg.fov * Math.PI) / 360);
    const unit = perspective / cfg.cameraDistance;
    const cardSize = cfg.cardSize * Math.min(1.3, Math.max(0.6, ITEM_SIZE / 100));
    const ringRadius = cfg.ringRadius;
    const spiralRadius = ringRadius * SPIRAL_RADIUS_FACTOR;
    const orbitRadius = ringRadius * ORBIT_RADIUS_FACTOR;
    const totalHeight = (totalCards / perRing) * cfg.rowSpacing;

    const cards: GalleryCard[] = [];
    for (let idx = 0; idx < totalCards; idx++) {
      const r = Math.floor(idx / perRing);
      const s = idx % perRing;
      const crng = createRng(r * 131 + s * 977 + 5);
      const globeY = 1 - (2 * (idx + 0.5)) / totalCards;
      cards.push({
        index: idx,
        row: r,
        slot: s,
        globeY,
        globeRadius: Math.sqrt(Math.max(0, 1 - globeY * globeY)),
        globeAngle: idx * GOLDEN_ANGLE,
        spiralAngle: (s / perRing) * Math.PI * 2,
        spiralBaseY: (idx / totalCards - 0.5) * totalHeight,
        sourceIndex: INTERLEAVED_SEQUENCE[idx],
        depth: (crng() * 2 - 1) * DEPTH_JITTER * cardSize * (FLOAT_PCT / 100),
        floatDuration: 6 + crng() * 4,
        floatDelay: crng() * 10,
        floatTilt: (crng() < 0.5 ? -1 : 1) * (0.6 + crng() * 0.9),
      });
    }

    return {
      cfg,
      totalCards,
      numRings,
      perRing,
      perspective,
      unit,
      cardSize,
      ringRadius,
      spiralRadius,
      orbitRadius,
      totalHeight,
      viewportW: viewport.width,
      viewportH: viewport.height,
      cards,
      initialRotation: Math.PI / perRing,
    };
  }, [viewport.width, viewport.height]);

  const preloadFullArtwork = useCallback((sourceIdx: number) => {
    if (preloadedFullRef.current.has(sourceIdx)) return;
    const art = ARTWORKS[sourceIdx];
    if (!art) return;
    preloadedFullRef.current.add(sourceIdx);
    const img = new Image();
    img.decoding = "async";
    img.src = art.imageSrc;
  }, []);

  const preloadRawArtwork = useCallback((sourceIdx: number) => {
    if (preloadedRawRef.current.has(sourceIdx)) return;
    const art = ARTWORKS[sourceIdx];
    if (!art) return;
    preloadedRawRef.current.add(sourceIdx);
    const img = new Image();
    img.decoding = "async";
    img.src = art.rawImageSrc;
  }, []);

  const computeBlendedPos = useCallback(
    (card: GalleryCard): ModePoint => {
      const weights = modeWeightsRef.current;
      const st = animStateRef.current;
      let x = 0;
      let y = 0;
      let z = 0;
      let depth = 0;
      let reach = 0;
      let scale = 0;
      let extraOpacity = 0;

      for (let i = 0; i < 5; i++) {
        const w = weights[i];
        if (w <= 0.0005) continue;
        const pt = computeSingleModePos(i, card, st, layout);
        if (w > 0.999) {
          return { ...pt, reach: Math.max(1, pt.reach) };
        }
        x += pt.x * w;
        y += pt.y * w;
        z += pt.z * w;
        depth += pt.depth * w;
        reach += pt.reach * w;
        scale += pt.scale * w;
        extraOpacity += pt.extraOpacity * w;
      }

      return { x, y, z, depth, reach: Math.max(1, reach), scale, extraOpacity };
    },
    [layout]
  );

  const openMostCenteredCard = useCallback(() => {
    const st = animStateRef.current;
    if (st.hoveredCard) {
      const idxAttr = st.hoveredCard.getAttribute("data-source-index");
      if (idxAttr !== null) {
        setActiveIndex(Number(idxAttr));
        return;
      }
    }
    let bestCard = layout.cards[0];
    let bestScore = Infinity;
    for (let i = 0; i < layout.cards.length; i++) {
      const card = layout.cards[i];
      const pos = computeBlendedPos(card);
      if (pos.depth < 0 || pos.extraOpacity <= 0.05) continue;
      const dist = Math.hypot(pos.x, pos.y) - pos.depth * 0.25;
      if (dist < bestScore) {
        bestScore = dist;
        bestCard = card;
      }
    }
    setActiveIndex(bestCard.sourceIndex);
  }, [layout, computeBlendedPos]);

  const openRandomArtwork = useCallback(() => {
    const randIdx = Math.floor(Math.random() * ARTWORKS.length);
    preloadFullArtwork(randIdx);
    setActiveIndex(randIdx);
  }, [preloadFullArtwork]);

  const closeViewer = useCallback(() => {
    setClosingViewer(true);
    window.setTimeout(() => {
      setActiveIndex(null);
      setClosingViewer(false);
    }, 140);
  }, []);

  const stepViewer = useCallback((delta: number) => {
    setActiveIndex((prev) => {
      if (prev === null) return null;
      return (prev + delta + ARTWORKS.length) % ARTWORKS.length;
    });
  }, []);

  useEffect(() => {
    if (activeIndex === null) return;
    viewerRef.current?.focus({ preventScroll: true });
    preloadRawArtwork(activeIndex);
    [-1, 1, 2].forEach((off) => {
      preloadFullArtwork((activeIndex + off + ARTWORKS.length) % ARTWORKS.length);
    });
  }, [activeIndex, preloadFullArtwork, preloadRawArtwork]);

  useEffect(() => {
    if (browseOpen) {
      browseInputRef.current?.focus({ preventScroll: true });
    }
  }, [browseOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (activeIndex !== null) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeViewer();
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          stepViewer(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          stepViewer(1);
        } else if (e.key === "Enter") {
          const activeEl = document.activeElement as HTMLElement | null;
          if (!activeEl || activeEl === viewerRef.current || activeEl === document.body) {
            e.preventDefault();
            const artwork = ARTWORKS[activeIndex];
            if (artwork) {
              router.push(`/studio?artwork=${artwork.id}`);
            }
          }
        }
        return;
      }

      if (browseOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          setBrowseOpen(false);
        }
        return;
      }

      if (isEditableElement(e.target)) return;

      if (e.key === "Escape" && (aboutOpen || shortcutsOpen)) {
        e.preventDefault();
        setAboutOpen(false);
        setShortcutsOpen(false);
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        setAboutOpen(false);
        return;
      }

      if (e.key >= "1" && e.key <= "5") {
        const idx = Number(e.key) - 1;
        const target = MODES[idx];
        if (target) {
          e.preventDefault();
          setMode(target.id);
        }
        return;
      }

      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "PageUp" ||
        e.key === "PageDown"
      ) {
        e.preventDefault();
      }

      if (
        (e.key === "Enter" || e.key === " ") &&
        (document.activeElement === document.body || document.activeElement === stageRef.current)
      ) {
        e.preventDefault();
        openMostCenteredCard();
        return;
      }

      pressedKeysRef.current.add(e.key.toLowerCase());
      pressedKeysRef.current.add(e.key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key.toLowerCase());
      pressedKeysRef.current.delete(e.key);
    };

    const onBlur = () => {
      pressedKeysRef.current.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [
    activeIndex,
    browseOpen,
    aboutOpen,
    shortcutsOpen,
    closeViewer,
    stepViewer,
    router,
    openMostCenteredCard,
  ]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  // Main 60-144fps zero-GC 222-card 3D animation + frustum visibility culling loop
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const baseRotSpeed = reduced ? 0 : (AUTO_ROTATE_DEG * Math.PI) / 180;

    animStateRef.current.rotation = layout.initialRotation;
    if (!reduced) {
      // Crisp ~500ms kinetic entrance settle
      animStateRef.current.scroll = -4.2;
      animStateRef.current.scrollTarget = 0;
      animStateRef.current.spinBoost = 1.4;
    }

    const total = layout.totalCards;
    const prevFog = new Float32Array(total).fill(-1);
    const prevOpacity = new Float32Array(total).fill(-1);
    const prevVisBack = new Uint8Array(total);
    const prevVisFront = new Uint8Array(total);
    let rafId = 0;
    let lastNow = performance.now();

    const shouldPause = () =>
      document.visibilityState === "hidden" ||
      activeIndexRef.current !== null ||
      browseOpenRef.current;

    const tick = (now: number) => {
      if (shouldPause()) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const st = animStateRef.current;
      const keys = pressedKeysRef.current;

      if (keys.size > 0) {
        const up = keys.has("ArrowUp") || keys.has("w") || keys.has("PageUp");
        const down = keys.has("ArrowDown") || keys.has("s") || keys.has("PageDown");
        const left = keys.has("ArrowLeft") || keys.has("a");
        const right = keys.has("ArrowRight") || keys.has("d");
        const zoomIn = keys.has("+") || keys.has("=");
        const zoomOut = keys.has("-") || keys.has("_");

        const fastBoost = keys.has("PageUp") || keys.has("PageDown") ? 2.1 : 1;
        const isOrbitDominant = modeWeightsRef.current[1] > 0.5;

        if (down) {
          if (isOrbitDominant) {
            st.orbitZoomTarget = clamp(
              st.orbitZoomTarget + 1.25 * dt * fastBoost,
              ORBIT_ZOOM_MIN,
              ORBIT_ZOOM_MAX
            );
          } else {
            st.scrollTarget -= 9.5 * dt * fastBoost;
          }
          st.spinBoost = clamp(st.spinBoost + 2.6 * dt, -3.5, 3.5);
        }
        if (up) {
          if (isOrbitDominant) {
            st.orbitZoomTarget = clamp(
              st.orbitZoomTarget - 1.25 * dt * fastBoost,
              ORBIT_ZOOM_MIN,
              ORBIT_ZOOM_MAX
            );
          } else {
            st.scrollTarget += 9.5 * dt * fastBoost;
          }
          st.spinBoost = clamp(st.spinBoost - 2.6 * dt, -3.5, 3.5);
        }
        if (right) {
          st.rotation += 2.1 * dt;
          st.spinBoost = clamp(st.spinBoost + 3.0 * dt, -3.5, 3.5);
        }
        if (left) {
          st.rotation -= 2.1 * dt;
          st.spinBoost = clamp(st.spinBoost - 3.0 * dt, -3.5, 3.5);
        }
        if (zoomIn) {
          if (isOrbitDominant) {
            st.orbitZoomTarget = clamp(
              st.orbitZoomTarget + 1.2 * dt,
              ORBIT_ZOOM_MIN,
              ORBIT_ZOOM_MAX
            );
          } else {
            st.zoomOffsetTarget = clamp(
              st.zoomOffsetTarget + 0.9 * dt,
              GENERIC_ZOOM_MIN,
              GENERIC_ZOOM_MAX
            );
          }
        }
        if (zoomOut) {
          if (isOrbitDominant) {
            st.orbitZoomTarget = clamp(
              st.orbitZoomTarget - 1.2 * dt,
              ORBIT_ZOOM_MIN,
              ORBIT_ZOOM_MAX
            );
          } else {
            st.zoomOffsetTarget = clamp(
              st.zoomOffsetTarget - 0.9 * dt,
              GENERIC_ZOOM_MIN,
              GENERIC_ZOOM_MAX
            );
          }
        }
      }

      // Snappy frame-rate-independent damping
      const scrollEase = 1 - Math.exp(-18 * dt);
      const dScroll = (st.scrollTarget - st.scroll) * scrollEase;
      const parallaxEase = 1 - Math.exp(-8 * dt);

      st.parallaxX += (st.pointerX * PARALLAX_STRENGTH - st.parallaxX) * parallaxEase;
      st.parallaxY += (st.pointerY * PARALLAX_STRENGTH - st.parallaxY) * parallaxEase;

      const origin = `calc(50% + ${(-st.parallaxX * PARALLAX_ORIGIN.x).toFixed(2)}px) calc(50% + ${(-st.parallaxY * PARALLAX_ORIGIN.y).toFixed(2)}px)`;
      if (layerRefs.current[0]) layerRefs.current[0].style.perspectiveOrigin = origin;
      if (layerRefs.current[1]) layerRefs.current[1].style.perspectiveOrigin = origin;

      if (titleWrapRef.current) {
        titleWrapRef.current.style.transform = `translate3d(${(st.parallaxX * PARALLAX_TITLE).toFixed(2)}px, ${(st.parallaxY * PARALLAX_TITLE).toFixed(2)}px, 0)`;
      }

      const targetSpeed = st.hoveredCard ? HOVER_SLOWDOWN : 1;
      st.speedFactor += (targetSpeed - st.speedFactor) * (1 - Math.exp(-7 * dt));
      st.rotation += (baseRotSpeed + st.spinBoost) * st.speedFactor * dt;
      st.scroll += dScroll;
      st.orbitZoom += (st.orbitZoomTarget - st.orbitZoom) * (1 - Math.exp(-12 * dt));
      st.zoomOffset += (st.zoomOffsetTarget - st.zoomOffset) * (1 - Math.exp(-12 * dt));
      st.spinBoost *= Math.exp(-5.8 * dt);

      // Fast ~360ms fluid morphing between all 5 3D modes
      const targetIdx = targetModeIdxRef.current;
      const weights = modeWeightsRef.current;
      const blendRate = 1 - Math.exp(-11 * dt);
      let weightSum = 0;
      for (let i = 0; i < 5; i++) {
        const target = i === targetIdx ? 1 : 0;
        weights[i] += (target - weights[i]) * blendRate;
        if (Math.abs(target - weights[i]) < 0.001) weights[i] = target;
        weightSum += weights[i];
      }
      if (weightSum > 0) {
        for (let i = 0; i < 5; i++) weights[i] /= weightSum;
      }

      const camTransform = `translate3d(${(-st.parallaxX * PARALLAX_CAMERA).toFixed(2)}px, ${(-st.parallaxY * PARALLAX_CAMERA).toFixed(2)}px, 0)`;
      if (cameraRefs.current[0]) cameraRefs.current[0].style.transform = camTransform;
      if (cameraRefs.current[1]) cameraRefs.current[1].style.transform = camTransform;

      const orbitWeight = weights[1];
      const orbitFade =
        1 -
        clamp(
          (st.orbitZoom - ORBIT_ZOOM_DEFAULT) / (ORBIT_ZOOM_MAX * 0.6 - ORBIT_ZOOM_DEFAULT),
          0,
          1
        ) *
          orbitWeight;

      const cards = layout.cards;
      const backEls = cardRefs.current.back;
      const frontEls = cardRefs.current.front;

      for (let idx = 0; idx < total; idx++) {
        const card = cards[idx];
        const pos = computeBlendedPos(card);
        const distUnits = (layout.perspective - pos.z) / layout.unit;
        const rawOpacity = clamp((distUnits - 1.2) / 2.3, 0, 1) * pos.extraOpacity;
        const opacity = rawOpacity <= 0.015 ? 0 : Math.round(rawOpacity * 20) / 20;

        const backEl = backEls[idx];
        const frontEl = frontEls[idx];

        if (opacity === 0) {
          if (prevVisBack[idx] !== 0) {
            prevVisBack[idx] = 0;
            if (backEl) backEl.style.visibility = "hidden";
          }
          if (prevVisFront[idx] !== 0) {
            prevVisFront[idx] = 0;
            if (frontEl) frontEl.style.visibility = "hidden";
          }
          if (prevOpacity[idx] !== 0) {
            prevOpacity[idx] = 0;
            if (backEl) backEl.style.opacity = "0";
            if (frontEl) frontEl.style.opacity = "0";
          }
          continue;
        }

        const isFront = pos.depth >= 0;
        const visB = !isFront ? 1 : 0;
        const visF = isFront ? 1 : 0;

        if (backEl) {
          if (visB) {
            const s = pos.scale;
            backEl.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, ${pos.z.toFixed(2)}px) scale(${s.toFixed(4)})`;
          }
          if (prevOpacity[idx] !== opacity) {
            backEl.style.opacity = String(opacity);
          }
          if (prevVisBack[idx] !== visB) {
            prevVisBack[idx] = visB;
            backEl.style.visibility = visB ? "visible" : "hidden";
          }
        }

        if (frontEl) {
          if (visF) {
            const s = pos.scale / FRONT_RES_MULT;
            frontEl.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, ${pos.z.toFixed(2)}px) scale(${s.toFixed(4)})`;
          }
          if (prevOpacity[idx] !== opacity) {
            frontEl.style.opacity = String(opacity);
          }
          if (prevVisFront[idx] !== visF) {
            prevVisFront[idx] = visF;
            frontEl.style.visibility = visF ? "visible" : "hidden";
          }
        }

        prevOpacity[idx] = opacity;

        const norm = clamp((1 - pos.depth / pos.reach) / 2, 0, 1);
        const fog = Math.round(DEPTH_FOG * orbitFade * Math.pow(norm, 1.5) * 12) / 12;
        if (prevFog[idx] !== fog) {
          prevFog[idx] = fog;
          backEl?.style.setProperty("--fog", String(fog));
          frontEl?.style.setProperty("--fog", String(fog));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const resume = () => {
      if (rafId === 0 && !shouldPause()) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    resumeRafRef.current = resume;
    document.addEventListener("visibilitychange", resume);
    rafId = requestAnimationFrame(tick);

    return () => {
      resumeRafRef.current = null;
      document.removeEventListener("visibilitychange", resume);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [layout, computeBlendedPos]);

  useEffect(() => {
    const applyDelta = (deltaY: number, deltaX = 0) => {
      if (activeIndex !== null || browseOpen) return;
      const st = animStateRef.current;
      const isOrbitDominant = targetModeIdxRef.current === 1;
      if (isOrbitDominant) {
        st.orbitZoomTarget = clamp(
          st.orbitZoomTarget + (deltaY + deltaX) * 0.0016,
          ORBIT_ZOOM_MIN,
          ORBIT_ZOOM_MAX
        );
      } else {
        st.scrollTarget -= (deltaY + deltaX) * 0.0076;
      }
      st.spinBoost = clamp(st.spinBoost + (deltaY + deltaX) * 0.0048, -3.5, 3.5);
    };

    const onWheel = (e: WheelEvent) => {
      if (activeIndex !== null || browseOpen) return;
      e.preventDefault();
      applyDelta(e.deltaY, e.deltaX);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (activeIndex !== null || browseOpen) return;
      const t = e.touches[0];
      animStateRef.current.touchY = t?.clientY ?? null;
      animStateRef.current.touchX = t?.clientX ?? null;
      animStateRef.current.touchVelY = 0;
      animStateRef.current.touchLastTime = performance.now();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeIndex !== null || browseOpen) return;
      const t = e.touches[0];
      if (t && animStateRef.current.touchY !== null && animStateRef.current.touchX !== null) {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const dtMs = Math.max(4, now - animStateRef.current.touchLastTime);
        const rawDy = animStateRef.current.touchY - t.clientY;
        const dy = rawDy * 2.8;
        const dx = (animStateRef.current.touchX - t.clientX) * 1.7;
        animStateRef.current.touchVelY = (rawDy / dtMs) * 16;
        animStateRef.current.touchLastTime = now;
        applyDelta(dy, dx);
        animStateRef.current.touchY = t.clientY;
        animStateRef.current.touchX = t.clientX;
      }
    };

    const onTouchEnd = () => {
      const st = animStateRef.current;
      if (Math.abs(st.touchVelY) > 2 && activeIndex === null && !browseOpen) {
        applyDelta(st.touchVelY * 8.0, 0);
      }
      st.touchY = null;
      st.touchX = null;
      st.touchVelY = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        animStateRef.current.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        animStateRef.current.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [activeIndex, browseOpen]);

  const filteredArtworks = useMemo(() => {
    const q = browseQuery.trim().toLowerCase();
    if (!q) return ARTWORKS.map((item, idx) => ({ item, idx }));
    return ARTWORKS.map((item, idx) => ({ item, idx })).filter(
      ({ item }) => item.title.toLowerCase().includes(q) || String(item.id) === q
    );
  }, [browseQuery]);

  const activeArtwork: ArtworkItem | null = activeIndex !== null ? ARTWORKS[activeIndex] : null;
  const isMobile = viewport.width <= 809.98;
  const cardPx = layout.cardSize * layout.unit;

  const modeSwitcher = (
    <div ref={modeDockRef} className="mode-switcher" role="group" aria-label="Gallery 3D formation">
      <span
        className="mode-switcher-indicator"
        aria-hidden="true"
        style={{
          transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
          width: `${indicatorStyle.width}px`,
        }}
      />
      {MODES.map((m, idx) => (
        <button
          key={m.id}
          ref={(el) => {
            modeBtnRefs.current[idx] = el;
          }}
          type="button"
          className="mode-switcher-btn"
          aria-pressed={mode === m.id}
          onClick={() => setMode(m.id)}
        >
          <span>{m.label}</span>
          <span className="mode-keycap" aria-hidden="true">
            {m.keycap}
          </span>
        </button>
      ))}
    </div>
  );

  const renderLayer = (layer: "back" | "front") => {
    const resMult = layer === "front" ? FRONT_RES_MULT : 1;
    const size = cardPx * resMult;
    const layerIdx = layer === "front" ? 1 : 0;

    return (
      <div
        ref={(el) => {
          layerRefs.current[layerIdx] = el;
        }}
        aria-hidden={layer === "back" || undefined}
        style={{
          position: "absolute",
          inset: 0,
          zIndex: layer === "front" ? 3 : 1,
          perspective: `${layout.perspective}px`,
          overflow: "hidden",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 0,
            height: 0,
            transformStyle: "preserve-3d",
          }}
        >
          <div
            ref={(el) => {
              cameraRefs.current[layerIdx] = el;
            }}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transformStyle: "preserve-3d",
            }}
          >
            {layout.cards.map((card, cIdx) => {
              const artwork = ARTWORKS[card.sourceIndex];
              const isHeroClose = Math.abs(card.spiralBaseY) <= layout.cfg.rowSpacing * 0.72;
              return (
                <div
                  key={`${layer}-card-${cIdx}`}
                  ref={(el) => {
                    cardRefs.current[layer][cIdx] = el;
                  }}
                  data-source-index={card.sourceIndex}
                  role={layer === "front" ? "button" : undefined}
                  tabIndex={layer === "front" ? 0 : undefined}
                  aria-label={layer === "front" ? `View QR code: ${artwork.title}` : undefined}
                  onPointerEnter={(e) => {
                    const target = e.currentTarget;
                    if (
                      animStateRef.current.hoveredCard &&
                      animStateRef.current.hoveredCard !== target
                    ) {
                      animStateRef.current.hoveredCard.style.setProperty("--hover", "1");
                    }
                    animStateRef.current.hoveredCard = target;
                    target.style.setProperty("--hover", String(HOVER_SCALE));
                    setCursorVisible(true);
                    preloadFullArtwork(card.sourceIndex);
                  }}
                  onPointerLeave={(e) => {
                    const target = e.currentTarget;
                    target.style.setProperty("--hover", "1");
                    if (animStateRef.current.hoveredCard === target) {
                      animStateRef.current.hoveredCard = null;
                    }
                    setCursorVisible(false);
                  }}
                  onClick={() => {
                    setCursorVisible(false);
                    setActiveIndex(card.sourceIndex);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      setActiveIndex(card.sourceIndex);
                    }
                  }}
                  style={{
                    position: "absolute",
                    left: -size / 2,
                    top: -size / 2,
                    width: size,
                    height: size,
                    transformStyle: "preserve-3d",
                    visibility: "hidden",
                    opacity: 0,
                    pointerEvents: "auto",
                    contain: "layout style paint",
                  }}
                >
                  <div
                    className="qr-gallery-float"
                    style={
                      {
                        position: "absolute",
                        inset: 0,
                        transformStyle: "preserve-3d",
                        "--float-amp": `${(size * 0.022).toFixed(2)}px`,
                        "--float-tilt": `${card.floatTilt.toFixed(2)}deg`,
                        animation: `qrGalleryFloat ${card.floatDuration.toFixed(2)}s ease-in-out ${(-card.floatDelay).toFixed(2)}s infinite`,
                      } as React.CSSProperties
                    }
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: `${CORNER_RADIUS * resMult}px`,
                        overflow: "hidden",
                        background: "#ffffff",
                        border: `${resMult}px solid rgba(15, 23, 42, 0.07)`,
                        boxShadow: `0 ${6 * resMult}px ${22 * resMult}px rgba(15, 23, 42, 0.12)`,
                        transform: "scale(var(--hover, 1))",
                        transition: "transform 0.24s var(--ease)",
                      }}
                    >
                      <img
                        src={artwork.thumbSrc}
                        alt={layer === "front" ? `QR code: ${artwork.title}` : ""}
                        draggable={false}
                        loading="eager"
                        fetchPriority={isHeroClose ? "high" : "low"}
                        decoding="async"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          pointerEvents: "none",
                          userSelect: "none",
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background: "var(--fog-color)",
                          opacity: "var(--fog, 0)",
                          transition: "opacity 0.45s linear",
                          pointerEvents: "none",
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="page-home">
      <Backdrop />

      <header className="top-bar">
        <Link href="/" className="brand-pill" aria-label="QR Code home">
          <QrBrandMark />
          <span>QR Code</span>
        </Link>

        <div className="top-nav-cluster">
          <button
            type="button"
            className="glass-pill-btn mono top-hide-mobile"
            onClick={() => {
              setAboutOpen((v) => !v);
              setShortcutsOpen(false);
            }}
            aria-expanded={aboutOpen}
          >
            <span>ABOUT</span>
          </button>

          <button
            type="button"
            className="glass-pill-btn mono"
            onClick={() => {
              setBrowseOpen(true);
              setAboutOpen(false);
              setShortcutsOpen(false);
            }}
            aria-expanded={browseOpen}
          >
            <Grid3x3 size={14} strokeWidth={1.65} />
            <span>ALL {TOTAL_ARTWORKS}</span>
          </button>

          <Link
            href="/studio"
            className="cta-pill"
            style={{
              height: "36px",
              padding: "0 16px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              fontSize: "13px",
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            <SlidersHorizontal size={14} strokeWidth={1.65} />
            <span>Make your own</span>
          </Link>
        </div>
      </header>

      <main className="gallery">
        <div
          ref={stageRef}
          tabIndex={0}
          aria-label="3D QR code gallery. Scroll or use arrow keys to explore all 222 artworks, and press 1 to 5 to switch formations."
          className="qr-gallery"
          style={{
            position: "relative",
            width: "100%",
            height: "100svh",
            overflow: "hidden",
            isolation: "isolate",
            zIndex: 1,
            touchAction: "none",
            userSelect: "none",
            animation: "qrGalleryIntro 0.48s var(--ease) both",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              stageRef.current?.focus({ preventScroll: true });
              setAboutOpen(false);
              setShortcutsOpen(false);
            }
          }}
          onPointerLeave={() => {
            animStateRef.current.hoveredCard?.style.setProperty("--hover", "1");
            animStateRef.current.hoveredCard = null;
            setCursorVisible(false);
          }}
        >
          {renderLayer("back")}

          <div
            ref={titleWrapRef}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
              padding: "0 var(--gutter)",
              textAlign: "center",
            }}
          >
            <div className="hero-title-backdrop">
              <h1
                className="title"
                style={{
                  color: "var(--ink)",
                  maxWidth: "820px",
                }}
              >
                Turn your QR code into art.
              </h1>
            </div>
          </div>

          {renderLayer("front")}
        </div>
      </main>

      <footer className="bottom-dock-wrap">
        <div className="bottom-dock-row">
          {isMobile && (
            <button
              type="button"
              className="glass-pill-btn mono"
              onClick={() => {
                setAboutOpen((v) => !v);
                setShortcutsOpen(false);
              }}
              aria-expanded={aboutOpen}
              style={{ padding: "0 12px" }}
            >
              <span>ABOUT</span>
            </button>
          )}

          {modeSwitcher}

          {!isMobile && (
            <button
              type="button"
              className="glass-pill-btn shortcut-trigger"
              onClick={() => {
                setShortcutsOpen((v) => !v);
                setAboutOpen(false);
              }}
              aria-expanded={shortcutsOpen}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <HelpCircle size={15} strokeWidth={1.65} />
            </button>
          )}
        </div>

        <div className="bottom-hint-row">
          <p className="mono" style={{ color: "var(--muted)" }}>
            Scroll or Arrow Keys · 1–5 Modes
          </p>
        </div>
      </footer>

      {aboutOpen && (
        <div
          className="floating-popover glass-panel"
          role="dialog"
          aria-label="About QR Code"
          style={
            isMobile
              ? { bottom: "68px", left: "16px" }
              : { top: "64px", right: "var(--gutter)" }
          }
        >
          <div
            className="mono"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "8px",
              color: "var(--muted)",
            }}
          >
            <span>About QR Code</span>
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              aria-label="Close about panel"
              style={{
                color: "var(--ink)",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>Close</span>
              <X size={14} strokeWidth={1.65} />
            </button>
          </div>
          <p style={{ fontSize: "14px", lineHeight: 1.5, marginBottom: "8px", fontWeight: 500 }}>
            Bring QR codes to life beyond plain black-and-white squares.
          </p>
          <p style={{ fontSize: "13px", lineHeight: 1.55, color: "var(--muted)" }}>
            Every QR code here is scannable and blends artwork directly into the code. Select any
            design to preview it or customize your own in QR Studio.
          </p>
        </div>
      )}

      {shortcutsOpen && (
        <div
          className="floating-popover glass-panel"
          role="dialog"
          aria-label="Keyboard shortcuts"
          style={{ bottom: "84px", left: "50%", transform: "translateX(-50%)" }}
        >
          <div
            className="mono"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "8px",
              color: "var(--muted)",
            }}
          >
            <span>Keyboard shortcuts</span>
            <button
              type="button"
              onClick={() => setShortcutsOpen(false)}
              aria-label="Close shortcuts"
              style={{
                color: "var(--ink)",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <X size={14} strokeWidth={1.65} />
            </button>
          </div>
          <div>
            {SHORTCUTS.map((row) => (
              <div key={row.keys} className="shortcut-row">
                <span style={{ color: "var(--muted)" }}>{row.action}</span>
                <kbd className="keycap-badge">{row.keys}</kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        ref={cursorRef}
        className={`view-cursor ${cursorVisible && activeIndex === null && !browseOpen ? "on" : ""}`}
        aria-hidden="true"
      >
        <span className="mono">View</span>
      </div>

      {browseOpen && (
        <div
          ref={browseRef}
          tabIndex={-1}
          className="browse-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`All ${TOTAL_ARTWORKS} QR codes`}
        >
          <div className="browse-header">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span className="mono" style={{ fontWeight: 600, color: "var(--ink)" }}>
                ALL {TOTAL_ARTWORKS}
              </span>
              <span
                className="mono"
                style={{
                  fontSize: "11px",
                  padding: "3px 8px",
                  borderRadius: "999px",
                  background: "var(--control-bg)",
                  color: "var(--muted)",
                }}
              >
                {filteredArtworks.length} / {TOTAL_ARTWORKS}
              </span>
            </div>

            <div className="browse-search-wrap">
              <Search
                size={14}
                strokeWidth={1.65}
                style={{ color: "var(--subtle)", flexShrink: 0 }}
              />
              <input
                ref={browseInputRef}
                type="search"
                className="browse-search-input"
                value={browseQuery}
                onChange={(e) => setBrowseQuery(e.target.value)}
                placeholder="Search by title or number"
                aria-label="Search artworks"
              />
              {browseQuery && (
                <button
                  type="button"
                  onClick={() => setBrowseQuery("")}
                  aria-label="Clear search"
                  style={{ color: "var(--muted)", display: "inline-flex" }}
                >
                  <X size={14} strokeWidth={1.65} />
                </button>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                className="glass-pill-btn mono"
                onClick={openRandomArtwork}
                title="Jump to a random QR code"
              >
                <Shuffle size={14} strokeWidth={1.65} />
                <span>Surprise Me</span>
              </button>

              <button
                type="button"
                className="glass-pill-btn mono"
                onClick={() => setBrowseOpen(false)}
                style={{ fontWeight: 600 }}
              >
                <span>Close</span>
                <X size={14} strokeWidth={1.65} />
              </button>
            </div>
          </div>

          <div className="browse-scroll">
            {filteredArtworks.length === 0 ? (
              <div
                style={{
                  maxWidth: "400px",
                  margin: "72px auto",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <p style={{ fontSize: "16px", fontWeight: 500, color: "var(--ink)" }}>
                  No artworks match &ldquo;{browseQuery}&rdquo;
                </p>
                <button
                  type="button"
                  className="glass-pill-btn"
                  onClick={() => setBrowseQuery("")}
                >
                  Show all {TOTAL_ARTWORKS}
                </button>
              </div>
            ) : (
              <div className="browse-grid">
                {filteredArtworks.map(({ item, idx }) => (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    className="browse-card"
                    onPointerEnter={() => preloadFullArtwork(idx)}
                    onClick={() => setActiveIndex(idx)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveIndex(idx);
                      }
                    }}
                  >
                    <span className="browse-card-thumb">
                      <img
                        src={item.thumbSrc}
                        alt={`QR code: ${item.title}`}
                        loading={idx < 24 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    </span>
                    <div className="browse-card-meta">
                      <span className="browse-card-title" title={item.title}>
                        {String(item.id).padStart(2, "0")} · {item.title}
                      </span>
                      <Link
                        href={`/studio?artwork=${item.id}`}
                        className="browse-card-edit"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeArtwork && (
        <div
          ref={viewerRef}
          tabIndex={-1}
          className={`viewer ${closingViewer ? "closing" : ""}`}
          role="dialog"
          aria-modal="true"
          aria-label={activeArtwork.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeViewer();
          }}
        >
          <div className="viewer-topbar">
            <span className="glass-pill-btn mono" style={{ pointerEvents: "none" }}>
              {String(activeArtwork.id).padStart(2, "0")} / {String(TOTAL_ARTWORKS).padStart(2, "0")}
            </span>

            <button type="button" className="glass-pill-btn mono" onClick={closeViewer}>
              <span>Close</span>
              <X size={14} strokeWidth={1.65} />
            </button>
          </div>

          <div className="viewer-body">
            <div className="viewer-image">
              <img src={activeArtwork.imageSrc} alt={`QR code: ${activeArtwork.title}`} />
            </div>

            <div className="viewer-meta">
              <p className="viewer-title">{activeArtwork.title}</p>
            </div>

            <div className="viewer-actions">
              <button
                type="button"
                className="glass-pill-btn mono"
                onClick={() => stepViewer(-1)}
              >
                <ArrowLeft size={14} strokeWidth={1.65} />
                <span>Prev</span>
              </button>

              <Link href={`/studio?artwork=${activeArtwork.id}`} className="cta-pill viewer-cta mono">
                Edit this
              </Link>

              <button
                type="button"
                className="glass-pill-btn mono"
                onClick={() => stepViewer(1)}
              >
                <span>Next</span>
                <ArrowRight size={14} strokeWidth={1.65} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
