"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import {
  Archive,
  CheckCircle2,
  Download,
  FileAudio,
  Film,
  Loader2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
  Volume2,
  Wand2,
} from "lucide-react";
import {
  AudioConvertOptions,
  ConversionResult,
  DecodedAudioInfo,
  FORMAT_META,
  Id3Tags,
  Mp3Bitrate,
  OutputFormat,
  TargetChannels,
  TargetSampleRate,
  convertAudioBuffer,
  decodeAudioFile,
  estimateOutputSize,
  formatBytes,
  formatDuration,
} from "@/lib/audio-engine";

interface TrackItem {
  id: string;
  file: File;
  isVideo: boolean;
  status: "decoding" | "ready" | "converting" | "done" | "error";
  progress: number;
  error?: string;
  decoded?: DecodedAudioInfo;
  trimStart: number;
  trimEnd: number;
  id3: Id3Tags;
  result?: ConversionResult;
  resultUrl?: string;
}

const BITRATES: Mp3Bitrate[] = [64, 96, 128, 192, 256, 320];
const SAMPLE_RATES: Array<{ value: TargetSampleRate; label: string }> = [
  { value: "original", label: "Original Hz" },
  { value: 48000, label: "48 kHz (Video)" },
  { value: 44100, label: "44.1 kHz (CD)" },
  { value: 22050, label: "22.05 kHz" },
  { value: 16000, label: "16 kHz (Voice)" },
];

const PRESETS = [
  {
    id: "music-hq",
    label: "Music 320k MP3",
    format: "mp3" as OutputFormat,
    bitrateKbps: 320 as Mp3Bitrate,
    sampleRate: 44100 as TargetSampleRate,
    channels: "stereo" as TargetChannels,
    normalize: false,
  },
  {
    id: "podcast",
    label: "Podcast / Voice",
    format: "mp3" as OutputFormat,
    bitrateKbps: 128 as Mp3Bitrate,
    sampleRate: 44100 as TargetSampleRate,
    channels: "mono" as TargetChannels,
    normalize: true,
  },
  {
    id: "compact",
    label: "Compact Share",
    format: "mp3" as OutputFormat,
    bitrateKbps: 96 as Mp3Bitrate,
    sampleRate: 22050 as TargetSampleRate,
    channels: "mono" as TargetChannels,
    normalize: true,
  },
  {
    id: "studio-wav",
    label: "Studio 24-bit WAV",
    format: "wav24" as OutputFormat,
    bitrateKbps: 320 as Mp3Bitrate,
    sampleRate: 48000 as TargetSampleRate,
    channels: "stereo" as TargetChannels,
    normalize: false,
  },
  {
    id: "apple-aiff",
    label: "Apple AIFF",
    format: "aiff" as OutputFormat,
    bitrateKbps: 320 as Mp3Bitrate,
    sampleRate: 44100 as TargetSampleRate,
    channels: "stereo" as TargetChannels,
    normalize: false,
  },
];

function stripExt(name: string): string {
  return name.replace(/\.[^/.]+$/, "").trim();
}

