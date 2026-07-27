import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { nanoid } from "nanoid";
import { generateScript } from "@/lib/script";
import { buildVideo } from "@/lib/video";

export const maxDuration = 300; // seconds — irrelevant on Vercel hobby (10s cap), see README

export async function POST(req: NextRequest) {
  try {
    const { topic } = await req.json();
    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return NextResponse.json({ error: "A topic is required." }, { status: 400 });
    }

    const id = nanoid(8);
    const scenes = await generateScript(topic.trim());

    const outDir = path.join(process.cwd(), "public", "generated");
    await fs.mkdir(outDir, { recursive: true });
    const outFile = path.join(outDir, `${id}.mp4`);
    const workDir = path.join(process.cwd(), ".tmp", id);

    await buildVideo(scenes, workDir, outFile);
    await fs.rm(workDir, { recursive: true, force: true });

    return NextResponse.json({
      videoUrl: `/generated/${id}.mp4`,
      script: scenes.map((s) => ({ caption: s.caption })),
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || "Video generation failed." }, { status: 500 });
  }
}
