/** @type {import('next').NextConfig} */
const nextConfig = {
  // Video generation shells out to ffmpeg + the edge-tts CLI, so this app
  // needs to run somewhere with a persistent Node process and those binaries
  // available (a VPS, Render/Railway, or your own machine) — NOT on Vercel's
  // serverless functions. See README.md "Deployment" section.
  experimental: {
    serverComponentsExternalPackages: ["groq-sdk"],
  },
};

export default nextConfig;
