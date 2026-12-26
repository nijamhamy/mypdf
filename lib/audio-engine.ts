import { Mp3Encoder } from "@breezystack/lamejs";

export type OutputFormat = "mp3" | "wav16" | "wav24" | "aiff" | "webm";
export type Mp3Bitrate = 64 | 96 | 128 | 192 | 256 | 320;
export type TargetSampleRate = "original" | 48000 | 44100 | 22050 | 16000;
export type TargetChannels = "original" | "stereo" | "mono";

export interface Id3Tags {
  title: string;
  artist: string;
  album: string;
  year: string;
}

export interface AudioConvertOptions {
  format: OutputFormat;
  bitrateKbps: Mp3Bitrate;
  sampleRate: TargetSampleRate;
  channels: TargetChannels;
  trimStart: number;
  trimEnd: number;
  volumePercent: number; // 0..300
  normalize: boolean;
  fadeInSec: number; // 0..10
  fadeOutSec: number; // 0..10
  speed: number; // 0.5..2.0
  reverse: boolean;
  id3?: Id3Tags;
}

export interface DecodedAudioInfo {
  buffer: AudioBuffer;
  duration: number;
  sampleRate: number;
  channels: number;
  peaks: number[];
}

export interface ConversionResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  outputDuration: number;
  outputSampleRate: number;
  outputChannels: number;
  sizeBytes: number;
}

export const FORMAT_META: Record<
  OutputFormat,
  { label: string; ext: string; mime: string; badge: string; desc: string }
> = {
  mp3: {
    label: "MP3",
    ext: "mp3",
    mime: "audio/mpeg",
    badge: "Universal",
    desc: "Best compatibility for music, podcasts, and sharing (64–320 kbps + ID3 tags).",
  },
  wav16: {
    label: "WAV (16-bit)",
    ext: "wav",
    mime: "audio/wav",
    badge: "CD Lossless",
    desc: "Uncompressed CD-quality PCM audio for video editors and DAWs.",
  },
  wav24: {
    label: "WAV (24-bit)",
    ext: "wav",
    mime: "audio/wav",
    badge: "Studio Master",
    desc: "High-dynamic-range 24-bit studio PCM for professional mastering.",
  },
  aiff: {
    label: "AIFF",
    ext: "aiff",
    mime: "audio/aiff",
    badge: "Apple Lossless PCM",
    desc: "Uncompressed PCM format native to macOS, Logic Pro, and Final Cut.",
  },
  webm: {
    label: "WebM (Opus)",
    ext: "webm",
    mime: "audio/webm",
    badge: "Ultra Compact",
    desc: "Modern Opus web audio with crisp quality at small file sizes.",
  },
};

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${mins}:${secs.toString().padStart(2, "0")}.${tenths}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateOutputSize(
  durationSec: number,
  format: OutputFormat,
  bitrateKbps: Mp3Bitrate,
  sampleRate: number,
  channels: number
): number {
  const dur = Math.max(0.1, durationSec);
  if (format === "mp3") {
    return Math.round((dur * bitrateKbps * 1000) / 8);
  }
  if (format === "webm") {
    return Math.round((dur * Math.min(bitrateKbps, 160) * 1000) / 8);
  }
  const bytesPerSample = format === "wav24" ? 3 : 2;
  return Math.round(dur * sampleRate * channels * bytesPerSample) + 64;
}

export function extractPeaks(buffer: AudioBuffer, bars = 220): number[] {
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
  const totalSamples = ch0.length;
  if (totalSamples === 0) return new Array(bars).fill(0.05);

  const blockSize = Math.max(1, Math.floor(totalSamples / bars));
  const peaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = Math.min(totalSamples, start + blockSize);
    const step = Math.max(1, Math.floor((end - start) / 64));
    let peak = 0;
    for (let j = start; j < end; j += step) {
      const a = Math.abs(ch0[j]);
      const b = ch1 ? Math.abs(ch1[j]) : 0;
      const v = a > b ? a : b;
      if (v > peak) peak = v;
    }
    if (peak > maxPeak) maxPeak = peak;
    peaks.push(peak);
  }

  return peaks.map((p) => Math.max(0.04, p / maxPeak));
}

export async function decodeAudioFile(file: File): Promise<DecodedAudioInfo> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("Web Audio API is not supported in this browser.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const ctx = new AudioCtx();
  try {
    const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return {
      buffer,
      duration: buffer.duration,
      sampleRate: buffer.sampleRate,
      channels: buffer.numberOfChannels,
      peaks: extractPeaks(buffer, 220),
    };
  } catch {
    throw new Error(
      `Could not decode "${file.name}". Your browser may not support this codec or the file has no audio track.`
    );
  } finally {
    await ctx.close().catch(() => {});
  }
}

