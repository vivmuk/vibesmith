# Vibesmith ⚒️

> Your Daily AI Vibe Ritual — forge art, music, and readings from your mood.

**Live:** _deploying soon to Railway_
**Built with:** [Venice AI](https://docs.venice.ai) — uncensored, private, multimodal.

## What is Vibesmith?

Pick a mood. Describe your day. Vibesmith transforms it into a personal ritual:

- 🎨 **Vibe Art Card** — abstract, atmospheric AI-generated artwork
- 📜 **Personal Reading** — poetic 3-paragraph reflection on your state
- 🗣️ **Spoken Narration** — your reading, read aloud in a warm voice
- 🎵 **Custom Soundtrack** — a 30s instrumental composed for your vibe
- 📊 **Mood Timeline** — track patterns in your emotional landscape over time

Nobody else combines mood journaling + AI art + AI music + AI narration into one daily ritual. This is the multimedia tarot reading you didn't know you wanted.

## How it works

```
[ Mood + Description ]
         ↓
   Venice Chat API (Gemma 3) → reading + image prompt + music prompt
         ↓
   ┌─────────────────┬──────────────────┬───────────────────┐
   ↓                 ↓                  ↓                   ↓
Image API        TTS API           Music API           Stored in
(nano-banana-2)  (xAI 'eve')       (minimax-music-v2)  localStorage
   ↓                 ↓                  ↓
Vibe Card       Narration          Soundtrack
```

Each piece runs in parallel where possible, so the full ritual completes in ~30 seconds.

## Stack

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS, OKLCH colors, Bricolage Grotesque + Onest fonts
- **AI:** Venice API (chat, image, TTS, music — all on a single key)
- **Storage:** Client-side localStorage (no DB for MVP, fully private)
- **Hosting:** Railway

## Local development

```bash
git clone https://github.com/vivgatesAI/vibesmith.git
cd vibesmith
npm install

# Add your Venice API key
echo "VENICE_API_KEY=your_key_here" > .env.local

npm run dev
```

Open http://localhost:3000 and forge your first vibe.

## Deploy to Railway

1. Click "New Project" → "Deploy from GitHub repo" → select `vibesmith`
2. Add environment variable: `VENICE_API_KEY=your_venice_key`
3. Railway auto-detects Next.js via Nixpacks. Done.

## Monetization

Vibesmith is designed to support a **$5/month Pro tier**:

- **Free:** 3 vibes total, then read-only
- **Pro:** unlimited vibes + weekly video montage + premium voices

20 Pro subscribers = $100/month. Unit economics: each vibe costs ~$0.08 in Venice API calls, so margins are healthy from day one.

## Privacy

- No accounts. No tracking. No analytics.
- Vibes live in your browser's localStorage — never stored on our servers.
- Generated audio/images are returned inline as base64 and discarded server-side.
- Powered by [Venice AI](https://venice.ai) — uncensored, private inference.

## License

MIT — see [LICENSE](LICENSE)

---

_Built by [@vivgatesAI](https://github.com/vivgatesAI) with Kriya._
