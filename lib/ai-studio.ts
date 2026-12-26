export type PromptCategory =
  | "old-photo-hd"
  | "image-gen"
  | "writing-seo"
  | "coding"
  | "career-study";

export interface PromptTemplate {
  id: string;
  title: string;
  category: PromptCategory;
  bestFor: Array<"Gemini" | "ChatGPT" | "Claude" | "Midjourney">;
  summary: string;
  fields: Array<{ key: string; label: string; placeholder: string; defaultValue: string }>;
  template: string;
}

export const PROMPT_CATEGORIES: Array<{ id: PromptCategory | "all"; label: string }> = [
  { id: "all", label: "All Prompts" },
  { id: "old-photo-hd", label: "Old Photo → HD" },
  { id: "image-gen", label: "AI Image Gen" },
  { id: "writing-seo", label: "Writing & Viral" },
  { id: "coding", label: "Coding & Dev" },
  { id: "career-study", label: "Career & Study" },
];

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "restore-old-photo-4k",
    title: "Restore Old / Blurry Photo to 4K HD",
    category: "old-photo-hd",
    bestFor: ["Gemini", "ChatGPT"],
    summary: "Repair scratches, noise, and blur while strictly preserving the real person's facial identity.",
    fields: [
      { key: "subject", label: "Photo Subject", placeholder: "e.g., vintage family portrait from 1985", defaultValue: "vintage family portrait" },
      { key: "damage", label: "Issues to Fix", placeholder: "e.g., faded colors, creases, motion blur", defaultValue: "faded colors, dust spots, scratches, and low-resolution blur" },
      { key: "style", label: "Target Finish", placeholder: "e.g., natural DSLR studio look", defaultValue: "natural DSLR photography with realistic skin texture" },
    ],
    template: `Restore and upscale the uploaded {{subject}} into crystal-clear 4K HD quality.

Strict Restoration Rules:
1. Preserve 100% of each person's exact facial identity, eye shape, nose, expression, and hairstyle—do NOT alter or beautify their face into a different person.
2. Repair {{damage}} cleanly and naturally.
3. Enhance fine details in eyes, hair strands, fabric weave, and background depth with {{style}}.
4. Balance white balance, dynamic range, and natural skin tones without plastic smoothing or over-saturation.
5. Keep the original composition, pose, and clothing faithful to the source photograph.`,
  },
  {
    id: "colorize-bw-photo",
    title: "Colorize Black & White Photo Realistically",
    category: "old-photo-hd",
    bestFor: ["Gemini", "ChatGPT"],
    summary: "Turn historical or vintage B&W photos into authentic, true-to-era full-color HD images.",
    fields: [
      { key: "era", label: "Time Period / Decade", placeholder: "e.g., 1960s Sri Lanka / 1950s Europe", defaultValue: "1970s" },
      { key: "colors", label: "Known Colors (Optional)", placeholder: "e.g., dark blue saree, wooden chair", defaultValue: "natural period-accurate clothing and warm daylight tones" },
    ],
    template: `Colorize and restore this black-and-white photograph from the {{era}} into lifelike 4K HD color.

Instructions:
- Apply historically accurate, subtle colors using {{colors}}.
- Keep facial identity, expressions, and original film composition 100% unchanged.
- Remove film grain artifacts, dust specks, and scratches while keeping natural skin pores and fabric texture.
- Avoid neon oversaturation or artificial HDR halo effects; aim for authentic Kodak Portra film color science.`,
  },
  {
    id: "passport-studio-upgrade",
    title: "Turn Casual Phone Selfie into Studio Portrait",
    category: "old-photo-hd",
    bestFor: ["Gemini", "ChatGPT"],
    summary: "Upgrade a casual photo into a crisp LinkedIn / corporate headshot with studio lighting.",
    fields: [
      { key: "outfit", label: "Attire", placeholder: "e.g., navy tailored blazer and crisp white shirt", defaultValue: "tailored charcoal blazer over a crisp white shirt" },
      { key: "bg", label: "Background", placeholder: "e.g., soft neutral gray studio backdrop", defaultValue: "clean, softly blurred neutral gray studio backdrop" },
    ],
    template: `Transform the uploaded photo into an ultra-sharp, executive studio headshot in 4K quality.

Requirements:
- Keep the person's exact facial structure, skin tone, hair, and natural expression 100% identical.
- Dress the subject in a {{outfit}}.
- Place them against a {{bg}} with soft three-point studio key lighting and gentle rim light.
- Shot on 85mm f/1.8 lens, natural skin texture, crisp focus on eyes, realistic shadows, zero AI plastic gloss.`,
  },
  {
    id: "cinematic-ai-scene",
    title: "Cinematic 8K Photorealistic Scene Generator",
    category: "image-gen",
    bestFor: ["Gemini", "ChatGPT", "Midjourney"],
    summary: "Generate magazine-grade photorealistic scenes with exact camera, lens, and lighting cues.",
    fields: [
      { key: "scene", label: "Main Scene", placeholder: "e.g., futuristic Tokyo rain street at dusk", defaultValue: "a serene mountain lake cabin at golden hour with mist rising over the water" },
      { key: "mood", label: "Mood & Lighting", placeholder: "e.g., warm golden volumetric light", defaultValue: "warm golden-hour volumetric sunlight with soft reflections" },
      { key: "ratio", label: "Aspect Ratio", placeholder: "16:9 / 9:16 / 1:1", defaultValue: "16:9" },
    ],
    template: `Create an ultra-detailed photorealistic photograph of {{scene}}.

Visual Direction:
- Lighting & Mood: {{mood}}.
- Camera & Optics: Shot on full-frame mirrorless camera, 35mm f/1.4 prime lens, crisp foreground detail, natural bokeh, rich dynamic range, authentic film grain.
- Color Grading: Balanced cinematic color palette with deep shadows and clean highlights.
- Composition: Rule of thirds, aspect ratio {{ratio}}, zero text, zero watermarks, zero distorted geometry.`,
  },
  {
    id: "viral-youtube-thumbnail",
    title: "High-CTR YouTube Thumbnail Concept & Image",
    category: "image-gen",
    bestFor: ["ChatGPT", "Gemini", "Midjourney"],
    summary: "Design scroll-stopping 16:9 YouTube thumbnails with clean focal contrast and space for bold text.",
    fields: [
      { key: "topic", label: "Video Topic", placeholder: "e.g., 5 Free AI Tools That Save 10 Hours", defaultValue: "5 Free AI Tools That Replace Paid Software" },
      { key: "emotion", label: "Focal Subject / Emotion", placeholder: "e.g., amazed developer pointing at glowing screen", defaultValue: "excited creator looking at a glowing futuristic laptop screen" },
    ],
    template: `Design a high-CTR 16:9 YouTube thumbnail image for a video titled "{{topic}}".

Composition Rules:
- Focal Subject: {{emotion}}, positioned on the right third with dramatic rim lighting so the subject pops off the background.
- Leave clean, uncluttered dark-gradient negative space on the left third for 2–3 bold headline words.
- High contrast complementary colors (electric cyan and warm orange highlights), sharp studio focus, clean depth of field, zero tiny unreadable text.`,
  },
  {
    id: "ecommerce-product-shot",
    title: "Luxury E-Commerce Product Photography",
    category: "image-gen",
    bestFor: ["Gemini", "ChatGPT", "Midjourney"],
    summary: "Create commercial-grade product photos for Amazon, Shopify, or social media ads.",
    fields: [
      { key: "product", label: "Product Description", placeholder: "e.g., matte black insulated coffee tumbler", defaultValue: "minimalist matte-black glass perfume bottle with gold cap" },
      { key: "surface", label: "Surface & Props", placeholder: "e.g., wet dark slate stone with water droplets", defaultValue: "textured travertine stone plinth with subtle botanical shadows" },
    ],
    template: `Commercial studio product photograph of {{product}}, resting on {{surface}}.

Technical Setup:
- Soft diffused top-down key light with crisp specular highlights along the product edges.
- Macro 100mm f/2.8 lens, razor-sharp product branding/details, creamy background bokeh.
- Clean luxury editorial aesthetic suitable for hero banners, 4K clarity, no cluttered props, no distorted labels.`,
  },
  {
    id: "seo-blog-architect",
    title: "World-Class SEO Article & Outline Writer",
    category: "writing-seo",
    bestFor: ["Claude", "ChatGPT", "Gemini"],
    summary: "Write human-sounding, deeply structured, Google-helpful articles without generic AI fluff.",
    fields: [
      { key: "keyword", label: "Target Keyword / Topic", placeholder: "e.g., how to compress PDF without losing quality", defaultValue: "how to restore old blurry photos to HD for free" },
      { key: "audience", label: "Target Audience", placeholder: "e.g., global beginners and freelancers", defaultValue: "everyday users and creators worldwide" },
      { key: "tone", label: "Writing Tone", placeholder: "e.g., practical, concise, authoritative", defaultValue: "clear, practical, conversational, and authoritative" },
    ],
    template: `Act as a senior editorial writer and SEO strategist. Write a comprehensive, genuinely helpful article about "{{keyword}}" for {{audience}}.

Strict Quality Rules:
- Tone: {{tone}}. Avoid robotic AI clichés ("In today's fast-paced digital world", "delve into", "unlock the power").
- Structure: Compelling H1, concise hook intro answering the core question in 2 sentences, scannable H2/H3 sections, a Markdown comparison table, step-by-step numbered instructions, real-world tips, and a 5-question FAQ.
- End with a short actionable checklist the reader can follow immediately.`,
  },
  {
    id: "viral-shorts-script",
    title: "30-Second Viral YouTube Shorts / Reels Script",
    category: "writing-seo",
    bestFor: ["ChatGPT", "Claude", "Gemini"],
    summary: "Generate a retention-engineered short video script with 2-second hook, visual cues, and CTA.",
    fields: [
      { key: "topic", label: "Video Idea", placeholder: "e.g., Free browser tool to convert MP4 to MP3", defaultValue: "How to turn a blurry 1990s photo into 4K HD for free" },
      { key: "lang", label: "Language", placeholder: "e.g., English / Tamil + English", defaultValue: "English" },
    ],
    template: `Write a high-retention 30-second YouTube Shorts / Instagram Reels script in {{lang}} about: "{{topic}}".

Format as a 3-column table: [Timestamp] | [Spoken Line] | [On-Screen Visual / Cut].
- 0:00–0:03: Scroll-stopping pattern-interrupt hook (show the dramatic before/after result immediately).
- 0:03–0:24: Fast, crystal-clear 3-step demo with zero filler words.
- 0:24–0:30: Natural loop ending + save/share CTA.
Also include 3 clickable title options and 5 relevant hashtags.`,
  },
  {
    id: "senior-code-debugger",
    title: "Senior Engineer Bug Fixer & Code Reviewer",
    category: "coding",
    bestFor: ["Claude", "ChatGPT", "Gemini"],
    summary: "Get exact root-cause diagnosis, minimal clean fixes, and edge-case tests for any codebase.",
    fields: [
      { key: "stack", label: "Tech Stack", placeholder: "e.g., Next.js 16, TypeScript, Tailwind CSS", defaultValue: "Next.js, TypeScript, React" },
      { key: "issue", label: "Bug or Goal", placeholder: "e.g., hydration mismatch on date formatting", defaultValue: "explain the root cause and fix the pasted error cleanly" },
    ],
    template: `Act as a principal {{stack}} engineer. I need help to {{issue}}.

Please respond with:
1. Root Cause: Explain *why* this happens in 2–3 clear bullet points.
2. Clean Fix: Provide the exact minimal code diff/replacement with strict TypeScript types and zero deprecated APIs.
3. Edge Cases & Verification: List 3 edge cases to test so the bug never regresses.

Here is my code / error log:
[PASTE CODE OR ERROR HERE]`,
  },
  {
    id: "ats-resume-bullet-upgrade",
    title: "ATS Resume Bullet Point & Impact Upgrader",
    category: "career-study",
    bestFor: ["Claude", "ChatGPT", "Gemini"],
    summary: "Rewrite weak job duties into quantified, recruiter-ready XYZ achievement bullets.",
    fields: [
      { key: "role", label: "Target Job Title", placeholder: "e.g., Full-Stack Software Engineer", defaultValue: "Full-Stack Developer" },
      { key: "duties", label: "Your Current Experience", placeholder: "e.g., built web apps and fixed API bugs", defaultValue: "built responsive websites, improved page speed, and managed client deployments" },
    ],
    template: `Act as an executive tech recruiter and ATS resume specialist for a {{role}} role.

Rewrite my raw experience below into 5 high-impact resume bullet points using the Google XYZ formula ("Accomplished [X] as measured by [Y], by doing [Z]"):
- Start every bullet with a strong action verb.
- Naturally weave in high-value ATS keywords for {{role}}.
- Keep each bullet under 22 words and suggest realistic metric placeholders like [X%] where I should insert my exact numbers.

Raw experience: {{duties}}`,
  },
  {
    id: "deep-concept-tutor",
    title: "Feynman Technique Fast Learning Tutor",
    category: "career-study",
    bestFor: ["Gemini", "Claude", "ChatGPT"],
    summary: "Master any complex technical, medical, finance, or exam topic in 5 minutes with analogies + quiz.",
    fields: [
      { key: "topic", label: "Topic to Master", placeholder: "e.g., How WebAssembly works / Options Trading", defaultValue: "How Transformer AI models work" },
      { key: "level", label: "Current Level", placeholder: "Beginner / Intermediate / Exam Prep", defaultValue: "Beginner" },
    ],
    template: `Teach me "{{topic}}" at a {{level}} level using the Feynman Technique:
1. Plain-English Explanation: Explain it in 4 simple sentences with zero jargon.
2. Real-World Analogy: Give one unforgettable everyday analogy.
3. Visual Mental Model: Draw a clean ASCII flow diagram showing how the parts connect.
4. Common Misconceptions: List 2 mistakes beginners always make.
5. Quick 3-Question Mini-Quiz (hide answers at the bottom so I can test myself first).`,
  },
];

