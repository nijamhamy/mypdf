"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Search,
  Sliders,
  Sparkles,
  UploadCloud,
  Wand2,
} from "lucide-react";
import {
  DEFAULT_ENHANCE_SETTINGS,
  ImagePromptBuilderState,
  PHOTO_ENHANCE_PRESETS,
  PROMPT_CATEGORIES,
  PROMPT_TEMPLATES,
  PhotoEnhanceSettings,
  PromptCategory,
  composeImagePrompt,
  renderEnhancedPhoto,
  scorePromptQuality,
} from "@/lib/ai-studio";

type StudioTab = "photo-hd" | "image-prompt" | "ai-helper";
type ExportImgFormat = "image/png" | "image/jpeg" | "image/webp";

const IMAGE_STYLES = [
  "Photorealistic DSLR",
  "Cinematic Film Still",
  "Studio Portrait",
  "3D Pixar / Unreal Engine 5",
  "Anime / Studio Ghibli",
  "Minimalist Vector Logo",
  "Architectural Photography",
  "Oil Painting Fine Art",
];

const LIGHTING_OPTIONS = [
  "Auto",
  "Golden hour warm sunlight",
  "Soft three-point studio lighting",
  "Dramatic cinematic rim lighting",
  "Natural diffused window daylight",
  "Neon cyberpunk night reflections",
];

const CAMERA_OPTIONS = [
  "Auto",
  "85mm f/1.8 portrait lens, creamy bokeh",
  "35mm f/1.4 full-frame street lens",
  "100mm f/2.8 macro studio lens",
  "24mm wide-angle architectural lens",
  "Hasselblad medium-format editorial",
];

const ASPECT_RATIOS = ["1:1", "16:9", "9:16", "4:5", "3:2", "21:9"];

