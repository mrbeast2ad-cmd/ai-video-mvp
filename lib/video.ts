import { spawn } from "child_process";
import fs from "fs/promises";
import path from "path";
import { synthesizeVoice, getAudioDuration } from "./tts";
import type { Scene } from "./script";

const PALETTE = ["1F3864", "8A3B12", "2E5339", "5C2A4D", "1B4B5A"];
const WIDTH = 1280;
const HEIGHT = 720;

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, "\\\\\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%");
}

function wrapText(text: string, maxChars = 28): string {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length > maxChars) {
      lines.push(current.trim());
      current = w;
    } else {
      current = (current + " " + w).trim();
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}

function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let stderr = "";
    p.stderr.on("data", (d) => (stderr += d.toString()));
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}: ${stderr.slice(-800)}`))));
    p.on("error", reject);
  });
}

/**
 * Builds a narrated video from a scene script:
 *  1. Synthesize voiceover per scene (edge-tts)
 *  2. Render a captioned background clip per scene (ffmpeg color source + drawtext)
 *     — a stand-in for the real AI Visual Engine (Wan 2.1 / LTX-Video / Flux)
 *  3. Concatenate all scene clips into the final mp4
 */
export async function buildVideo(scenes: Scene[], workDir: string, outFile: string): Promise<void> {
  await fs.mkdir(workDir, { recursive: true });
  const clipPaths: string[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const audioPath = path.join(workDir, `scene-${i}.mp3`);
    const clipPath = path.join(workDir, `scene-${i}.mp4`);

    await synthesizeVoice(scene.narration, audioPath);
    const duration = await getAudioDuration(audioPath);

    const color = PALETTE[i % PALETTE.length];
    const captionText = escapeDrawtext(wrapText(scene.caption, 24));
    const narrationText = escapeDrawtext(wrapText(scene.narration, 42));

    const drawCaption =
      `drawtext=text='${captionText}':fontcolor=white:fontsize=54:` +
      `x=(w-text_w)/2:y=h*0.28:line_spacing=10:box=1:boxcolor=black@0.35:boxborderw=20`;
    const drawNarration =
      `drawtext=text='${narrationText}':fontcolor=white@0.85:fontsize=28:` +
      `x=(w-text_w)/2:y=h*0.62:line_spacing=8`;

    await run("ffmpeg", [
      "-y",
      "-f", "lavfi",
      "-i", `color=c=${color}:s=${WIDTH}x${HEIGHT}:d=${duration.toFixed(2)}`,
      "-i", audioPath,
      "-vf", `${drawCaption},${drawNarration}`,
      "-c:v", "libx264",
      "-tune", "stillimage",
      "-c:a", "aac",
      "-pix_fmt", "yuv420p",
      "-shortest",
      clipPath,
    ]);

    clipPaths.push(clipPath);
  }

  const listFile = path.join(workDir, "concat.txt");
  const listContent = clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n");
  await fs.writeFile(listFile, listContent);

  await run("ffmpeg", [
    "-y",
    "-f", "concat",
    "-safe", "0",
    "-i", listFile,
    "-c", "copy",
    outFile,
  ]);
}