export interface ImagePromptBuilderState {
  preset: string;
  subject: string;
  style: string;
  lighting: string;
  camera: string;
  aspectRatio: string;
  qualityBoost: boolean;
  preserveFace: boolean;
  negativePrompt: string;
}

export function composeImagePrompt(state: ImagePromptBuilderState): string {
  const parts: string[] = [];
  const subj = state.subject.trim() || "a vintage portrait photograph";

  if (state.preset === "old-to-hd") {
    parts.push(`Restore and upscale ${subj} to crystal-clear 4K HD quality, repairing scratches, blur, dust, and faded contrast.`);
  } else {
    parts.push(`Create a ${state.style.toLowerCase()} image of ${subj}.`);
  }

  if (state.lighting && state.lighting !== "Auto") {
    parts.push(`Lighting: ${state.lighting}.`);
  }
  if (state.camera && state.camera !== "Auto") {
    parts.push(`Camera & Optics: ${state.camera}.`);
  }
  if (state.preserveFace) {
    parts.push("Strictly preserve 100% of the subject's original facial identity, eyes, expression, and natural skin texture.");
  }
  if (state.qualityBoost) {
    parts.push("Ultra-sharp micro-detail, balanced dynamic range, lifelike textures, clean color grading, zero artificial plastic smoothing.");
  }
  if (state.aspectRatio) {
    parts.push(`Aspect ratio: ${state.aspectRatio}.`);
  }
  if (state.negativePrompt.trim()) {
    parts.push(`Avoid: ${state.negativePrompt.trim()}.`);
  }
  return parts.join(" ");
}