export default function AudioConverterClient() {
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Global conversion & DSP settings
  const [format, setFormat] = useState<OutputFormat>("mp3");
  const [bitrateKbps, setBitrateKbps] = useState<Mp3Bitrate>(192);
  const [sampleRate, setSampleRate] = useState<TargetSampleRate>("original");
  const [channels, setChannels] = useState<TargetChannels>("original");
  const [volumePercent, setVolumePercent] = useState<number>(100);
  const [normalize, setNormalize] = useState<boolean>(false);
  const [fadeInSec, setFadeInSec] = useState<number>(0);
  const [fadeOutSec, setFadeOutSec] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(1);
  const [reverse, setReverse] = useState<boolean>(false);
  const [batchBusy, setBatchBusy] = useState<boolean>(false);
  const [zipBusy, setZipBusy] = useState<boolean>(false);

  // Live waveform playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const playStartCtxTimeRef = useRef<number>(0);
  const playOffsetRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tracksRef = useRef<TrackItem[]>([]);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === activeId) ?? tracks[0] ?? null,
    [tracks, activeId]
  );

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // already stopped
      }
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      for (const t of tracksRef.current) {
        if (t.resultUrl) URL.revokeObjectURL(t.resultUrl);
      }
    };
  }, [stopPlayback]);

  // Draw waveform canvas whenever active track, trim, or playhead updates
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeTrack?.decoded) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(96, Math.floor(rect.height));

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const { peaks, duration } = activeTrack.decoded;
    const startRatio = duration > 0 ? activeTrack.trimStart / duration : 0;
    const endRatio = duration > 0 ? activeTrack.trimEnd / duration : 1;
    const playRatio = duration > 0 ? playheadSec / duration : 0;

    // Background
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, width, height);

    // Selected trim region highlight
    const trimX1 = Math.floor(startRatio * width);
    const trimX2 = Math.ceil(endRatio * width);
    ctx.fillStyle = "rgba(217, 70, 239, 0.14)";
    ctx.fillRect(trimX1, 0, Math.max(2, trimX2 - trimX1), height);

    // Waveform bars
    const barGap = 1.5;
    const barW = Math.max(1.5, width / peaks.length - barGap);
    const midY = height / 2;

    for (let i = 0; i < peaks.length; i++) {
      const ratio = i / peaks.length;
      const x = ratio * width;
      const barH = Math.max(4, peaks[i] * (height - 18));
      const inTrim = ratio >= startRatio && ratio <= endRatio;
      const beforePlayhead = ratio <= playRatio && ratio >= startRatio;

      if (!inTrim) {
        ctx.fillStyle = "#334155";
      } else if (beforePlayhead && isPlaying) {
        ctx.fillStyle = "#f0abfc";
      } else {
        ctx.fillStyle = "#d946ef";
      }

      ctx.fillRect(x, midY - barH / 2, barW, barH);
    }

    // Trim boundary lines
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(trimX1, 0, 2, height);
    ctx.fillRect(Math.max(0, trimX2 - 2), 0, 2, height);

    // Playhead line
    const px = Math.min(width - 2, Math.max(0, playRatio * width));
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px, 0, 2, height);

    ctx.restore();
  }, [activeTrack, playheadSec, isPlaying]);

  const addFiles = useCallback(async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList).filter((f) => f.size > 0);
    if (incoming.length === 0) return;

    const newItems: TrackItem[] = incoming.map((file) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const isVideo =
        file.type.startsWith("video/") || /\.(mp4|mov|mkv|webm|m4v)$/i.test(file.name);
      return {
        id,
        file,
        isVideo,
        status: "decoding",
        progress: 0,
        trimStart: 0,
        trimEnd: 0,
        id3: {
          title: stripExt(file.name),
          artist: "",
          album: "",
          year: String(new Date().getFullYear()),
        },
      };
    });

    setTracks((prev) => [...prev, ...newItems]);
    setActiveId((prev) => prev ?? newItems[0].id);

    for (const item of newItems) {
      try {
        const decoded = await decodeAudioFile(item.file);
        setTracks((prev) =>
          prev.map((t) =>
            t.id === item.id
              ? {
                  ...t,
                  status: "ready",
                  decoded,
                  trimStart: 0,
                  trimEnd: Number(decoded.duration.toFixed(2)),
                }
              : t
          )
        );
      } catch (err) {
        setTracks((prev) =>
          prev.map((t) =>
            t.id === item.id
              ? {
                  ...t,
                  status: "error",
                  error: err instanceof Error ? err.message : "Failed to decode audio.",
                }
              : t
          )
        );
      }
    }
  }, []);

  const handleTogglePlay = useCallback(async () => {
    if (!activeTrack?.decoded) return;
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") await ctx.resume();

    const startSec =
      playheadSec >= activeTrack.trimStart && playheadSec < activeTrack.trimEnd - 0.05
        ? playheadSec
        : activeTrack.trimStart;
    const playDur = Math.max(0.05, activeTrack.trimEnd - startSec);

    const src = ctx.createBufferSource();
    src.buffer = activeTrack.decoded.buffer;
    src.playbackRate.value = speed;

    const gain = ctx.createGain();
    gain.gain.value = Math.min(2.5, volumePercent / 100);
    src.connect(gain);
    gain.connect(ctx.destination);

    sourceNodeRef.current = src;
    playStartCtxTimeRef.current = ctx.currentTime;
    playOffsetRef.current = startSec;
    setIsPlaying(true);

    src.onended = () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      sourceNodeRef.current = null;
      setIsPlaying(false);
    };

    src.start(0, startSec, playDur);

    const tick = () => {
      if (!audioCtxRef.current || !sourceNodeRef.current) return;
      const elapsed = (audioCtxRef.current.currentTime - playStartCtxTimeRef.current) * speed;
      const nextPos = Math.min(activeTrack.trimEnd, playOffsetRef.current + elapsed);
      setPlayheadSec(nextPos);
      if (nextPos < activeTrack.trimEnd) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [activeTrack, isPlaying, playheadSec, speed, stopPlayback, volumePercent]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!activeTrack?.decoded || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const sec = ratio * activeTrack.decoded.duration;
    const clamped = Math.max(activeTrack.trimStart, Math.min(activeTrack.trimEnd, sec));
    setPlayheadSec(clamped);
    if (isPlaying) stopPlayback();
  };

  const updateTrack = useCallback((id: string, patch: Partial<TrackItem>) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const removeTrack = useCallback(
    (id: string) => {
      if (activeId === id) stopPlayback();
      setTracks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target?.resultUrl) URL.revokeObjectURL(target.resultUrl);
        const remaining = prev.filter((t) => t.id !== id);
        if (activeId === id) {
          setActiveId(remaining[0]?.id ?? null);
          setPlayheadSec(0);
        }
        return remaining;
      });
    },
    [activeId, stopPlayback]
  );

  const convertSingleTrack = useCallback(
    async (track: TrackItem) => {
      if (!track.decoded) return;
      if (track.resultUrl) URL.revokeObjectURL(track.resultUrl);

      updateTrack(track.id, { status: "converting", progress: 2, error: undefined, resultUrl: undefined });

      const options: AudioConvertOptions = {
        format,
        bitrateKbps,
        sampleRate,
        channels,
        trimStart: track.trimStart,
        trimEnd: track.trimEnd,
        volumePercent,
        normalize,
        fadeInSec,
        fadeOutSec,
        speed,
        reverse,
        id3: format === "mp3" ? track.id3 : undefined,
      };

      try {
        const result = await convertAudioBuffer(track.decoded.buffer, track.file.name, options, (pct) => {
          updateTrack(track.id, { progress: pct });
        });
        const url = URL.createObjectURL(result.blob);
        updateTrack(track.id, {
          status: "done",
          progress: 100,
          result,
          resultUrl: url,
        });
      } catch (err) {
        updateTrack(track.id, {
          status: "error",
          progress: 0,
          error: err instanceof Error ? err.message : "Conversion failed.",
        });
      }
    },
    [
      bitrateKbps,
      channels,
      fadeInSec,
      fadeOutSec,
      format,
      normalize,
      reverse,
      sampleRate,
      speed,
      updateTrack,
      volumePercent,
    ]
  );

  const handleConvertAll = useCallback(async () => {
    stopPlayback();
    setBatchBusy(true);
    try {
      const readyTracks = tracksRef.current.filter((t) => t.decoded && t.status !== "decoding");
      for (const track of readyTracks) {
        await convertSingleTrack(track);
      }
    } finally {
      setBatchBusy(false);
    }
  }, [convertSingleTrack, stopPlayback]);

  const handleDownloadZip = useCallback(async () => {
    const doneTracks = tracks.filter((t) => t.status === "done" && t.result);
    if (doneTracks.length === 0) return;
    setZipBusy(true);
    try {
      const zip = new JSZip();
      const usedNames = new Set<string>();
      for (const t of doneTracks) {
        if (!t.result) continue;
        let name = t.result.filename;
        let idx = 2;
        while (usedNames.has(name)) {
          const dot = name.lastIndexOf(".");
          name =
            dot > 0
              ? `${t.result.filename.slice(0, dot)}-${idx}${t.result.filename.slice(dot)}`
              : `${t.result.filename}-${idx}`;
          idx++;
        }
        usedNames.add(name);
        zip.file(name, t.result.blob);
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mypdf-audio-batch-${doneTracks.length}-files.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setZipBusy(false);
    }
  }, [tracks]);

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setFormat(preset.format);
    setBitrateKbps(preset.bitrateKbps);
    setSampleRate(preset.sampleRate);
    setChannels(preset.channels);
    setNormalize(preset.normalize);
  };

  const resetEffects = () => {
    setVolumePercent(100);
    setNormalize(false);
    setFadeInSec(0);
    setFadeOutSec(0);
    setSpeed(1);
    setReverse(false);
    if (activeTrack?.decoded) {
      updateTrack(activeTrack.id, {
        trimStart: 0,
        trimEnd: Number(activeTrack.decoded.duration.toFixed(2)),
      });
    }
  };

  const doneCount = tracks.filter((t) => t.status === "done" && t.result).length;
  const readyCount = tracks.filter((t) => t.decoded && t.status !== "decoding").length;

  const estimatedBytes = useMemo(() => {
    if (!activeTrack?.decoded) return 0;
    const clipDur = Math.max(0.05, activeTrack.trimEnd - activeTrack.trimStart) / speed;
    const sr = sampleRate === "original" ? activeTrack.decoded.sampleRate : sampleRate;
    const ch =
      channels === "mono"
        ? 1
        : channels === "stereo"
          ? 2
          : Math.min(2, activeTrack.decoded.channels);
    return estimateOutputSize(clipDur, format, bitrateKbps, sr, ch);
  }, [activeTrack, bitrateKbps, channels, format, sampleRate, speed]);

  return (
    <div className="space-y-6">
      {/* Quick Studio Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
          <Sparkles className="size-3.5 text-fuchsia-600" />
          Presets:
        </span>
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => applyPreset(preset)}
            className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-700 transition hover:border-fuchsia-300 hover:bg-fuchsia-50 hover:text-fuchsia-800"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) void addFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
          dragActive
            ? "border-fuchsia-500 bg-fuchsia-50"
            : "border-gray-300 bg-gray-50/70 hover:border-fuchsia-400 hover:bg-fuchsia-50/40"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="audio/*,video/mp4,video/webm,video/quicktime,.mp3,.wav,.m4a,.aac,.ogg,.flac,.webm,.mp4,.mov,.aiff,.opus"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              void addFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <div className="mx-auto mb-3 inline-flex size-12 items-center justify-center rounded-xl bg-fuchsia-100 text-fuchsia-700">
          <UploadCloud className="size-6" />
        </div>
        <p className="text-base font-bold text-gray-900">
          Drop audio or video files here, or click to browse
        </p>
        <p className="mt-1 text-xs text-gray-600 sm:text-sm">
          Supports MP3, WAV, M4A, AAC, OGG, FLAC, WebM, AIFF + extract audio from MP4 / MOV / WebM videos · Batch supported · 100% local
        </p>
      </div>

      {/* Workspace Grid when files exist */}
      {tracks.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
          {/* Left Column: Waveform Studio + Track Queue */}
          <div className="space-y-5">
            {/* Active Track Waveform Player & Trimmer */}
            {activeTrack && (
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700">
                      {activeTrack.isVideo ? <Film className="size-4" /> : <Music className="size-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-900">{activeTrack.file.name}</p>
                      <p className="text-xs text-gray-500">
                        {formatBytes(activeTrack.file.size)}
                        {activeTrack.decoded
                          ? ` · ${formatDuration(activeTrack.decoded.duration)} · ${(
                              activeTrack.decoded.sampleRate / 1000
                            ).toFixed(1)} kHz · ${
                              activeTrack.decoded.channels === 1 ? "Mono" : "Stereo"
                            }`
                          : activeTrack.status === "decoding"
                            ? " · Decoding audio..."
                            : ""}
                      </p>
                    </div>
                  </div>

                  {activeTrack.decoded && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleTogglePlay()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-fuchsia-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-fuchsia-800"
                      >
                        {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                        {isPlaying ? "Pause" : "Preview"}
                      </button>
                    </div>
                  )}
                </div>

                {activeTrack.status === "decoding" && (
                  <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-8 text-sm text-slate-200">
                    <Loader2 className="size-4 animate-spin text-fuchsia-400" />
                    Decoding audio waveform locally...
                  </div>
                )}

                {activeTrack.status === "error" && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                    {activeTrack.error}
                  </div>
                )}

                {activeTrack.decoded && (
                  <>
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-800">
                      <canvas
                        ref={canvasRef}
                        onClick={handleCanvasClick}
                        className="h-28 w-full cursor-pointer"
                        title="Click anywhere on the waveform to seek"
                      />
                    </div>

                    {/* Trim Controls */}
                    <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3">
                      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Scissors className="size-3.5 text-fuchsia-700" />
                          Trim Selection
                        </span>
                        <span className="font-mono text-fuchsia-700">
                          {formatDuration(activeTrack.trimStart)} → {formatDuration(activeTrack.trimEnd)} (
                          {formatDuration(Math.max(0, activeTrack.trimEnd - activeTrack.trimStart))})
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs text-gray-600">
                          Start ({formatDuration(activeTrack.trimStart)})
                          <input
                            type="range"
                            min={0}
                            max={Math.max(0.1, activeTrack.decoded.duration - 0.1)}
                            step={0.05}
                            value={activeTrack.trimStart}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              const nextEnd = Math.max(val + 0.1, activeTrack.trimEnd);
                              updateTrack(activeTrack.id, {
                                trimStart: val,
                                trimEnd: Math.min(activeTrack.decoded!.duration, nextEnd),
                              });
                              setPlayheadSec(val);
                            }}
                            className="mt-1 w-full accent-fuchsia-600"
                          />
                        </label>
                        <label className="block text-xs text-gray-600">
                          End ({formatDuration(activeTrack.trimEnd)})
                          <input
                            type="range"
                            min={0.1}
                            max={activeTrack.decoded.duration}
                            step={0.05}
                            value={activeTrack.trimEnd}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              const nextStart = Math.min(activeTrack.trimStart, val - 0.1);
                              updateTrack(activeTrack.id, {
                                trimStart: Math.max(0, nextStart),
                                trimEnd: val,
                              });
                            }}
                            className="mt-1 w-full accent-fuchsia-600"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Live Output Preview Metrics */}
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg border border-gray-200 bg-white p-2">
                        <p className="text-[11px] font-medium text-gray-500">Output Format</p>
                        <p className="text-xs font-bold text-gray-900">
                          {FORMAT_META[format].label}
                          {format === "mp3" || format === "webm" ? ` · ${bitrateKbps}k` : ""}
                        </p>
                      </div>
                      <div className="rounded-lg border border-gray-200 bg-white p-2">
                        <p className="text-[11px] font-medium text-gray-500">Output Length</p>
                        <p className="text-xs font-bold text-gray-900">
                          {formatDuration(
                            Math.max(0.05, activeTrack.trimEnd - activeTrack.trimStart) / speed
                          )}
                        </p>
                      </div>
                      <div className="rounded-lg border border-gray-200 bg-white p-2">
                        <p className="text-[11px] font-medium text-gray-500">Est. Size</p>
                        <p className="text-xs font-bold text-fuchsia-700">
                          ~{formatBytes(estimatedBytes)}
                        </p>
                      </div>
                    </div>
                  </>
                )}

                {/* ID3v2 Tags Editor (MP3 only) */}
                {format === "mp3" && activeTrack.decoded && (
                  <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3">
                    <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                      <Tag className="size-3.5 text-fuchsia-700" />
                      MP3 ID3v2 Metadata Tags (embedded in file)
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Track Title"
                        value={activeTrack.id3.title}
                        onChange={(e) =>
                          updateTrack(activeTrack.id, {
                            id3: { ...activeTrack.id3, title: e.target.value },
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900"
                      />
                      <input
                        type="text"
                        placeholder="Artist"
                        value={activeTrack.id3.artist}
                        onChange={(e) =>
                          updateTrack(activeTrack.id, {
                            id3: { ...activeTrack.id3, artist: e.target.value },
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900"
                      />
                      <input
                        type="text"
                        placeholder="Album"
                        value={activeTrack.id3.album}
                        onChange={(e) =>
                          updateTrack(activeTrack.id, {
                            id3: { ...activeTrack.id3, album: e.target.value },
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900"
                      />
                      <input
                        type="text"
                        placeholder="Year (e.g. 2026)"
                        value={activeTrack.id3.year}
                        onChange={(e) =>
                          updateTrack(activeTrack.id, {
                            id3: { ...activeTrack.id3, year: e.target.value },
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-900"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Track Queue & Converted Downloads */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-gray-900">
                  File Queue ({tracks.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  {doneCount >= 2 && (
                    <button
                      type="button"
                      disabled={zipBusy}
                      onClick={() => void handleDownloadZip()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {zipBusy ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Archive className="size-3.5" />
                      )}
                      Download All ZIP ({doneCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      stopPlayback();
                      for (const t of tracks) {
                        if (t.resultUrl) URL.revokeObjectURL(t.resultUrl);
                      }
                      setTracks([]);
                      setActiveId(null);
                    }}
                    className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <ul className="space-y-2.5">
                {tracks.map((track) => {
                  const isSelected = activeTrack?.id === track.id;
                  return (
                    <li
                      key={track.id}
                      onClick={() => {
                        if (activeId !== track.id) {
                          stopPlayback();
                          setActiveId(track.id);
                          setPlayheadSec(track.trimStart);
                        }
                      }}
                      className={`cursor-pointer rounded-xl border p-3 transition ${
                        isSelected
                          ? "border-fuchsia-400 bg-fuchsia-50/50"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <FileAudio className="size-4 shrink-0 text-fuchsia-700" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-gray-900 sm:text-sm">
                              {track.file.name}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {formatBytes(track.file.size)}
                              {track.result
                                ? ` → ${formatBytes(track.result.sizeBytes)} (${FORMAT_META[format].label})`
                                : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {track.status === "ready" && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void convertSingleTrack(track);
                              }}
                              className="rounded-lg bg-fuchsia-700 px-2.5 py-1 text-xs font-bold text-white hover:bg-fuchsia-800"
                            >
                              Convert
                            </button>
                          )}
                          {track.status === "converting" && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-700">
                              <Loader2 className="size-3.5 animate-spin" />
                              {track.progress}%
                            </span>
                          )}
                          {track.status === "done" && track.resultUrl && track.result && (
                            <a
                              href={track.resultUrl}
                              download={track.result.filename}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              <Download className="size-3.5" />
                              Download
                            </a>
                          )}
                          <button
                            type="button"
                            aria-label={`Remove ${track.file.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeTrack(track.id);
                            }}
                            className="rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>

                      {track.status === "converting" && (
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-fuchsia-100">
                          <div
                            className="h-full bg-fuchsia-600 transition-all"
                            style={{ width: `${track.progress}%` }}
                          />
                        </div>
                      )}

                      {track.status === "done" && track.resultUrl && (
                        <div
                          className="mt-2.5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
                          <audio controls src={track.resultUrl} className="h-8 w-full" />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Right Column: Format & Pro DSP Studio Controls */}
          <div className="space-y-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                <Sliders className="size-4 text-fuchsia-700" />
                Output Format & Quality
              </h2>

              {/* Format Cards */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(Object.keys(FORMAT_META) as OutputFormat[]).map((key) => {
                  const meta = FORMAT_META[key];
                  const active = format === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormat(key)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? "border-fuchsia-600 bg-fuchsia-50 ring-1 ring-fuchsia-600"
                          : "border-gray-200 bg-white hover:border-gray-300"
                      }`}
                    >
                      <p className="text-xs font-extrabold text-gray-900">{meta.label}</p>
                      <p className="mt-0.5 text-[10px] font-medium text-fuchsia-700">{meta.badge}</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-gray-600">{FORMAT_META[format].desc}</p>

              {/* Bitrate (MP3 & WebM) */}
              {(format === "mp3" || format === "webm") && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-gray-700">
                    Bitrate: <span className="text-fuchsia-700">{bitrateKbps} kbps</span>
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {BITRATES.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBitrateKbps(b)}
                        className={`rounded-lg border py-1.5 text-xs font-bold transition ${
                          bitrateKbps === b
                            ? "border-fuchsia-600 bg-fuchsia-700 text-white"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        {b}k
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sample Rate & Channels */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-gray-700">
                  Sample Rate
                  <select
                    value={String(sampleRate)}
                    onChange={(e) => {
                      const v = e.target.value;
                      setSampleRate(v === "original" ? "original" : (Number(v) as TargetSampleRate));
                    }}
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
                  >
                    {SAMPLE_RATES.map((sr) => (
                      <option key={String(sr.value)} value={String(sr.value)}>
                        {sr.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-gray-700">
                  Audio Channels
                  <select
                    value={channels}
                    onChange={(e) => setChannels(e.target.value as TargetChannels)}
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs font-medium text-gray-900"
                  >
                    <option value="original">Original Channels</option>
                    <option value="stereo">Stereo (2 ch)</option>
                    <option value="mono">Mono (1 ch · smaller)</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Pro DSP Studio Effects */}
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                  <Wand2 className="size-4 text-fuchsia-700" />
                  Studio Audio DSP
                </h2>
                <button
                  type="button"
                  onClick={resetEffects}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-fuchsia-700"
                >
                  <RotateCcw className="size-3" />
                  Reset
                </button>
              </div>

              <div className="mt-4 space-y-3.5">
                {/* Auto-Normalize & Reverse toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs font-semibold text-gray-800">
                    <input
                      type="checkbox"
                      checked={normalize}
                      onChange={(e) => setNormalize(e.target.checked)}
                      className="size-4 accent-fuchsia-600"
                    />
                    Auto-Normalize (-1 dB)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-xs font-semibold text-gray-800">
                    <input
                      type="checkbox"
                      checked={reverse}
                      onChange={(e) => setReverse(e.target.checked)}
                      className="size-4 accent-fuchsia-600"
                    />
                    Reverse Audio
                  </label>
                </div>

                {/* Volume */}
                <label className="block text-xs font-semibold text-gray-700">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Volume2 className="size-3.5 text-fuchsia-700" />
                      Volume / Gain
                    </span>
                    <span className="font-mono text-fuchsia-700">{volumePercent}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={300}
                    step={5}
                    value={volumePercent}
                    onChange={(e) => setVolumePercent(Number(e.target.value))}
                    className="mt-1 w-full accent-fuchsia-600"
                  />
                </label>

                {/* Speed */}
                <label className="block text-xs font-semibold text-gray-700">
                  <span className="flex items-center justify-between">
                    <span>Playback Speed</span>
                    <span className="font-mono text-fuchsia-700">{speed.toFixed(2)}x</span>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="mt-1 w-full accent-fuchsia-600"
                  />
                </label>

                {/* Fade In & Fade Out */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-semibold text-gray-700">
                    <span className="flex items-center justify-between">
                      <span>Fade In</span>
                      <span className="font-mono text-fuchsia-700">{fadeInSec}s</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={fadeInSec}
                      onChange={(e) => setFadeInSec(Number(e.target.value))}
                      className="mt-1 w-full accent-fuchsia-600"
                    />
                  </label>

                  <label className="block text-xs font-semibold text-gray-700">
                    <span className="flex items-center justify-between">
                      <span>Fade Out</span>
                      <span className="font-mono text-fuchsia-700">{fadeOutSec}s</span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={fadeOutSec}
                      onChange={(e) => setFadeOutSec(Number(e.target.value))}
                      className="mt-1 w-full accent-fuchsia-600"
                    />
                  </label>
                </div>
              </div>

              {/* Primary Action CTA */}
              <button
                type="button"
                disabled={batchBusy || readyCount === 0}
                onClick={() => void handleConvertAll()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-fuchsia-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-fuchsia-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {batchBusy ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Converting Audio...
                  </>
                ) : (
                  <>
                    <Music className="size-4" />
                    {tracks.length > 1
                      ? `Convert All ${readyCount} Files to ${FORMAT_META[format].label}`
                      : `Convert to ${FORMAT_META[format].label}`}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