export async function processAudioBuffer(
  source: AudioBuffer,
  options: AudioConvertOptions
): Promise<AudioBuffer> {
  const targetSampleRate =
    options.sampleRate === "original" ? source.sampleRate : options.sampleRate;
  const targetChannels =
    options.channels === "mono"
      ? 1
      : options.channels === "stereo"
        ? 2
        : Math.min(2, Math.max(1, source.numberOfChannels));

  const safeStart = Math.max(0, Math.min(options.trimStart, source.duration));
  const safeEnd = Math.max(
    safeStart + 0.05,
    Math.min(options.trimEnd > 0 ? options.trimEnd : source.duration, source.duration)
  );
  const clipDuration = Math.max(0.05, safeEnd - safeStart);
  const speed = Math.max(0.5, Math.min(2.0, options.speed || 1));
  const outputDuration = clipDuration / speed;
  const frameCount = Math.max(1, Math.ceil(outputDuration * targetSampleRate));

  const offline = new OfflineAudioContext(targetChannels, frameCount, targetSampleRate);

  // If reverse is requested, clone the trimmed slice reversed first
  let playbackBuffer = source;
  let offsetSec = safeStart;
  if (options.reverse) {
    const startSample = Math.floor(safeStart * source.sampleRate);
    const endSample = Math.min(source.length, Math.ceil(safeEnd * source.sampleRate));
    const sliceLen = Math.max(1, endSample - startSample);
    const revBuffer = offline.createBuffer(source.numberOfChannels, sliceLen, source.sampleRate);
    for (let ch = 0; ch < source.numberOfChannels; ch++) {
      const src = source.getChannelData(ch);
      const dst = revBuffer.getChannelData(ch);
      for (let i = 0; i < sliceLen; i++) {
        dst[i] = src[endSample - 1 - i] ?? 0;
      }
    }
    playbackBuffer = revBuffer;
    offsetSec = 0;
  }

  const srcNode = offline.createBufferSource();
  srcNode.buffer = playbackBuffer;
  srcNode.playbackRate.value = speed;

  const gainNode = offline.createGain();
  gainNode.gain.value = Math.max(0, Math.min(3, options.volumePercent / 100));

  srcNode.connect(gainNode);
  gainNode.connect(offline.destination);
  srcNode.start(0, offsetSec, clipDuration);

  const rendered = await offline.startRendering();

  // Apply Auto-Normalize (-1 dB = 0.89125)
  if (options.normalize) {
    let peak = 0;
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const a = Math.abs(data[i]);
        if (a > peak) peak = a;
      }
    }
    if (peak > 0.0001) {
      const scale = 0.89125 / peak;
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.max(-1, Math.min(1, data[i] * scale));
        }
      }
    }
  } else if (options.volumePercent > 100) {
    // Soft-clamp to prevent harsh digital wrap-around
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        if (data[i] > 1) data[i] = 1;
        else if (data[i] < -1) data[i] = -1;
      }
    }
  }

  // Apply Fade In & Fade Out
  const fadeInSamples = Math.min(
    rendered.length,
    Math.floor(Math.max(0, options.fadeInSec) * rendered.sampleRate)
  );
  const fadeOutSamples = Math.min(
    rendered.length,
    Math.floor(Math.max(0, options.fadeOutSec) * rendered.sampleRate)
  );

  if (fadeInSamples > 0 || fadeOutSamples > 0) {
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < fadeInSamples; i++) {
        data[i] *= i / fadeInSamples;
      }
      const startOut = rendered.length - fadeOutSamples;
      for (let i = 0; i < fadeOutSamples; i++) {
        data[startOut + i] *= 1 - i / fadeOutSamples;
      }
    }
  }

  return rendered;
}

