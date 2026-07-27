# Reel — AI Topic-to-Video MVP (Free Demo)

A working, end-to-end demo of the pipeline from the spec: type a topic → get a short
narrated video back. This is the **free MVP version** — it proves the pipeline works,
using only free-tier tools. It is intentionally smaller than the full product (5 scenes,
~1-2 min video, no ad network wired up, no queue) so you can test it without spending anything.

## What's real vs. what's a stand-in

| Piece | This demo | Full product (from the SRS) |
|---|---|---|
| Script generation | **Real** — Groq (Llama 3.1), free tier | Same |
| Voiceover | **Real** — Edge-TTS (free, no key) | Same, or Kokoro AI |
| Visuals | **Stand-in** — captioned color-gradient scenes via FFmpeg | Wan 2.1 / LTX-Video / Flux (GPU, paid) |
| Video assembly | **Real** — FFmpeg merge | Same |
| Job queue | Skipped (runs synchronously) | Redis + Celery |
| Ads | Placeholder boxes in the UI, non-functional | Google Ad Manager (VAST API) |

The AI-video-generation step (Wan/LTX/Flux) is the one part that genuinely costs money to
run (GPU inference), so it's swapped here for a text-caption scene generator that uses the
same script and voiceover — the rest of the pipeline (script → voice → merge) is fully real.

## Setup

**Requirements:** Node.js 18+, [FFmpeg](https://ffmpeg.org/download.html) installed and on
your PATH, Python 3 (for the free `edge-tts` voice tool).

```bash
# 1. Install Node dependencies
npm install

# 2. Install the free TTS tool (no account/API key needed)
pip install edge-tts

# 3. Get a free Groq API key: https://console.groq.com
cp .env.example .env.local
# then paste your key into .env.local

# 4. Run it
npm run dev
```

Open http://localhost:3000, type a topic, click **Generate full video**. First run takes
longer (compiling); after that each video takes roughly 20-60 seconds depending on your
machine.

> No Groq key yet? The app still works — it falls back to a template script so you can see
> the full pipeline (voice + video merge) immediately. No `edge-tts` installed? It falls
> back to silent audio clips of the right length, same idea.

## Testing it

- Try a few different topics and confirm each produces a distinct script (visible under
  "Scene script" on the ready screen) and a matching video.
- Check the downloaded file plays and has audio + captions.
- The three ad placeholders (pre-roll, banner, rewarded) are just timed UI states for now —
  they show you where the real ad SDK will plug in later, they don't call any ad network.

## Deployment — please read before pushing to Vercel

**This app cannot run on Vercel as-is**, and that's not a config issue — it's a platform
limit: Vercel's serverless functions don't allow shelling out to FFmpeg/Python binaries or
running for more than 10 seconds on the free plan, and video generation here needs both.

Instead, this repo includes a **Dockerfile** (installs Node, FFmpeg, and edge-tts
automatically) so it deploys cleanly to Render or Railway, both of which run a real
persistent container and have a free/cheap tier.

### Deploy on Render (free tier)

1. Push this folder to a new GitHub repo (see below if you're not sure how).
2. Go to [render.com](https://render.com) → sign up/log in with GitHub.
3. **New +** → **Blueprint** → pick your repo. Render will read `render.yaml` and
   configure everything automatically (it detects the Dockerfile too).
   - If you'd rather not use the blueprint: **New +** → **Web Service** → pick your repo →
     Render auto-detects the Dockerfile → Instance type: **Free**.
4. When asked, paste your `GROQ_API_KEY` as an environment variable (get one free at
   [console.groq.com](https://console.groq.com)).
5. Click **Deploy**. First build takes ~3-5 minutes. You'll get a live URL like
   `https://ai-video-mvp.onrender.com` — open that on your phone or browser.

Note: Render's free tier spins the service down after inactivity, so the first request
after a while takes ~30-60 seconds to wake up — that's normal, not a bug.

### Deploy on Railway (alternative)

1. Push this folder to a GitHub repo.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
3. Railway detects the Dockerfile automatically and builds it.
4. Add a variable: `GROQ_API_KEY` = your key.
5. Once deployed, go to **Settings → Networking → Generate Domain** for a public URL.

### If you don't have a GitHub repo yet

```
cd ai-video-mvp
git init
git add .
git commit -m "AI video MVP"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<your-username>/<repo-name>.git
git branch -M main
git push -u origin main
```
Then follow the Render or Railway steps above pointing at that repo.

I can't create the GitHub repo or click through Render/Railway's signup myself — I have no
way to hold accounts or log into third-party sites on your behalf — but every step above is
copy-paste, and the whole thing (repo push + Render deploy) usually takes under 10 minutes.
If you hit an error message at any step, paste it here and I'll fix it.

## Project structure

```
app/
  page.tsx              UI — input, ad placeholders, progress, video player
  api/generate/route.ts  Orchestrates script → voice → video
lib/
  script.ts             Groq call (with offline fallback)
  tts.ts                Edge-TTS call (with silent-audio fallback)
  video.ts              FFmpeg scene rendering + concatenation
```
