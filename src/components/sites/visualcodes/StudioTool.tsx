"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  RotateCcw,
  Share2,
  Shuffle,
  Upload,
  X,
} from "lucide-react";
import { ARTWORKS, getArtworkById } from "@/data/visualcodes/artworks";
import { Backdrop } from "./Backdrop";
import { FaqAccordion } from "./FaqAccordion";
import { StudioSlider } from "./StudioSlider";
import {
  checkQrReadability,
  createQrMatrix,
  DEFAULT_STUDIO_STATE,
  EXPORT_DIMENSIONS,
  renderQrCode,
  type ExportScale,
  type OutputFormat,
  type ReadabilityReport,
  type StudioState,
  type SubjectShape,
} from "./qrRenderer";

type StudioTab = "content" | "image" | "subject";

interface StylePreset {
  id: string;
  label: string;
  patch: Partial<StudioState>;
}

const STYLE_PRESETS: StylePreset[] = [
  {
    id: "balanced",
    label: "Balanced Art",
    patch: {
      brightness: 1,
      contrast: 1,
      saturation: 1,
      opacity: 100,
      subjectShape: "ellipse",
      softEdge: 35,
      dotsOnSubject: 40,
      dotsOnBackground: 100,
      scanProtection: 50,
      format: "card",
    },
  },
  {
    id: "vivid",
    label: "Vivid Subject",
    patch: {
      brightness: 1.02,
      contrast: 1.08,
      saturation: 1.15,
      opacity: 100,
      subjectShape: "ellipse",
      softEdge: 42,
      dotsOnSubject: 20,
      dotsOnBackground: 100,
      scanProtection: 65,
      format: "card",
    },
  },
  {
    id: "safe",
    label: "High Scan Safety",
    patch: {
      brightness: 1,
      contrast: 1.04,
      saturation: 1,
      opacity: 96,
      subjectShape: "ellipse",
      softEdge: 25,
      dotsOnSubject: 65,
      dotsOnBackground: 100,
      scanProtection: 85,
      format: "card",
    },
  },
  {
    id: "stamp",
    label: "Postage Stamp",
    patch: {
      brightness: 1,
      contrast: 1,
      saturation: 1.05,
      opacity: 100,
      subjectShape: "ellipse",
      softEdge: 35,
      dotsOnSubject: 36,
      dotsOnBackground: 100,
      scanProtection: 55,
      format: "stamp",
    },
  },
];

const SCALE_OPTIONS: ExportScale[] = [1, 2, 4, 6, 8];

