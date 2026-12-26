import Link from "next/link";
import { Sparkles } from "lucide-react";
import { jsonLdToScript, toolJsonLd, toolMetadata } from "@/lib/seo";
import ToolSeoContent from "@/components/ToolSeoContent";
import AiPromptStudioClient from "./AiPromptStudioClient";

const id = "ai-prompt-studio";
export const metadata = toolMetadata(id);

export default function AiPromptStudioPage() {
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
            AI Prompt Studio &amp; HD Photo Enhancer
          </li>
        </ol>
      </nav>

      <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-8">
        <header className="mb-6 text-center">
          <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
            <Sparkles className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
            AI Helper, Prompt Studio &amp; Old Photo to HD Enhancer
          </h1>
          <p className="mx-auto mt-2.5 max-w-3xl leading-relaxed text-gray-600">
            Restore old or blurry photos to crisp 2×–4× HD locally in your browser, build pro image generation &amp;
            restoration prompts, and launch ready-to-use templates for Google Gemini, ChatGPT, Claude, and Midjourney.
          </p>
        </header>

        <AiPromptStudioClient />
      </div>

      <ToolSeoContent
        id={id}
        steps={[
          "To restore a blurry or faded photo immediately, open the Old Photo → HD Enhancer tab, drop your photo, pick a 1-click preset (such as Restore Old Faded Photo or Crisp 4× HD Upscale), compare with the Before/After slider, and download.",
          "To generate or restore images with Gemini, ChatGPT, or Midjourney, open the AI Image Prompt Studio tab, choose Old Photo → 4K HD or Create New AI Image, pick lighting, lens, and aspect ratio, and copy your scored master prompt.",
          "To get better answers for coding, SEO writing, resumes, viral video scripts, or studying, switch to the Gemini · ChatGPT · Claude Hub, fill in the quick fields, and launch directly into your favorite AI assistant.",
        ]}
      />
    </main>
  );
}
