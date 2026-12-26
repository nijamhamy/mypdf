import Link from "next/link";
import { Music } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import AudioConverterClient from "./AudioConverterClient";

const id = "audio-converter";
export const metadata = toolMetadata(id);

const thCls = "border-b border-gray-200 bg-gray-50 px-3 py-2 text-left font-semibold text-gray-900";
const tdCls = "border-b border-gray-100 px-3 py-2 align-top text-gray-800";

export default function AudioConverterPage() {
  return (
    <main className="min-h-screen bg-gray-50 px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdToScript(toolJsonLd(id)) }}
      />

      <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl text-sm text-gray-700">
        <ol className="flex items-center gap-2">
          <li>
            <Link href="/" className="font-medium text-red-800 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-gray-900">
            Audio Converter &amp; Studio
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-700">
            <Music className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            Audio Converter &amp; Studio (MP3, WAV, AIFF, WebM)
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Convert MP3, WAV, M4A, AAC, OGG, FLAC, and MP4/WebM/MOV video soundtracks into MP3 (64–320 kbps),
            lossless 16/24-bit WAV, AIFF, or WebM Opus — with waveform trimming, auto-normalize, fade in/out,
            playback speed, ID3 tags, and batch ZIP export, 100% locally in your browser.
          </p>
        </header>

        <AudioConverterClient />
      </div>

      {/* Format Comparison Reference Table */}
      <section className="mx-auto mt-8 max-w-5xl rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-10">
        <h2 className="text-2xl font-bold text-gray-900">Audio output formats compared</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={thCls}>Format</th>
                <th className={thCls}>Quality &amp; Compression</th>
                <th className={thCls}>Best used for</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tdCls}><strong>MP3 (64–320 kbps)</strong></td>
                <td className={tdCls}>Lossy, small file size, supports embedded ID3v2 Title/Artist/Album tags.</td>
                <td className={tdCls}>Music libraries, podcasts, voice notes, WhatsApp/email sharing, car stereos.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>WAV (16-bit PCM)</strong></td>
                <td className={tdCls}>Uncompressed CD-quality lossless audio.</td>
                <td className={tdCls}>Video editing (Premiere, DaVinci, CapCut), YouTube voiceovers, game audio.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>WAV (24-bit PCM)</strong></td>
                <td className={tdCls}>High-dynamic-range studio mastering lossless PCM.</td>
                <td className={tdCls}>DAW mixing, music production, archival studio masters.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>AIFF (16-bit PCM)</strong></td>
                <td className={tdCls}>Uncompressed lossless PCM native to Apple ecosystems.</td>
                <td className={tdCls}>macOS, Logic Pro, GarageBand, Final Cut Pro workflows.</td>
              </tr>
              <tr>
                <td className={tdCls}><strong>WebM (Opus)</strong></td>
                <td className={tdCls}>Modern ultra-efficient web audio codec.</td>
                <td className={tdCls}>Web apps, HTML5 audio players, ultra-compact voice clips.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <ToolSeoContent
        id={id}
        steps={[
          "Drop one or more audio files (MP3, WAV, M4A, OGG, FLAC, WebM) or video files (MP4, MOV, WebM) into the studio drop zone.",
          "Preview the live waveform and optionally drag the Start/End trim sliders to cut only the section you want.",
          "Pick an output format (MP3 64–320 kbps, WAV 16/24-bit, AIFF, or WebM Opus) or click a one-click studio preset.",
          "Fine-tune sample rate, Mono/Stereo channels, Auto-Normalize (-1 dB), volume gain, fade in/out, playback speed, reverse, or MP3 ID3 tags.",
          "Click Convert (or Convert All for batch mode), audition the converted track in the built-in player, and download individually or as one ZIP.",
        ]}
      />
    </main>
  );
}
