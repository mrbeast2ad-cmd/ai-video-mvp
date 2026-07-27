import { spawn } from "child_process";
import fs from "fs/promises";

const VOICE = process.env.EDGE_TTS_VOICE || "en-US-GuyNeural";

/**
 * Generates a voiceover mp3 for the given text at outPath.
 * Uses the free `edge-tts` CLI (Microsoft Edge's TTS service, no API key needed).
 * Install with: pip install edge-tts
 *
 * Falls back to a silent audio clip (so the demo still runs end-to-end)
 * if edge-tts isn't installed, sized roughly to reading speed.
 */
export async function synthesizeVoice(text: string, outPath: string): Promise<void> {
  const hasEdgeTts = await commandExists("edge-tts");
  if (hasEdgeTts) {
    await run("edge-tts", ["--voice", VOICE, "--text", text, "--write-media", outPath]);
    return;
  }
  const estSeconds = Math.max(3, Math.min(12, Math.round(text.split(/\s+/).length / 2.5)));
  await run("ffmpeg", [
    "-y",
    "-f", "lavfi",
    "-i", `anullsrc=r=24000:cl=mono`,
    "-t", String(estSeconds),
    "-q:a", "9",
    outPath,
  ]);
}

function commandExists(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    const p = spawn(process.platform === "win32" ? "where" : "which", [cmd]);
    p.on("close", (code) => resolve(code === 0));
    p.on("error", () => resolve(false));
  });
}

function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let stderr = "";
    p.stderr.on("data", (d) => (stderr += d.toString()));
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} failed: ${stderr}`))));
    p.on("error", reject);
  });
}

export async function getAudioDuration(filePath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const p = spawn("ffprobe", [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      filePath,
    ]);
    let out = "";
    p.stdout.on("data", (d) => (out += d.toString()));
    p.on("close", (code) => {
      if (code === 0) resolve(parseFloat(out.trim()) || 4);
      else reject(new Error("ffprobe failed"));
    });
  });
}

export async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}