export function scorePromptQuality(prompt: string): {
  score: number;
  label: string;
  checks: Array<{ label: string; passed: boolean }>;
} {
  const trimmed = prompt.trim();
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const checks = [
    { label: "Clear length (25+ words)", passed: words >= 25 },
    { label: "Specific style / role / context", passed: /\b(act as|restore|style|lighting|cinematic|studio|portrait|engineer|writer|photorealistic|4k|hd)\b/i.test(trimmed) },
    { label: "Structured constraints or steps", passed: /(\n|1\.|- |rules|avoid|requirements|aspect ratio)/i.test(trimmed) },
    { label: "Quality / fidelity details", passed: /\b(detail|texture|sharp|natural|exact|preserve|clear|concise|format)\b/i.test(trimmed) },
  ];
  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.min(100, Math.round((passedCount / checks.length) * 85 + Math.min(15, words / 4)));
  const label = score >= 85 ? "Pro Master Prompt" : score >= 60 ? "Strong Prompt" : "Needs More Detail";
  return { score, label, checks };
}

export interface PhotoEnhanceSettings {
  scale: 1 | 2 | 3 | 4;
  sharpness: number; // 0..100
  contrast: number; // -50..80
  brightness: number; // -50..50
  saturation: number; // -100..100
  warmth: number; // -50..50 (negative cools/de-yellows old photos)
  autoLevels: boolean;
  denoise: number; // 0..100
  grayscale: boolean;
}