function buildId3v2Tag(tags?: Id3Tags): Uint8Array {
  if (!tags) return new Uint8Array(0);
  const encoder = new TextEncoder();
  const entries: Array<[string, string]> = [
    ["TIT2", tags.title.trim()],
    ["TPE1", tags.artist.trim()],
    ["TALB", tags.album.trim()],
    ["TYER", tags.year.trim()],
  ].filter(([, v]) => v.length > 0) as Array<[string, string]>;

  if (entries.length === 0) return new Uint8Array(0);

  const frames: Uint8Array[] = [];
  let totalFramesSize = 0;

  for (const [frameId, value] of entries) {
    const textBytes = encoder.encode(value);
    // 1 byte encoding (0x03 = UTF-8) + textBytes
    const payloadSize = 1 + textBytes.length;
    const frame = new Uint8Array(10 + payloadSize);
    for (let i = 0; i < 4; i++) frame[i] = frameId.charCodeAt(i);
    // Frame size (4 bytes big-endian for ID3v2.3)
    frame[4] = (payloadSize >>> 24) & 0xff;
    frame[5] = (payloadSize >>> 16) & 0xff;
    frame[6] = (payloadSize >>> 8) & 0xff;
    frame[7] = payloadSize & 0xff;
    // Flags = 0, 0
    frame[10] = 0x03; // UTF-8
    frame.set(textBytes, 11);
    frames.push(frame);
    totalFramesSize += frame.length;
  }

  const header = new Uint8Array(10 + totalFramesSize);
  header[0] = 0x49; // 'I'
  header[1] = 0x44; // 'D'
  header[2] = 0x33; // '3'
  header[3] = 0x03; // v2.3
  header[4] = 0x00;
  header[5] = 0x00;
  // Syncsafe integer for tag size
  header[6] = (totalFramesSize >>> 21) & 0x7f;
  header[7] = (totalFramesSize >>> 14) & 0x7f;
  header[8] = (totalFramesSize >>> 7) & 0x7f;
  header[9] = totalFramesSize & 0x7f;

  let offset = 10;
  for (const frame of frames) {
    header.set(frame, offset);
    offset += frame.length;
  }
  return header;
}

function floatToInt16(floatData: Float32Array): Int16Array {
  const out = new Int16Array(floatData.length);
  for (let i = 0; i < floatData.length; i++) {
    const s = Math.max(-1, Math.min(1, floatData[i]));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

async function encodeMp3(
  buffer: AudioBuffer,
  bitrateKbps: Mp3Bitrate,
  id3?: Id3Tags,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const channels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const encoder = new Mp3Encoder(channels, buffer.sampleRate, bitrateKbps);
  const left = floatToInt16(buffer.getChannelData(0));
  const right = channels === 2 ? floatToInt16(buffer.getChannelData(1)) : undefined;

  const chunks: Uint8Array[] = [];
  const id3Header = buildId3v2Tag(id3);
  if (id3Header.length > 0) chunks.push(id3Header);

  const blockSize = 1152;
  const total = left.length;
  let lastYield = performance.now();

  for (let i = 0; i < total; i += blockSize) {
    const leftChunk = left.subarray(i, i + blockSize);
    const mp3buf =
      channels === 2 && right
        ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
        : encoder.encodeBuffer(leftChunk);
    if (mp3buf.length > 0) {
      chunks.push(new Uint8Array(mp3buf));
    }
    if (performance.now() - lastYield > 25) {
      onProgress?.(Math.min(95, Math.round((i / total) * 95)));
      await new Promise((r) => setTimeout(r, 0));
      lastYield = performance.now();
    }
  }

  const end = encoder.flush();
  if (end.length > 0) chunks.push(new Uint8Array(end));
  onProgress?.(100);

  return new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
}

function encodeWav(buffer: AudioBuffer, bitDepth: 16 | 24): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const channelData = Array.from({ length: numChannels }, (_, ch) => buffer.getChannelData(ch));
  let offset = 44;

  if (bitDepth === 16) {
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const s = Math.max(-1, Math.min(1, channelData[ch][i]));
        view.setInt16(offset, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), true);
        offset += 2;
      }
    }
  } else {
    for (let i = 0; i < buffer.length; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const s = Math.max(-1, Math.min(1, channelData[ch][i]));
        const intVal = s < 0 ? Math.round(s * 0x800000) : Math.round(s * 0x7fffff);
        view.setUint8(offset, intVal & 0xff);
        view.setUint8(offset + 1, (intVal >> 8) & 0xff);
        view.setUint8(offset + 2, (intVal >> 16) & 0xff);
        offset += 3;
      }
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

function writeIeee80Extended(view: DataView, offset: number, value: number) {
  // Encodes positive integer sample rates (e.g. 16000..96000) as 80-bit IEEE 754 extended float
  if (value <= 0) {
    for (let i = 0; i < 10; i++) view.setUint8(offset + i, 0);
    return;
  }
  const exp = Math.floor(Math.log2(value));
  const biasedExp = exp + 16383;
  const mantissa = Math.round(value * Math.pow(2, 31 - exp)) >>> 0;
  view.setUint16(offset, biasedExp, false);
  view.setUint32(offset + 2, mantissa, false);
  view.setUint32(offset + 6, 0, false);
}

function encodeAiff(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const numFrames = buffer.length;
  const sampleSize = 16;
  const bytesPerSample = 2;
  const soundDataSize = numFrames * numChannels * bytesPerSample;
  const ssndChunkSize = 8 + soundDataSize;
  const formSize = 4 + (8 + 18) + (8 + ssndChunkSize);

  const arrayBuffer = new ArrayBuffer(8 + formSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "FORM");
  view.setUint32(4, formSize, false);
  writeStr(8, "AIFF");

  // COMM chunk
  writeStr(12, "COMM");
  view.setUint32(16, 18, false);
  view.setUint16(20, numChannels, false);
  view.setUint32(22, numFrames, false);
  view.setUint16(26, sampleSize, false);
  writeIeee80Extended(view, 28, buffer.sampleRate);

  // SSND chunk
  writeStr(38, "SSND");
  view.setUint32(42, ssndChunkSize, false);
  view.setUint32(46, 0, false); // offset
  view.setUint32(50, 0, false); // blockSize

  const channelData = Array.from({ length: numChannels }, (_, ch) => buffer.getChannelData(ch));
  let pos = 54;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channelData[ch][i]));
      view.setInt16(pos, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff), false);
      pos += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/aiff" });
}

