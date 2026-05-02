import { NextRequest, NextResponse } from 'next/server'
import {
  chatCompletion,
  generateImage,
  generateSpeech,
  queueMusic,
} from '@/lib/venice'

const READING_SYSTEM_PROMPT = `You are Vibesmith, an AI vibe reader. Given a user's mood and description of their day, create a personal "vibe reading" — a poetic, evocative 3-paragraph reflection that captures the essence of their emotional state.

Your response MUST be valid JSON with exactly these fields:
{
  "readingTitle": "A short 2-5 word title for this vibe (e.g. 'The Quiet Before Dawn', 'Ember and Smoke')",
  "reading": "The 3-paragraph reading text. Each paragraph should be 2-3 sentences. Be poetic but grounded. Reference imagery, seasons, elements. Speak directly to the person.",
  "imagePrompt": "A detailed image generation prompt for the vibe card. Should be artistic, abstract, and evocative. Style: mixed media, rich colors, atmospheric. No text in image. Example: 'Abstract atmospheric artwork, warm amber light filtering through geometric crystal formations, soft gradients of copper and deep teal, mixed media texture, editorial illustration style, cinematic lighting'",
  "musicPrompt": "A music generation prompt for a 30-second soundtrack. Include genre, mood, tempo, instruments. Example: 'Ambient electronic, 80 BPM, warm analog synth pads, soft piano notes, reverb-drenched, cinematic atmosphere, dreamy progression'"
}

Important rules:
- The reading should feel personal, not generic
- The imagePrompt should be vivid and artistic, NOT literal
- The musicPrompt should produce something that matches the emotional tone
- Return ONLY valid JSON, no markdown, no extra text`

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { type, mood, moodLabel, description, prompt, text } = body

    // ─── Reading + Prompts ───
    if (type === 'reading') {
      const messages = [
        { role: 'system' as const, content: READING_SYSTEM_PROMPT },
        { role: 'user' as const, content: `Mood: ${moodLabel}\nDescription: ${description}\n\nCreate my vibe reading.` },
      ]

      const result = await chatCompletion(messages, {
        model: 'google-gemma-4-31b-it',
        temperature: 0.85,
        maxTokens: 1200,
      })

      // Parse JSON from the response
      let parsed: any
      try {
        // Strip markdown code fences if present
        const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
        parsed = JSON.parse(cleaned)
      } catch {
        // If parsing fails, construct a minimal response
        parsed = {
          readingTitle: `${moodLabel} Vibe`,
          reading: result,
          imagePrompt: `Abstract ${moodLabel.toLowerCase()} atmospheric artwork, rich colors, mixed media texture, editorial illustration, cinematic lighting`,
          musicPrompt: `Ambient soundtrack, ${moodLabel.toLowerCase()} mood, 80 BPM, warm pads, cinematic atmosphere`,
        }
      }

      return NextResponse.json({
        readingTitle: parsed.readingTitle || `${moodLabel} Vibe`,
        reading: parsed.reading || result,
        imagePrompt: parsed.imagePrompt || `Abstract atmospheric artwork, ${moodLabel.toLowerCase()} mood, rich colors, mixed media`,
        musicPrompt: parsed.musicPrompt || `Ambient soundtrack, ${moodLabel.toLowerCase()} mood, cinematic atmosphere`,
      })
    }

    // ─── Image Generation ───
    if (type === 'image') {
      if (!prompt) {
        return NextResponse.json({ error: 'Missing prompt' }, { status: 400 })
      }

      const imageBuffer = await generateImage(prompt, {
        model: 'nano-banana-2',
        aspect_ratio: '16:9',
      })

      const base64 = imageBuffer.toString('base64')

      return NextResponse.json({ imageBase64: base64 })
    }

    // ─── TTS Narration ───
    if (type === 'narration') {
      if (!text) {
        return NextResponse.json({ error: 'Missing text' }, { status: 400 })
      }

      // TTS has a 4096 char limit; truncate if needed
      const truncated = text.length > 3900 ? text.slice(0, 3900) + '...' : text

      const audioBuffer = await generateSpeech(truncated, {
        model: 'tts-xai-v1',
        voice: 'eve',
        speed: 0.92,
      })

      const base64 = audioBuffer.toString('base64')

      return NextResponse.json({ narrationBase64: base64 })
    }

    // ─── Music Generation (async queue) ───
    if (type === 'music') {
      if (!prompt) {
        return NextResponse.json({ error: 'Missing prompt' }, { status: 400 })
      }

      try {
        const { queueId, model } = await queueMusic({
          model: 'ace-step-15',
          prompt,
          durationSeconds: 60,
        })

        return NextResponse.json({ queueId, model })
      } catch (err: any) {
        console.error('Music queue failed:', err.message)
        // Surface the error so the client can tell the user music failed.
        return NextResponse.json(
          { queueId: null, model: null, error: err.message || 'Music queue failed' },
          { status: 200 }
        )
      }
    }

    return NextResponse.json({ error: 'Unknown type' }, { status: 400 })
  } catch (err: any) {
    console.error('Generate API error:', err)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}