export const DEFAULT_ENHANCE_SETTINGS: PhotoEnhanceSettings = {
  scale: 2,
  sharpness: 45,
  contrast: 15,
  brightness: 4,
  saturation: 12,
  warmth: 0,
  autoLevels: true,
  denoise: 15,
  grayscale: false,
};

export const PHOTO_ENHANCE_PRESETS: Array<{
  id: string;
  label: string;
  settings: PhotoEnhanceSettings;
}> = [
  {
    id: "old-restore",
    label: "Restore Old Faded Photo",
    settings: {
      scale: 2,
      sharpness: 55,
      contrast: 22,
      brightness: 6,
      saturation: 18,
      warmth: -14,
      autoLevels: true,
      denoise: 30,
      grayscale: false,
    },
  },
  {
    id: "hd-upscale",
    label: "Crisp 4× HD Upscale",
    settings: {
      scale: 4,
      sharpness: 65,
      contrast: 12,
      brightness: 2,
      saturation: 10,
      warmth: 0,
      autoLevels: false,
      denoise: 15,
      grayscale: false,
    },
  },
  {
    id: "vivid-color",
    label: "Vivid Color Pop",
    settings: {
      scale: 2,
      sharpness: 40,
      contrast: 18,
      brightness: 4,
      saturation: 38,
      warmth: 6,
      autoLevels: true,
      denoise: 10,
      grayscale: false,
    },
  },
  {
    id: "de-yellow",
    label: "De-Yellow & Clean Scan",
    settings: {
      scale: 2,
      sharpness: 50,
      contrast: 24,
      brightness: 8,
      saturation: 8,
      warmth: -28,
      autoLevels: true,
      denoise: 25,
      grayscale: false,
    },
  },
  {
    id: "classic-bw",
    label: "Classic HD B&W",
    settings: {
      scale: 2,
      sharpness: 60,
      contrast: 30,
      brightness: 4,
      saturation: 0,
      warmth: 0,
      autoLevels: true,
      denoise: 20,
      grayscale: true,
    },
  },
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Pure browser-side HD photo upscaler & restoration pipeline:
 * 1. Stepped high-quality Canvas upscaling (capped at 4096px max edge for memory safety)
 * 2. Optional light spatial denoise (3x3 weighted box blend)
 * 3. Optional Auto-Levels histogram stretch (1%–99% clip to remove vintage haze)
 * 4. Contrast, Brightness, Warmth/De-Yellow, Saturation, and optional Grayscale
 * 5. Unsharp Mask edge sharpening for crisp HD detail
 */
export function renderEnhancedPhoto(
  img: HTMLImageElement,
  settings: PhotoEnhanceSettings
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const maxDim = 4096;
  let targetW = Math.round(img.naturalWidth * settings.scale);
  let targetH = Math.round(img.naturalHeight * settings.scale);
  if (Math.max(targetW, targetH) > maxDim) {
    const ratio = maxDim / Math.max(targetW, targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  // Stepped upscaling for cleaner edges than single-pass large stretch
  let currentCanvas = document.createElement("canvas");
  currentCanvas.width = img.naturalWidth;
  currentCanvas.height = img.naturalHeight;
  const initCtx = currentCanvas.getContext("2d");
  if (!initCtx) return { canvas: currentCanvas, width: img.naturalWidth, height: img.naturalHeight };
  initCtx.imageSmoothingEnabled = true;
  initCtx.imageSmoothingQuality = "high";
  initCtx.drawImage(img, 0, 0);

  while (currentCanvas.width * 1.6 < targetW || currentCanvas.height * 1.6 < targetH) {
    const nextW = Math.min(targetW, Math.round(currentCanvas.width * 1.6));
    const nextH = Math.min(targetH, Math.round(currentCanvas.height * 1.6));
    const stepCanvas = document.createElement("canvas");
    stepCanvas.width = nextW;
    stepCanvas.height = nextH;
    const stepCtx = stepCanvas.getContext("2d")!;
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = "high";
    stepCtx.drawImage(currentCanvas, 0, 0, nextW, nextH);
    currentCanvas = stepCanvas;
  }

  if (currentCanvas.width !== targetW || currentCanvas.height !== targetH) {
    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = targetW;
    finalCanvas.height = targetH;
    const finalCtx = finalCanvas.getContext("2d")!;
    finalCtx.imageSmoothingEnabled = true;
    finalCtx.imageSmoothingQuality = "high";
    finalCtx.drawImage(currentCanvas, 0, 0, targetW, targetH);
    currentCanvas = finalCanvas;
  }

  const ctx = currentCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { canvas: currentCanvas, width: targetW, height: targetH };

  const imageData = ctx.getImageData(0, 0, targetW, targetH);
  const data = imageData.data;
  const len = data.length;

  // 1) Optional mild denoise (edge-preserving blend with 4-neighbors)
  if (settings.denoise > 0) {
    const blend = (settings.denoise / 100) * 0.45;
    const src = new Uint8ClampedArray(data);
    const rowStride = targetW * 4;
    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const idx = y * rowStride + x * 4;
        for (let c = 0; c < 3; c++) {
          const center = src[idx + c];
          const avg =
            (src[idx - 4 + c] + src[idx + 4 + c] + src[idx - rowStride + c] + src[idx + rowStride + c]) *
            0.25;
          // Preserve strong edges while smoothing flat grain
          if (Math.abs(center - avg) < 28) {
            data[idx + c] = clamp255(center * (1 - blend) + avg * blend);
          }
        }
      }
    }
  }

  // 2) Optional Auto-Levels (per-channel 1%..99% histogram stretch)
  if (settings.autoLevels) {
    const histR = new Uint32Array(256);
    const histG = new Uint32Array(256);
    const histB = new Uint32Array(256);
    const totalPixels = targetW * targetH;
    const sampleStep = Math.max(1, Math.floor(totalPixels / 250000));
    let sampled = 0;
    for (let p = 0; p < totalPixels; p += sampleStep) {
      const idx = p * 4;
      histR[data[idx]]++;
      histG[data[idx + 1]]++;
      histB[data[idx + 2]]++;
      sampled++;
    }
    const findBounds = (hist: Uint32Array) => {
      const lowTarget = sampled * 0.01;
      const highTarget = sampled * 0.99;
      let acc = 0;
      let low = 0;
      let high = 255;
      for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (acc >= lowTarget) {
          low = i;
          break;
        }
      }
      acc = 0;
      for (let i = 0; i < 256; i++) {
        acc += hist[i];
        if (acc >= highTarget) {
          high = i;
          break;
        }
      }
      return [low, Math.max(low + 10, high)] as const;
    };

    const [rLo, rHi] = findBounds(histR);
    const [gLo, gHi] = findBounds(histG);
    const [bLo, bHi] = findBounds(histB);
    const rScale = 255 / (rHi - rLo);
    const gScale = 255 / (gHi - gLo);
    const bScale = 255 / (bHi - bLo);

    for (let i = 0; i < len; i += 4) {
      data[i] = clamp255((data[i] - rLo) * rScale);
      data[i + 1] = clamp255((data[i + 1] - gLo) * gScale);
      data[i + 2] = clamp255((data[i + 2] - bLo) * bScale);
    }
  }

  // 3) Tone & Color pass
  const contrastFactor = (259 * (settings.contrast * 2.2 + 255)) / (255 * (259 - settings.contrast * 2.2));
  const brightShift = settings.brightness * 2.1;
  const satFactor = 1 + settings.saturation / 100;
  const warmShift = settings.warmth * 0.7;

  for (let i = 0; i < len; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Warmth / De-Yellow
    r = clamp255(r + warmShift);
    b = clamp255(b - warmShift * 1.1);

    // Brightness + Contrast
    r = clamp255(contrastFactor * (r + brightShift - 128) + 128);
    g = clamp255(contrastFactor * (g + brightShift - 128) + 128);
    b = clamp255(contrastFactor * (b + brightShift - 128) + 128);

    // Saturation or Grayscale
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    if (settings.grayscale) {
      data[i] = data[i + 1] = data[i + 2] = clamp255(luma);
    } else if (settings.saturation !== 0) {
      data[i] = clamp255(luma + (r - luma) * satFactor);
      data[i + 1] = clamp255(luma + (g - luma) * satFactor);
      data[i + 2] = clamp255(luma + (b - luma) * satFactor);
    } else {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  }

  // 4) Unsharp Mask sharpening pass
  if (settings.sharpness > 0) {
    const amount = (settings.sharpness / 100) * 1.35;
    const src = new Uint8ClampedArray(data);
    const rowStride = targetW * 4;
    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const idx = y * rowStride + x * 4;
        for (let c = 0; c < 3; c++) {
          const blur =
            (src[idx - 4 + c] +
              src[idx + 4 + c] +
              src[idx - rowStride + c] +
              src[idx + rowStride + c] +
              src[idx + c] * 2) /
            6;
          const sharpened = src[idx + c] + (src[idx + c] - blur) * amount;
          data[idx + c] = clamp255(sharpened);
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return { canvas: currentCanvas, width: targetW, height: targetH };
}