export function StudioTool() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const artworkParam = searchParams.get("artwork");

  const [state, setState] = useState<StudioState>(DEFAULT_STUDIO_STATE);
  const [activeTab, setActiveTab] = useState<StudioTab>("content");
  const [uploadedImage, setUploadedImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [loadedArtworkParam, setLoadedArtworkParam] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isDraggingSubject, setIsDraggingSubject] = useState(false);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [readability, setReadability] = useState<ReadabilityReport>({
    status: "good",
    label: "",
    detail: "",
  });
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const canWebShare = useSyncExternalStore(
    () => () => {},
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  );
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const introDoneRef = useRef(false);
  const loadedArtworkIdRef = useRef<string | null>(null);
  const renderRafRef = useRef<number>(0);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 809.98);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  const artworkFromParam = useMemo(() => getArtworkById(artworkParam), [artworkParam]);
  const isPreloadingArtwork = Boolean(
    artworkParam && artworkFromParam && loadedArtworkParam !== artworkParam
  );

  // Preload gallery artwork when ?artwork=<id> is present
  useEffect(() => {
    if (!artworkParam || !artworkFromParam) {
      loadedArtworkIdRef.current = null;
      return;
    }
    if (loadedArtworkIdRef.current === artworkParam) return;

    loadedArtworkIdRef.current = artworkParam;
    let cancelled = false;
    const directRawSrc = artworkFromParam.rawImageSrc;

    const rawImg = new Image();
    rawImg.onload = () => {
      if (cancelled) return;
      introDoneRef.current = true;
      setUploadedImage(rawImg);
      setImageName(artworkFromParam.title);
      setImagePreviewUrl(directRawSrc);
      setState((prev) => ({
        ...prev,
        zoom: 1,
        posX: 0,
        posY: 0,
        opacity: 100,
        subjectShape: "ellipse",
        subjectX: 0,
        subjectY: 4,
        subjectWidth: 58,
        subjectHeight: 74,
        softEdge: 35,
        dotsOnSubject: 38,
        dotsOnBackground: 100,
        scanProtection: 55,
      }));
      setLoadedArtworkParam(artworkParam);
    };
    rawImg.onerror = () => {
      if (!cancelled) setLoadedArtworkParam(artworkParam);
    };
    rawImg.src = directRawSrc;

    return () => {
      cancelled = true;
    };
  }, [artworkParam, artworkFromParam]);

  const matrixInfo = useMemo(() => {
    try {
      return { matrix: createQrMatrix(state.link), error: null as string | null };
    } catch (err) {
      return {
        matrix: null,
        error: err instanceof Error ? err.message : "Content too long",
      };
    }
  }, [state.link]);

  const qrVersion = useMemo(() => {
    if (!matrixInfo.matrix) return null;
    return Math.max(1, Math.round((matrixInfo.matrix.size - 17) / 4));
  }, [matrixInfo.matrix]);

  // Coalesced rAF preview rendering + debounced readability check
  useEffect(() => {
    const canvas = canvasRef.current;
    const matrix = matrixInfo.matrix;
    if (!canvas || !matrix) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!introDoneRef.current && !reduced && !artworkParam) {
      let rafId = 0;
      let start: number | null = null;
      const previewSize = 680;
      if (canvas.width !== previewSize) canvas.width = previewSize;
      if (canvas.height !== previewSize) canvas.height = previewSize;

      const step = (now: number) => {
        if (start === null) start = now + 24;
        const elapsed = (now - start) / 1000;
        const virtualT = Math.max(0, elapsed * 5.0);
        renderQrCode(ctx, previewSize, matrix, state, uploadedImage, {
          drawOutline: state.outlineOnly,
          introTime: virtualT,
        });
        if (virtualT < 2.5) {
          rafId = requestAnimationFrame(step);
        } else {
          introDoneRef.current = true;
          const crispSize = 900;
          canvas.width = crispSize;
          canvas.height = crispSize;
          renderQrCode(ctx, crispSize, matrix, state, uploadedImage, {
            drawOutline: state.outlineOnly,
          });
        }
      };

      rafId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(rafId);
    }

    introDoneRef.current = true;
    const isActiveDrag = isDraggingSlider || isDraggingSubject;
    const targetPreviewSize = isActiveDrag ? 540 : 900;
    let latestRisk = 0;

    if (renderRafRef.current) cancelAnimationFrame(renderRafRef.current);
    renderRafRef.current = requestAnimationFrame(() => {
      if (canvas.width !== targetPreviewSize) canvas.width = targetPreviewSize;
      if (canvas.height !== targetPreviewSize) canvas.height = targetPreviewSize;
      const res = renderQrCode(ctx, targetPreviewSize, matrix, state, uploadedImage, {
        drawOutline: state.outlineOnly,
      });
      latestRisk = res.risk;
    });

    if (isActiveDrag) {
      return () => {
        if (renderRafRef.current) cancelAnimationFrame(renderRafRef.current);
      };
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const report = await checkQrReadability(matrix, state, uploadedImage, latestRisk);
      if (!cancelled) setReadability(report);
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (renderRafRef.current) cancelAnimationFrame(renderRafRef.current);
    };
  }, [matrixInfo, state, uploadedImage, artworkParam, isDraggingSlider, isDraggingSubject]);

  const update = useCallback(<K extends keyof StudioState>(key: K, value: StudioState[K]) => {
    introDoneRef.current = true;
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  const applyPreset = useCallback((preset: StylePreset) => {
    introDoneRef.current = true;
    setState((prev) => ({ ...prev, ...preset.patch }));
  }, []);

  const activePresetId = useMemo(() => {
    for (const p of STYLE_PRESETS) {
      const entries = Object.entries(p.patch) as [keyof StudioState, StudioState[keyof StudioState]][];
      if (entries.every(([k, v]) => state[k] === v)) {
        return p.id;
      }
    }
    return null;
  }, [state]);

  const resetAllSettings = useCallback(() => {
    introDoneRef.current = true;
    setState(DEFAULT_STUDIO_STATE);
    setExportSuccess(null);
  }, []);

  const loadRandomArtwork = useCallback(() => {
    const currentId = artworkParam ? Number(artworkParam) : -1;
    let pick = ARTWORKS[Math.floor(Math.random() * ARTWORKS.length)];
    if (pick.id === currentId && ARTWORKS.length > 1) {
      pick = ARTWORKS[(ARTWORKS.indexOf(pick) + 1) % ARTWORKS.length];
    }
    introDoneRef.current = true;
    setExportSuccess(null);
    router.replace(`/studio?artwork=${pick.id}`, { scroll: false });
  }, [artworkParam, router]);

  const handleFile = useCallback((file: File | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        introDoneRef.current = true;
        setUploadedImage(img);
        setImageName(file.name);
        setImagePreviewUrl(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }, []);

  const clearImage = useCallback(() => {
    setUploadedImage(null);
    setImageName(null);
    setImagePreviewUrl(null);
    setLoadedArtworkParam(null);
    loadedArtworkIdRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (artworkParam) {
      router.replace("/studio", { scroll: false });
    }
  }, [artworkParam, router]);

  const renderExportBlob = useCallback(
    (targetPx: number): Promise<Blob | null> => {
      return new Promise((resolve) => {
        const matrix = matrixInfo.matrix;
        if (!matrix) {
          resolve(null);
          return;
        }
        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = targetPx;
        exportCanvas.height = targetPx;
        const ctx = exportCanvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        renderQrCode(ctx, targetPx, matrix, state, uploadedImage, {
          drawOutline: false,
        });
        exportCanvas.toBlob((blob) => resolve(blob), "image/png");
      });
    },
    [matrixInfo.matrix, state, uploadedImage]
  );

  const handleDownload = useCallback(() => {
    if (!matrixInfo.matrix) return;
    setIsDownloading(true);
    window.setTimeout(async () => {
      try {
        const targetPx = EXPORT_DIMENSIONS[state.scale];
        const blob = await renderExportBlob(targetPx);
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          const prefix = state.format === "stamp" ? "stamp-" : "";
          const filename = `qr-code-${prefix}${targetPx}px.png`;
          a.download = filename;
          a.click();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          setExportSuccess(`Downloaded ${filename}`);
        }
      } finally {
        setIsDownloading(false);
      }
    }, 16);
  }, [matrixInfo.matrix, renderExportBlob, state.format, state.scale]);

  const handleCopyPng = useCallback(() => {
    if (!matrixInfo.matrix) return;
    setIsCopying(true);
    window.setTimeout(async () => {
      try {
        const targetPx = EXPORT_DIMENSIONS[Math.min(state.scale, 4) as ExportScale];
        const blob = await renderExportBlob(targetPx);
        if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          setExportSuccess(`Copied ${targetPx}px PNG to clipboard`);
        } else if (blob) {
          const url = URL.createObjectURL(blob);
          window.open(url, "_blank", "noopener,noreferrer");
          setExportSuccess("Opened PNG preview in new tab");
        }
      } catch {
        setExportSuccess("Clipboard permission unavailable — use Download PNG");
      } finally {
        setIsCopying(false);
      }
    }, 16);
  }, [matrixInfo.matrix, renderExportBlob, state.scale]);

  const handleSharePng = useCallback(() => {
    if (!matrixInfo.matrix || typeof navigator.share !== "function") return;
    setIsSharing(true);
    window.setTimeout(async () => {
      try {
        const targetPx = EXPORT_DIMENSIONS[Math.min(state.scale, 4) as ExportScale];
        const blob = await renderExportBlob(targetPx);
        if (!blob) return;
        const prefix = state.format === "stamp" ? "stamp-" : "";
        const file = new File([blob], `qr-code-${prefix}${targetPx}px.png`, {
          type: "image/png",
        });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "QR Code",
            text: state.link,
            files: [file],
          });
          setExportSuccess("Shared QR code PNG");
        } else {
          await navigator.share({
            title: "QR Code",
            text: state.link,
            url: state.link,
          });
          setExportSuccess("Shared link");
        }
      } catch (err) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          setExportSuccess("Share cancelled or unavailable");
        }
      } finally {
        setIsSharing(false);
      }
    }, 16);
  }, [matrixInfo.matrix, renderExportBlob, state.format, state.link, state.scale]);

  const handlePreviewPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const sx = Math.max(-50, Math.min(50, Math.round((nx - 0.5) * 100)));
    const sy = Math.max(-50, Math.min(50, Math.round((ny - 0.5) * 100)));
    introDoneRef.current = true;
    setState((prev) => ({ ...prev, subjectX: sx, subjectY: sy }));
  };

  const targetDim = EXPORT_DIMENSIONS[state.scale].toLocaleString("en-US");

  const contentSection = (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: "13px",
          fontWeight: 500,
        }}
      >
        <label htmlFor="qr-link-input">Link or text</label>
        <span
          className="mono"
          style={{
            color: matrixInfo.error ? "var(--bad-ink)" : "var(--muted)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {matrixInfo.matrix
            ? `${matrixInfo.matrix.size}×${matrixInfo.matrix.size}${
                matrixInfo.matrix.size > 33 ? " · shorten link" : ""
              }`
            : "too much data"}
        </span>
      </div>
      <input
        id="qr-link-input"
        type="text"
        value={state.link}
        onChange={(e) => update("link", e.target.value)}
        placeholder="https://example.com"
        className="studio-input"
        style={{
          borderColor: matrixInfo.error ? "var(--bad-ink)" : undefined,
        }}
      />
      <p style={{ fontSize: "12px", lineHeight: 1.5, color: "var(--muted)" }}>
        Encoded directly with EC-H error correction inside your browser. Nothing is uploaded or
        tracked.
      </p>
    </div>
  );

  const imageSection = (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
      />

      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          handleFile(e.dataTransfer.files?.[0] ?? null);
        }}
        style={{
          borderRadius: "12px",
          background: isDraggingFile ? "var(--accent-soft)" : "var(--control-bg)",
          border: isDraggingFile
            ? "1.5px dashed var(--accent)"
            : "1.5px dashed rgba(15, 23, 42, 0.14)",
          padding: imageName ? "12px" : "20px 16px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: "6px",
          cursor: "pointer",
          position: "relative",
          transition: "background-color 0.16s var(--ease), border-color 0.16s var(--ease)",
        }}
      >
        {imageName ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              width: "100%",
              textAlign: "left",
            }}
          >
            {imagePreviewUrl && (
              <img
                src={imagePreviewUrl}
                alt={imageName}
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "8px",
                  objectFit: "cover",
                  flexShrink: 0,
                  background: "#fff",
                  border: "1px solid var(--line)",
                }}
              />
            )}
            <div style={{ flex: 1, minWidth: 0 }}>
              <p
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--ink)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {imageName}
              </p>
              <p style={{ fontSize: "12px", color: "var(--muted)", marginTop: "2px" }}>
                {isPreloadingArtwork ? "Preparing artwork..." : "Click or drop to replace"}
              </p>
            </div>
            <button
              type="button"
              aria-label="Remove image"
              title="Remove image"
              onClick={(e) => {
                e.stopPropagation();
                clearImage();
              }}
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "999px",
                background: "#fff",
                border: "1px solid var(--line)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <X size={14} strokeWidth={1.65} />
            </button>
          </div>
        ) : (
          <>
            <span
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "#fff",
                border: "1px solid var(--line)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Upload size={15} strokeWidth={1.65} />
            </span>
            <span style={{ fontSize: "13px", fontWeight: 500 }}>Drag an image here</span>
            <span style={{ fontSize: "12px", color: "var(--muted)" }}>
              Click to browse · PNG, JPG, SVG, WebP
            </span>
          </>
        )}
      </div>

      <StudioSlider
        label="Zoom"
        value={state.zoom}
        min={0.5}
        max={3}
        step={0.05}
        defaultValue={DEFAULT_STUDIO_STATE.zoom}
        formatValue={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => update("zoom", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Position X"
        value={state.posX}
        min={-50}
        max={50}
        step={1}
        defaultValue={DEFAULT_STUDIO_STATE.posX}
        formatValue={(v) => `${v}%`}
        onChange={(v) => update("posX", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Position Y"
        value={state.posY}
        min={-50}
        max={50}
        step={1}
        defaultValue={DEFAULT_STUDIO_STATE.posY}
        formatValue={(v) => `${v}%`}
        onChange={(v) => update("posY", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Brightness"
        value={state.brightness}
        min={0.5}
        max={1.5}
        step={0.02}
        defaultValue={DEFAULT_STUDIO_STATE.brightness}
        formatValue={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => update("brightness", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Contrast"
        value={state.contrast}
        min={0.5}
        max={1.5}
        step={0.02}
        defaultValue={DEFAULT_STUDIO_STATE.contrast}
        formatValue={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => update("contrast", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Saturation"
        value={state.saturation}
        min={0}
        max={2}
        step={0.05}
        defaultValue={DEFAULT_STUDIO_STATE.saturation}
        formatValue={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => update("saturation", v)}
        onDragStateChange={setIsDraggingSlider}
      />
      <StudioSlider
        label="Opacity"
        value={state.opacity}
        min={0}
        max={100}
        step={1}
        defaultValue={DEFAULT_STUDIO_STATE.opacity}
        formatValue={(v) => `${v}%`}
        onChange={(v) => update("opacity", v)}
        onDragStateChange={setIsDraggingSlider}
      />
    </div>
  );

  const subjectSection = (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <p style={{ fontSize: "13px", lineHeight: 1.45, color: "var(--muted)" }}>
        Mark the part of your image that matters most. Drag the outline on the preview to reposition
        it.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <span style={{ fontSize: "13px", fontWeight: 500 }}>Area</span>
        <div
          role="radiogroup"
          aria-label="Subject area shape"
          className="studio-segmented"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
          }}
        >
          {(["ellipse", "rectangle", "off"] as SubjectShape[]).map((shape) => {
            const active = state.subjectShape === shape;
            const label = shape.charAt(0).toUpperCase() + shape.slice(1);
            return (
              <button
                key={shape}
                type="button"
                role="radio"
                aria-checked={active}
                data-active={active}
                onClick={() => update("subjectShape", shape)}
                className="studio-segmented-btn"
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "13px",
          fontWeight: 500,
          cursor: "pointer",
        }}
      >
        <input
          type="checkbox"
          checked={state.outlineOnly}
          onChange={(e) => update("outlineOnly", e.target.checked)}
          style={{ accentColor: "var(--accent)", width: "15px", height: "15px" }}
        />
        <span>Show outline preview only</span>
      </label>

      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <span style={{ color: "var(--muted)", fontSize: "12px", fontWeight: 500 }}>Position</span>
        <StudioSlider
          label="Horizontal"
          value={state.subjectX}
          min={-50}
          max={50}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.subjectX}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("subjectX", v)}
          onDragStateChange={setIsDraggingSlider}
        />
        <StudioSlider
          label="Vertical"
          value={state.subjectY}
          min={-50}
          max={50}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.subjectY}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("subjectY", v)}
          onDragStateChange={setIsDraggingSlider}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <span style={{ color: "var(--muted)", fontSize: "12px", fontWeight: 500 }}>Size</span>
        <StudioSlider
          label="Width"
          value={state.subjectWidth}
          min={15}
          max={95}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.subjectWidth}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("subjectWidth", v)}
          onDragStateChange={setIsDraggingSlider}
        />
        <StudioSlider
          label="Height"
          value={state.subjectHeight}
          min={15}
          max={95}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.subjectHeight}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("subjectHeight", v)}
          onDragStateChange={setIsDraggingSlider}
        />
        <StudioSlider
          label="Soft edge"
          value={state.softEdge}
          min={0}
          max={100}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.softEdge}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("softEdge", v)}
          onDragStateChange={setIsDraggingSlider}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <span style={{ color: "var(--muted)", fontSize: "12px", fontWeight: 500 }}>Dots</span>
        <StudioSlider
          label="On the subject"
          value={state.dotsOnSubject}
          min={0}
          max={100}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.dotsOnSubject}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("dotsOnSubject", v)}
          onDragStateChange={setIsDraggingSlider}
        />
        <StudioSlider
          label="On the background"
          value={state.dotsOnBackground}
          min={0}
          max={100}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.dotsOnBackground}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("dotsOnBackground", v)}
          onDragStateChange={setIsDraggingSlider}
        />
        <StudioSlider
          label="Scan protection"
          value={state.scanProtection}
          min={0}
          max={100}
          step={1}
          defaultValue={DEFAULT_STUDIO_STATE.scanProtection}
          formatValue={(v) => `${v}%`}
          onChange={(v) => update("scanProtection", v)}
          onDragStateChange={setIsDraggingSlider}
        />
      </div>

      <button
        type="button"
        onClick={resetAllSettings}
        style={{
          marginTop: "4px",
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          color: "var(--muted)",
          fontSize: "12px",
          fontWeight: 500,
          alignSelf: "flex-start",
          padding: "6px 10px",
          borderRadius: "8px",
          background: "var(--control-bg)",
        }}
      >
        <RotateCcw size={13} strokeWidth={1.65} />
        <span>Reset all settings</span>
      </button>
    </div>
  );

  const controlsConsole = (
    <aside aria-label="QR studio controls" className="studio-console">
      <div
        role="tablist"
        aria-label="Studio control panels"
        className="studio-segmented"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
        }}
      >
        {(
          [
            { id: "content", label: "01 Content" },
            { id: "image", label: "02 Image" },
            { id: "subject", label: "03 Subject" },
          ] as { id: StudioTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-active={active}
              onClick={() => setActiveTab(tab.id)}
              className="studio-segmented-btn mono"
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === "content" && contentSection}
        {activeTab === "image" && imageSection}
        {activeTab === "subject" && subjectSection}
      </div>

      <div
        style={{
          borderTop: "1px solid var(--line)",
          paddingTop: "12px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span className="mono" style={{ color: "var(--muted)" }}>
            Style presets
          </span>
          <button
            type="button"
            onClick={loadRandomArtwork}
            className="mono"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              color: "var(--ink)",
              fontSize: "12px",
            }}
          >
            <Shuffle size={12} strokeWidth={1.65} />
            <span>Random gallery art</span>
          </button>
        </div>

        <div className="studio-presets-grid">
          {STYLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-active={activePresetId === preset.id}
              onClick={() => applyPreset(preset)}
              className="studio-preset-chip"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );

  return (
    <div className="page page-studio">
      <Backdrop />

      <header className="header">
        <Link href="/" className="glass-pill-btn mono">
          <ArrowLeft size={14} strokeWidth={1.65} />
          <span>QR Code</span>
        </Link>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={loadRandomArtwork}
            className="glass-pill-btn mono"
            title="Load a random artwork from the 222 gallery"
          >
            <Shuffle size={13} strokeWidth={1.65} />
            <span>Random Art</span>
          </button>
          <button
            type="button"
            onClick={resetAllSettings}
            className="glass-pill-btn mono"
            title="Reset all Studio adjustments"
          >
            <RotateCcw size={13} strokeWidth={1.65} />
            <span>Reset</span>
          </button>
          {!isMobile && (
            <span className="glass-pill-btn mono" style={{ pointerEvents: "none", fontWeight: 600 }}>
              QR Studio
            </span>
          )}
        </div>
      </header>

      <main className="studio-tool">
        <div className="studio-shell glass-panel">
          <div className="studio-stage">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <span className="mono" style={{ color: "var(--muted)", fontWeight: 600 }}>
                Live Preview
              </span>

              {matrixInfo.error ? (
                <span
                  className="mono"
                  role="status"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "var(--bad-ink)",
                    background: "var(--bad-bg)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                  }}
                >
                  <AlertTriangle size={13} strokeWidth={1.65} />
                  <span>Too much data</span>
                </span>
              ) : readability.label ? (
                <span
                  className="mono"
                  role="status"
                  title={readability.detail}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    color: readability.status === "bad" ? "var(--bad-ink)" : "var(--warn-ink)",
                    background: readability.status === "bad" ? "var(--bad-bg)" : "var(--warn-bg)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                  }}
                >
                  <AlertTriangle size={13} strokeWidth={1.65} />
                  <span>{readability.label}</span>
                </span>
              ) : (
                <span
                  className="mono"
                  role="status"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "var(--good-ink)",
                    background: "var(--good-bg)",
                    padding: "4px 10px",
                    borderRadius: "999px",
                  }}
                >
                  <CheckCircle2 size={13} strokeWidth={1.65} />
                  <span>
                    Scan Ready{qrVersion ? ` · v${qrVersion} EC-H` : ""}
                  </span>
                </span>
              )}
            </div>

            <div className="studio-preview-mat">
              <div
                style={{
                  position: "relative",
                  width: "min(100%, 480px)",
                  aspectRatio: "1",
                  background: state.format === "stamp" ? "transparent" : "#fff",
                  borderRadius: state.format === "stamp" ? "0" : "12px",
                  overflow: state.format === "stamp" ? "visible" : "hidden",
                  border: state.format === "stamp" ? "none" : "1px solid var(--line)",
                  boxShadow:
                    state.format === "stamp" ? "none" : "0 14px 40px rgba(15, 23, 42, 0.08)",
                  filter:
                    state.format === "stamp"
                      ? "drop-shadow(0 10px 28px rgba(15, 23, 42, 0.12))"
                      : "none",
                  touchAction: "none",
                }}
              >
                {matrixInfo.error ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      background: "#fff",
                      borderRadius: "12px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "24px",
                      textAlign: "center",
                      gap: "8px",
                    }}
                  >
                    <p style={{ color: "var(--bad-ink)", fontWeight: 600, fontSize: "17px" }}>
                      Could not generate the QR code
                    </p>
                    <p style={{ color: "var(--muted)", fontSize: "14px" }}>{matrixInfo.error}</p>
                  </div>
                ) : (
                  <canvas
                    ref={canvasRef}
                    aria-label="QR code preview"
                    onPointerDown={(e) => {
                      if (state.subjectShape === "off") return;
                      setIsDraggingSubject(true);
                      e.currentTarget.setPointerCapture(e.pointerId);
                      handlePreviewPointer(e.clientX, e.clientY);
                    }}
                    onPointerMove={(e) => {
                      if (!isDraggingSubject) return;
                      handlePreviewPointer(e.clientX, e.clientY);
                    }}
                    onPointerUp={() => setIsDraggingSubject(false)}
                    onPointerCancel={() => setIsDraggingSubject(false)}
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "block",
                      cursor:
                        state.subjectShape !== "off"
                          ? isDraggingSubject
                            ? "grabbing"
                            : "grab"
                          : "default",
                    }}
                  />
                )}
                {!uploadedImage && !isPreloadingArtwork && !matrixInfo.error && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("image");
                      fileInputRef.current?.click();
                    }}
                    className="cta-pill mono"
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      transform: "translate(-50%, -50%)",
                      padding: "8px 16px",
                      whiteSpace: "nowrap",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    Add your image
                  </button>
                )}
              </div>
            </div>

            {isMobile && controlsConsole}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "10px",
                  width: isMobile ? "100%" : "auto",
                }}
              >
                <div
                  role="radiogroup"
                  aria-label="Format"
                  className="studio-segmented"
                  style={{
                    display: "inline-grid",
                    gridTemplateColumns: "1fr 1fr",
                    width: isMobile ? "100%" : "auto",
                  }}
                >
                  {(["card", "stamp"] as OutputFormat[]).map((fmt) => {
                    const active = state.format === fmt;
                    const label = fmt === "card" ? "CARD" : "STAMP";
                    return (
                      <button
                        key={fmt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-active={active}
                        onClick={() => update("format", fmt)}
                        className="studio-segmented-btn mono"
                        style={{ padding: "0 14px" }}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="radiogroup"
                  aria-label="PNG size"
                  className="studio-segmented"
                  style={{
                    display: "inline-grid",
                    gridTemplateColumns: "repeat(5, 1fr)",
                    width: isMobile ? "100%" : "auto",
                  }}
                >
                  {SCALE_OPTIONS.map((sc) => {
                    const active = state.scale === sc;
                    return (
                      <button
                        key={sc}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-active={active}
                        onClick={() => update("scale", sc)}
                        className="studio-segmented-btn mono"
                        style={{ padding: "0 10px" }}
                      >
                        {sc}×
                      </button>
                    );
                  })}
                </div>

                <span
                  className="mono"
                  style={{ color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}
                >
                  {targetDim} × {targetDim} px
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  width: isMobile ? "100%" : "auto",
                }}
              >
                <button
                  type="button"
                  onClick={handleCopyPng}
                  disabled={isCopying || isDownloading || isSharing || Boolean(matrixInfo.error)}
                  className="glass-pill-btn"
                  style={{
                    height: "40px",
                    padding: "0 16px",
                    flex: isMobile ? "1 1 0" : "none",
                    fontWeight: 600,
                    fontSize: "13px",
                  }}
                >
                  <Copy size={14} strokeWidth={1.65} />
                  <span>{isCopying ? "Copying..." : "Copy PNG"}</span>
                </button>

                {canWebShare && (
                  <button
                    type="button"
                    onClick={handleSharePng}
                    disabled={isSharing || isDownloading || isCopying || Boolean(matrixInfo.error)}
                    className="glass-pill-btn"
                    style={{
                      height: "40px",
                      padding: "0 14px",
                      fontWeight: 600,
                      fontSize: "13px",
                    }}
                    aria-label="Share QR code PNG"
                  >
                    <Share2 size={14} strokeWidth={1.65} />
                    <span>{isSharing ? "Sharing..." : "Share"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={isDownloading || isCopying || isSharing || Boolean(matrixInfo.error)}
                  className="cta-pill"
                  style={{
                    height: "40px",
                    padding: "0 20px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    flex: isMobile ? "1.3 1 0" : "none",
                    fontWeight: 600,
                    fontSize: "13px",
                  }}
                >
                  <Download size={14} strokeWidth={1.65} />
                  <span>{isDownloading ? "Rendering..." : "Download PNG"}</span>
                </button>
              </div>

              {exportSuccess && (
                <div
                  className="mono"
                  role="status"
                  style={{
                    flex: "1 1 100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: isMobile ? "center" : "flex-end",
                    gap: "6px",
                    color: "var(--good-ink)",
                    animation: "viewerRise 0.2s var(--ease) both",
                  }}
                >
                  <Check size={14} strokeWidth={1.65} />
                  <span>{exportSuccess}</span>
                </div>
              )}
            </div>
          </div>

          {!isMobile && controlsConsole}
        </div>
      </main>

      <FaqAccordion />
    </div>
  );
}
