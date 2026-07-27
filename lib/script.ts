import Groq from "groq-sdk";

export type Scene = {
  caption: string;
  narration: string;
};

const SYSTEM_PROMPT = `You are a scene-script writer for short narrated topic videos.
Given a topic, output a JSON array of 5 scenes. Each scene has:
- "caption": a short on-screen title for the scene (max 8 words)
- "narration": 1-2 sentences of voiceover narration for that scene (max 40 words)
Respond with ONLY the JSON array, no markdown fences, no commentary.`;

export async function generateScript(topic: string): Promise<Scene[]> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    // Fallback so the demo still works end-to-end without an API key.
    return fallbackScript(topic);
  }

  const groq = new Groq({ apiKey });
  const completion = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Topic: ${topic}` },
    ],
    temperature: 0.7,
  });

  const raw = completion.choices[0]?.message?.content?.trim() || "[]";
  try {
    const cleaned = raw.replace(/^```json/i, "").replace(/^```/, "").replace(/```$/, "").trim();
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return fallbackScript(topic);
  } catch {
    return fallbackScript(topic);
  }
}

function fallbackScript(topic: string): Scene[] {
  return [
    { caption: `Welcome to: ${topic}`, narration: `Today we're exploring ${topic}. Let's take a closer look.` },
    { caption: "Where it began", narration: `The story of ${topic} has an interesting starting point worth understanding.` },
    { caption: "Why it matters", narration: `${topic} continues to shape how we think about the world today.` },
    { caption: "A closer look", narration: `Let's break down the key ideas behind ${topic} in simple terms.` },
    { caption: "Wrapping up", narration: `That's a quick look at ${topic}. Thanks for watching!` },
  ];
}
