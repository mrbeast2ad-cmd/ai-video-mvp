"use client";

import { useState } from "react";

type Stage = "idle" | "preroll" | "generating" | "ready" | "rewarded" | "error";

const PIPELINE_STEPS = [
  "Writing scene script",
  "Recording voiceover",
  "Rendering scene clips",
  "Merging final video",
];

export default function Home() {
  const [topic, setTopic] = useState("");
  const [stage, setStage] = useState<Stage>("idle");
  const [stepIndex, setStepIndex] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [scriptPreview, setScriptPreview] = useState<{ caption: string }[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!topic.trim()) return;
    setError(null);
    setStage("preroll");

    // Simulated mandatory pre-roll ad — Ad Trigger #1
    setTimeout(async () => {
      setStage("generating");
      setStepIndex(0);
      const stepTimer = setInterval(() => {
        setStepIndex((i) => (i < PIPELINE_STEPS.length - 1 ? i + 1 : i));
      }, 3500);

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic }),
        });
        const data = await res.json();
        clearInterval(stepTimer);
        if (!res.ok) throw new Error(data.error || "Generation failed");
        setVideoUrl(data.videoUrl);
        setScriptPreview(data.script || []);
        setStage("ready");
      } catch (e: any) {
        clearInterval(stepTimer);
        setError(e.message || "Something went wrong");
        setStage("error");
      }
    }, 2200);
  }

  function handleDownloadClick() {
    setStage("rewarded");
    // Simulated rewarded ad — Ad Trigger #3
    setTimeout(() => {
      if (videoUrl) {
        const a = document.createElement("a");
        a.href = videoUrl;
        a.download = "reel.mp4";
        a.click();
      }
      setStage("ready");
    }, 2200);
  }

  function reset() {
    setStage("idle");
    setTopic("");
    setVideoUrl(null);
    setScriptPreview([]);
    setError(null);
  }

  return (
    <main className="min-h-screen flex flex-col items-center px-6 py-16">
      <div className="w-full max-w-2xl">
        <header className="mb-10 text-center">
          <p className="text-accent tracking-[0.3em] text-xs uppercase mb-3">Topic → Video, automatically</p>
          <h1 className="font-display text-5xl leading-tight">
            Tell it a topic.<br />Get back a <span className="italic text-accent">reel</span>.
          </h1>
        </header>

        <div className="film-sprocket bg-panel border border-white/10 rounded-2xl p-1">
          <div className="bg-panel/60 rounded-xl p-8">
            {stage === "idle" && (
              <div className="flex flex-col gap-4">
                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. History of Space"
                  className="bg-ink border border-white/10 rounded-lg px-4 py-3 text-lg outline-none focus:border-accent transition-colors"
                  onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                />
                <button
                  onClick={handleGenerate}
                  disabled={!topic.trim()}
                  className="bg-accent text-ink font-semibold rounded-lg py-3 hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Generate full video
                </button>
                <p className="text-xs text-white/40 text-center">
                  Demo pipeline — short narrated clip, generated live via Groq + Edge-TTS + FFmpeg.
                </p>
              </div>
            )}

            {stage === "preroll" && (
              <AdSlot label="Pre-roll ad" sublabel="Earning trigger #1 — plays before generation starts" seconds={2} />
            )}

            {stage === "generating" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  {PIPELINE_STEPS.map((step, i) => (
                    <div key={step} className="flex items-center gap-3">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          i < stepIndex ? "bg-accent2" : i === stepIndex ? "bg-accent pulse-dot" : "bg-white/15"
                        }`}
                      />
                      <span className={i <= stepIndex ? "text-white" : "text-white/35"}>{step}</span>
                    </div>
                  ))}
                </div>
                <BannerAdSlot />
              </div>
            )}

            {stage === "rewarded" && (
              <AdSlot label="Rewarded ad" sublabel="Earning trigger #3 — unlocks the download" seconds={2} />
            )}

            {stage === "error" && (
              <div className="flex flex-col gap-4 items-center text-center">
                <p className="text-red-400">{error}</p>
                <button onClick={reset} className="text-accent underline">Try again</button>
              </div>
            )}

            {(stage === "ready" || stage === "rewarded") && videoUrl && (
              <div className="flex flex-col gap-5">
                <video src={videoUrl} controls className="w-full rounded-lg bg-black" />
                <div className="flex gap-3">
                  <button
                    onClick={handleDownloadClick}
                    className="flex-1 bg-accent text-ink font-semibold rounded-lg py-3 hover:brightness-110 transition"
                  >
                    Download 1080p video
                  </button>
                  <button onClick={reset} className="px-4 rounded-lg border border-white/15 text-white/70 hover:text-white transition">
                    New topic
                  </button>
                </div>
                {scriptPreview.length > 0 && (
                  <details className="text-sm text-white/50">
                    <summary className="cursor-pointer text-white/70">Scene script</summary>
                    <ol className="list-decimal list-inside mt-2 space-y-1">
                      {scriptPreview.map((s, i) => <li key={i}>{s.caption}</li>)}
                    </ol>
                  </details>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-white/30 text-xs mt-8">
          MVP demo — production version adds a Redis/Celery queue, longer-form video, and real ad-network integration.
        </p>
      </div>
    </main>
  );
}

function AdSlot({ label, sublabel, seconds }: { label: string; sublabel: string; seconds: number }) {
  return (
    <div className="border border-dashed border-accent/40 rounded-lg py-14 flex flex-col items-center gap-2 bg-accent/5">
      <span className="text-accent text-sm font-medium">{label}</span>
      <span className="text-white/40 text-xs">{sublabel}</span>
      <span className="text-white/25 text-xs mt-2">(placeholder — plug in Google Ad Manager / VAST here)</span>
    </div>
  );
}

function BannerAdSlot() {
  return (
    <div className="border border-dashed border-accent2/40 rounded-lg py-6 flex items-center justify-center bg-accent2/5">
      <span className="text-accent2/70 text-xs">Banner ad placeholder — earning trigger #2</span>
    </div>
  );
}