async function encodeWebmOpus(
  buffer: AudioBuffer,
  bitrateKbps: Mp3Bitrate,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("WebM Opus export is not supported in this browser. Choose MP3, WAV, or AIFF instead.");
  }
  const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : MediaRecorder.isTypeSupported("audio/webm")
      ? "audio/webm"
      : "";
  if (!mimeType) {
    throw new Error("WebM Opus recording is unavailable in this browser. Choose MP3, WAV, or AIFF instead.");
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate: buffer.sampleRate });
  const dest = ctx.createMediaStreamDestination();
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(dest);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(dest.stream, {
    mimeType,
    audioBitsPerSecond: bitrateKbps * 1000,
  });

  const startedAt = performance.now();
  const totalMs = Math.max(100, buffer.duration * 1000);
  const progressTimer = window.setInterval(() => {
    const pct = Math.min(95, Math.round(((performance.now() - startedAt) / totalMs) * 95));
    onProgress?.(pct);
  }, 150);

  return new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => {
      window.clearInterval(progressTimer);
      ctx.close().catch(() => {});
      reject(new Error("WebM Opus encoding failed."));
    };
    recorder.onstop = () => {
      window.clearInterval(progressTimer);
      ctx.close().catch(() => {});
      onProgress?.(100);
      resolve(new Blob(chunks, { type: "audio/webm" }));
    };

    src.onended = () => {
      if (recorder.state !== "inactive") recorder.stop();
    };

    recorder.start();
    src.start(0);
  });
}

export function buildOutputFilename(originalName: string, format: OutputFormat): string {
  const base = originalName.replace(/\.[^/.]+$/, "").trim() || "converted-audio";
  return `${base}.${FORMAT_META[format].ext}`;
}

export async function convertAudioBuffer(
  source: AudioBuffer,
  originalName: string,
  options: AudioConvertOptions,
  onProgress?: (pct: number) => void
): Promise<ConversionResult> {
  onProgress?.(5);
  const processed = await processAudioBuffer(source, options);
  onProgress?.(20);

  let blob: Blob;
  if (options.format === "mp3") {
    blob = await encodeMp3(processed, options.bitrateKbps, options.id3, (p) =>
      onProgress?.(20 + Math.round(p * 0.8))
    );
  } else if (options.format === "wav16") {
    blob = encodeWav(processed, 16);
    onProgress?.(100);
  } else if (options.format === "wav24") {
    blob = encodeWav(processed, 24);
    onProgress?.(100);
  } else if (options.format === "aiff") {
    blob = encodeAiff(processed);
    onProgress?.(100);
  } else {
    blob = await encodeWebmOpus(processed, options.bitrateKbps, (p) =>
      onProgress?.(20 + Math.round(p * 0.8))
    );
  }

  return {
    blob,
    filename: buildOutputFilename(originalName, options.format),
    mimeType: FORMAT_META[options.format].mime,
    outputDuration: processed.duration,
    outputSampleRate: processed.sampleRate,
    outputChannels: processed.numberOfChannels,
    sizeBytes: blob.size,
  };
}