export default function AiPromptStudioClient() {
  const [tab, setTab] = useState<StudioTab>("photo-hd");

  // --- TAB 1: Browser HD Photo Enhancer ---
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string>("restored-photo");
  const [origDims, setOrigDims] = useState<{ w: number; h: number } | null>(null);
  const [outDims, setOutDims] = useState<{ w: number; h: number } | null>(null);
  const [enhancedUrl, setEnhancedUrl] = useState<string | null>(null);
  const [enhanceBusy, setEnhanceBusy] = useState(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [exportFormat, setExportFormat] = useState<ExportImgFormat>("image/png");
  const [settings, setSettings] = useState<PhotoEnhanceSettings>(DEFAULT_ENHANCE_SETTINGS);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const enhancedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- TAB 2: AI Image Prompt Builder ---
  const [imgBuilder, setImgBuilder] = useState<ImagePromptBuilderState>({
    preset: "old-to-hd",
    subject: "a vintage 1980s family portrait photograph",
    style: "Photorealistic DSLR",
    lighting: "Soft three-point studio lighting",
    camera: "85mm f/1.8 portrait lens, creamy bokeh",
    aspectRatio: "4:5",
    qualityBoost: true,
    preserveFace: true,
    negativePrompt: "blurry, plastic skin, distorted face, extra fingers, watermark, text",
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // --- TAB 3: Global AI Helper Prompt Library ---
  const [category, setCategory] = useState<PromptCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(PROMPT_TEMPLATES[0].id);
  const [fieldValues, setFieldValues] = useState<Record<string, Record<string, string>>>(() => {
    const initial: Record<string, Record<string, string>> = {};
    for (const tpl of PROMPT_TEMPLATES) {
      initial[tpl.id] = {};
      for (const f of tpl.fields) initial[tpl.id][f.key] = f.defaultValue;
    }
    return initial;
  });

  // Cleanup URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      if (enhancedUrl) URL.revokeObjectURL(enhancedUrl);
    };
  }, [sourceUrl, enhancedUrl]);

  const runEnhancement = useCallback(
    (img: HTMLImageElement, nextSettings: PhotoEnhanceSettings) => {
      setEnhanceBusy(true);
      // Defer 1 frame so busy indicator paints smoothly on large 4x upscales
      window.setTimeout(() => {
        try {
          const { canvas, width, height } = renderEnhancedPhoto(img, nextSettings);
          enhancedCanvasRef.current = canvas;
          setOutDims({ w: width, h: height });
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const url = URL.createObjectURL(blob);
                setEnhancedUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return url;
                });
              }
              setEnhanceBusy(false);
            },
            "image/jpeg",
            0.94
          );
        } catch {
          setEnhanceBusy(false);
        }
      }, 20);
    },
    []
  );

  const handlePhotoSelect = useCallback(
    (file: File) => {
      if (!file.type.startsWith("image/")) return;
      const objUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        loadedImgRef.current = img;
        setOrigDims({ w: img.naturalWidth, h: img.naturalHeight });
        setSourceFileName(file.name.replace(/\.[^/.]+$/, "") || "photo");
        setSourceUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objUrl;
        });
        runEnhancement(img, settings);
      };
      img.src = objUrl;
    },
    [runEnhancement, settings]
  );

  const updateEnhanceSettings = useCallback(
    (next: PhotoEnhanceSettings) => {
      setSettings(next);
      if (loadedImgRef.current) {
        runEnhancement(loadedImgRef.current, next);
      }
    },
    [runEnhancement]
  );

  const handleDownloadEnhanced = useCallback(() => {
    const canvas = enhancedCanvasRef.current;
    if (!canvas) return;
    const ext = exportFormat === "image/png" ? "png" : exportFormat === "image/webp" ? "webp" : "jpg";
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${sourceFileName}-HD-${settings.scale}x.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      exportFormat,
      0.95
    );
  }, [exportFormat, settings.scale, sourceFileName]);

  const builtImagePrompt = useMemo(() => composeImagePrompt(imgBuilder), [imgBuilder]);
  const builtImageScore = useMemo(() => scorePromptQuality(builtImagePrompt), [builtImagePrompt]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROMPT_TEMPLATES.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.bestFor.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [category, searchQuery]);

  const activeTemplate = useMemo(
    () => PROMPT_TEMPLATES.find((t) => t.id === selectedTemplateId) ?? PROMPT_TEMPLATES[0],
    [selectedTemplateId]
  );

  const renderedTemplatePrompt = useMemo(() => {
    const vals = fieldValues[activeTemplate.id] ?? {};
    return activeTemplate.template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
      return vals[key]?.trim() || `[${key}]`;
    });
  }, [activeTemplate, fieldValues]);

  const templateScore = useMemo(
    () => scorePromptQuality(renderedTemplatePrompt),
    [renderedTemplatePrompt]
  );

  const handleCopy = useCallback(async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore clipboard denial
    }
  }, []);

  const openInAi = (provider: "chatgpt" | "gemini" | "claude", prompt: string) => {
    void navigator.clipboard?.writeText(prompt).catch(() => {});
    const encoded = encodeURIComponent(prompt);
    const urls = {
      chatgpt: `https://chatgpt.com/?q=${encoded}`,
      gemini: `https://gemini.google.com/app`,
      claude: `https://claude.ai/new?q=${encoded}`,
    };
    window.open(urls[provider], "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      {/* Studio Mode Tabs */}
      <div className="grid gap-2 rounded-2xl border border-gray-200 bg-gray-100 p-1.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setTab("photo-hd")}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
            tab === "photo-hd"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <ImageIcon className="size-4" />
          Old Photo → HD Enhancer
        </button>
        <button
          type="button"
          onClick={() => setTab("image-prompt")}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
            tab === "image-prompt"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Wand2 className="size-4" />
          AI Image Prompt Studio
        </button>
        <button
          type="button"
          onClick={() => setTab("ai-helper")}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
            tab === "ai-helper"
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Sparkles className="size-4" />
          Gemini · ChatGPT · Claude Hub
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: INSTANT BROWSER OLD PHOTO TO HD ENHANCER                   */}
      {/* ================================================================= */}
      {tab === "photo-hd" && (
        <div className="space-y-5">
          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <Sparkles className="size-3.5 text-indigo-600" />
              1-Click HD Presets:
            </span>
            {PHOTO_ENHANCE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateEnhanceSettings(p.settings)}
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Upload Zone */}
          {!sourceUrl ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handlePhotoSelect(file);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/70 p-8 text-center transition hover:border-indigo-400 hover:bg-indigo-50/40 sm:p-12"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handlePhotoSelect(file);
                  e.target.value = "";
                }}
              />
              <div className="mx-auto mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                <UploadCloud className="size-7" />
              </div>
              <p className="text-base font-bold text-gray-900">
                Drop an old, blurry, or low-res photo to enhance to HD
              </p>
              <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                Instant 2×–4× HD upscaling, unsharp-mask clarity, de-yellowing, auto-levels &amp; denoise — 100% private in your browser
              </p>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
              {/* Interactive Before / After Comparison */}
              <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-gray-700">
                    {origDims && outDims ? (
                      <>
                        Original: <span className="font-mono">{origDims.w}×{origDims.h}</span> → Enhanced HD:{" "}
                        <span className="font-mono font-bold text-indigo-700">
                          {outDims.w}×{outDims.h} ({settings.scale}×)
                        </span>
                      </>
                    ) : (
                      "Before / After Preview"
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                  >
                    Change Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handlePhotoSelect(file);
                      e.target.value = "";
                    }}
                  />
                </div>

                {/* Split Preview Viewport */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-900 select-none">
                  {/* Enhanced (Right / Base) */}
                  {enhancedUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={enhancedUrl}
                      alt="Enhanced HD preview"
                      className="h-full w-full object-contain"
                    />
                  )}
                  {/* Original (Left clipped) */}
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sourceUrl}
                      alt="Original photo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  {/* Divider Line */}
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                    style={{ left: `${splitPct}%` }}
                  />
                  <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
                    Before
                  </span>
                  <span className="pointer-events-none absolute right-2 top-2 rounded-md bg-indigo-600/90 px-2 py-0.5 text-[11px] font-bold text-white">
                    After (HD {settings.scale}×)
                  </span>
                  {enhanceBusy && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-bold text-white backdrop-blur-[1px]">
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      Enhancing HD pixels...
                    </div>
                  )}
                </div>

                <label className="block text-xs font-semibold text-gray-600">
                  Drag Before / After Compare Slider ({splitPct}%)
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPct}
                    onChange={(e) => setSplitPct(Number(e.target.value))}
                    className="mt-1 w-full accent-indigo-600"
                  />
                </label>

                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3 text-xs text-indigo-950">
                  <strong>Want AI generative face reconstruction too?</strong> Download your cleaned HD image here,
                  then switch to the <em>AI Image Prompt Studio</em> tab to copy a 1-click restoration prompt for{" "}
                  <strong>Gemini</strong> or <strong>ChatGPT</strong>!
                </div>
              </div>

              {/* Restoration & Upscale Sliders */}
              <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-1.5 text-sm font-bold text-gray-900">
                    <Sliders className="size-4 text-indigo-700" />
                    HD Restoration Controls
                  </h2>
                  <button
                    type="button"
                    onClick={() => updateEnhanceSettings(DEFAULT_ENHANCE_SETTINGS)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-indigo-700"
                  >
                    <RotateCcw className="size-3" />
                    Reset
                  </button>
                </div>

                {/* Upscale Factor */}
                <div>
                  <span className="block text-xs font-semibold text-gray-700">HD Resolution Upscale</span>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {([1, 2, 3, 4] as const).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => updateEnhanceSettings({ ...settings, scale: sc })}
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          settings.scale === sc
                            ? "border-indigo-600 bg-indigo-700 text-white"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {sc}× HD
                      </button>
                    ))}
                  </div>
                </div>

                {/* Toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2 text-xs font-semibold text-gray-800">
                    <input
                      type="checkbox"
                      checked={settings.autoLevels}
                      onChange={(e) => updateEnhanceSettings({ ...settings, autoLevels: e.target.checked })}
                      className="size-4 accent-indigo-600"
                    />
                    Auto-Levels (Fix Haze)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2 text-xs font-semibold text-gray-800">
                    <input
                      type="checkbox"
                      checked={settings.grayscale}
                      onChange={(e) => updateEnhanceSettings({ ...settings, grayscale: e.target.checked })}
                      className="size-4 accent-indigo-600"
                    />
                    Classic B&amp;W
                  </label>
                </div>

                {/* Sliders */}
                {(
                  [
                    ["sharpness", "HD Sharpness (Unsharp Mask)", 0, 100],
                    ["denoise", "Grain Denoise", 0, 100],
                    ["contrast", "Contrast", -50, 80],
                    ["brightness", "Brightness", -50, 50],
                    ["saturation", "Color Vibrance", -100, 100],
                    ["warmth", "Warmth / De-Yellow", -50, 50],
                  ] as const
                ).map(([key, label, min, max]) => (
                  <label key={key} className="block text-xs font-semibold text-gray-700">
                    <span className="flex justify-between">
                      <span>{label}</span>
                      <span className="font-mono text-indigo-700">{settings[key]}</span>
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={settings[key]}
                      onChange={(e) =>
                        updateEnhanceSettings({ ...settings, [key]: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-indigo-600"
                    />
                  </label>
                ))}

                {/* Export Format & Download */}
                <div className="flex items-center gap-2 pt-2">
                  <select
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value as ExportImgFormat)}
                    className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-xs font-bold text-gray-900"
                  >
                    <option value="image/png">PNG (Lossless)</option>
                    <option value="image/jpeg">JPG (95% HD)</option>
                    <option value="image/webp">WebP (Compact)</option>
                  </select>
                  <button
                    type="button"
                    disabled={enhanceBusy || !enhancedUrl}
                    onClick={handleDownloadEnhanced}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-indigo-800 disabled:opacity-50 sm:text-sm"
                  >
                    <Download className="size-4" />
                    Download HD Photo
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: AI IMAGE PROMPT BUILDER                                    */}
      {/* ================================================================= */}
      {tab === "image-prompt" && (
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  setImgBuilder((p) => ({
                    ...p,
                    preset: "old-to-hd",
                    preserveFace: true,
                    subject: "a faded vintage family portrait photograph",
                  }))
                }
                className={`rounded-xl border p-2.5 text-left text-xs font-bold transition ${
                  imgBuilder.preset === "old-to-hd"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                    : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                Old Photo → 4K HD Mode
                <span className="mt-0.5 block text-[11px] font-normal text-gray-600">
                  For Gemini &amp; ChatGPT image upload
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setImgBuilder((p) => ({
                    ...p,
                    preset: "generate",
                    preserveFace: false,
                    subject: "a futuristic glass library overlooking a misty mountain lake at sunrise",
                  }))
                }
                className={`rounded-xl border p-2.5 text-left text-xs font-bold transition ${
                  imgBuilder.preset === "generate"
                    ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                    : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                Create New AI Image
                <span className="mt-0.5 block text-[11px] font-normal text-gray-600">
                  For Midjourney, Gemini &amp; GPT-4o
                </span>
              </button>
            </div>

            <label className="block text-xs font-semibold text-gray-700">
              Describe Your Photo / Scene
              <textarea
                rows={3}
                value={imgBuilder.subject}
                onChange={(e) => setImgBuilder((p) => ({ ...p, subject: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none"
                placeholder="Describe what you want to restore or generate..."
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-gray-700">
                Visual Style
                <select
                  value={imgBuilder.style}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, style: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  {IMAGE_STYLES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-gray-700">
                Lighting
                <select
                  value={imgBuilder.lighting}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, lighting: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  {LIGHTING_OPTIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-gray-700">
                Camera / Lens
                <select
                  value={imgBuilder.camera}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, camera: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  {CAMERA_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-semibold text-gray-700">
                Aspect Ratio
                <select
                  value={imgBuilder.aspectRatio}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, aspectRatio: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-900"
                >
                  {ASPECT_RATIOS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs font-semibold text-gray-800">
                <input
                  type="checkbox"
                  checked={imgBuilder.preserveFace}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, preserveFace: e.target.checked }))}
                  className="size-4 accent-indigo-600"
                />
                Lock Facial Identity (100%)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs font-semibold text-gray-800">
                <input
                  type="checkbox"
                  checked={imgBuilder.qualityBoost}
                  onChange={(e) => setImgBuilder((p) => ({ ...p, qualityBoost: e.target.checked }))}
                  className="size-4 accent-indigo-600"
                />
                4K / 8K Detail Boosters
              </label>
            </div>

            <label className="block text-xs font-semibold text-gray-700">
              Negative Prompt (What AI Must Avoid)
              <input
                type="text"
                value={imgBuilder.negativePrompt}
                onChange={(e) => setImgBuilder((p) => ({ ...p, negativePrompt: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-900"
              />
            </label>
          </div>

          {/* Live Output & Launch Panel */}
          <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-gray-200 bg-slate-950 p-5 text-slate-100 shadow-sm">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                  Generated Master Prompt
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                  Score: {builtImageScore.score}% · {builtImageScore.label}
                </span>
              </div>
              <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {builtImagePrompt}
              </pre>
              <ul className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                {builtImageScore.checks.map((c) => (
                  <li key={c.label} className="flex items-center gap-1.5">
                    <span className={c.passed ? "text-emerald-400" : "text-slate-500"}>
                      {c.passed ? "✓" : "○"}
                    </span>
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => void handleCopy(builtImagePrompt, "img-builder")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-500"
              >
                {copiedId === "img-builder" ? <Check className="size-4" /> : <Copy className="size-4" />}
                {copiedId === "img-builder" ? "Copied to Clipboard!" : "Copy Master Prompt"}
              </button>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => openInAi("gemini", builtImagePrompt)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs font-bold text-sky-300 hover:bg-slate-800"
                >
                  Gemini <ExternalLink className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={() => openInAi("chatgpt", builtImagePrompt)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs font-bold text-emerald-300 hover:bg-slate-800"
                >
                  ChatGPT <ExternalLink className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={() => openInAi("claude", builtImagePrompt)}
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs font-bold text-amber-300 hover:bg-slate-800"
                >
                  Claude <ExternalLink className="size-3" />
                </button>
              </div>
              <p className="text-center text-[11px] text-slate-400">
                Clicking Gemini/ChatGPT/Claude also copies the prompt so you can paste immediately.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GLOBAL AI HELPER PROMPT LIBRARY (GEMINI / CHATGPT / CLAUDE)*/}
      {/* ================================================================= */}
      {tab === "ai-helper" && (
        <div className="space-y-5">
          {/* Search + Category Pills */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {PROMPT_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    category === c.id
                      ? "bg-indigo-700 text-white"
                      : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search prompts (HD, SEO, code...)"
                className="w-full rounded-xl border border-gray-300 bg-white py-2 pl-9 pr-3 text-xs text-gray-900"
              />
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            {/* Template List */}
            <div className="max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {filteredTemplates.map((tpl) => {
                const active = tpl.id === activeTemplate.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <p className="text-sm font-bold text-gray-900">{tpl.title}</p>
                    <p className="mt-1 text-xs text-gray-600">{tpl.summary}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tpl.bestFor.map((ai) => (
                        <span
                          key={ai}
                          className="rounded-md bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-700"
                        >
                          {ai}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Interactive Customizer + Copy/Launch */}
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-gray-900">{activeTemplate.title}</h2>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Quality: {templateScore.score}%
                </span>
              </div>

              {/* Fill-in-the-Blanks Fields */}
              <div className="grid gap-3 sm:grid-cols-2">
                {activeTemplate.fields.map((field) => (
                  <label key={field.key} className="block text-xs font-semibold text-gray-700">
                    {field.label}
                    <input
                      type="text"
                      placeholder={field.placeholder}
                      value={fieldValues[activeTemplate.id]?.[field.key] ?? ""}
                      onChange={(e) =>
                        setFieldValues((prev) => ({
                          ...prev,
                          [activeTemplate.id]: {
                            ...(prev[activeTemplate.id] ?? {}),
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-xs text-gray-900 focus:border-indigo-500 focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              {/* Live Preview */}
              <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {renderedTemplatePrompt}
              </pre>

              {/* Copy + Launch */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy(renderedTemplatePrompt, activeTemplate.id)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-800 sm:text-sm"
                >
                  {copiedId === activeTemplate.id ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                  {copiedId === activeTemplate.id ? "Copied!" : "Copy Prompt"}
                </button>
                <button
                  type="button"
                  onClick={() => openInAi("gemini", renderedTemplatePrompt)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
                >
                  Gemini <ExternalLink className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openInAi("chatgpt", renderedTemplatePrompt)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
                >
                  ChatGPT <ExternalLink className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openInAi("claude", renderedTemplatePrompt)}
                  className="inline-flex items-center gap-1 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50"
                >
                  Claude <ExternalLink className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
