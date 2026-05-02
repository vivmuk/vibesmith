'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { MOODS, type MoodId } from '@/lib/types'

function SparkIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z" />
    </svg>
  )
}

type ForgeState = 'input' | 'generating' | 'complete'
type MusicStatus = 'pending' | 'queued' | 'processing' | 'complete' | 'failed'

interface ForgeResult {
  id: string
  mood: string
  moodEmoji: string
  description: string
  reading: string
  readingTitle: string
  imageBase64: string
  narrationBase64: string
  musicQueueId?: string
  musicModel?: string
  musicBase64?: string
}

export default function ForgePage() {
  const [state, setState] = useState<ForgeState>('input')
  const [selectedMood, setSelectedMood] = useState<MoodId | null>(null)
  const [description, setDescription] = useState('')
  const [result, setResult] = useState<ForgeResult | null>(null)
  const [progress, setProgress] = useState({ reading: false, image: false, narration: false, music: false })
  const [error, setError] = useState<string | null>(null)
  const [musicStatus, setMusicStatus] = useState<MusicStatus>('pending')
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cleanup poll timer on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current)
    }
  }, [])

  const canForge = selectedMood && description.trim().length >= 5

  async function handleForge() {
    if (!canForge || !selectedMood) return

    setState('generating')
    setError(null)
    setProgress({ reading: false, image: false, narration: false, music: false })
    setMusicStatus('pending')

    const mood = MOODS.find(m => m.id === selectedMood)!

    try {
      // Step 1: Generate the reading first (we need it for TTS and it drives everything)
      const readingRes = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'reading',
          mood: mood.id,
          moodLabel: mood.label,
          description: description.trim(),
        }),
      })

      if (!readingRes.ok) {
        const err = await readingRes.text()
        throw new Error(err || 'Failed to generate reading')
      }

      const readingData = await readingRes.json()
      setProgress(p => ({ ...p, reading: true }))

      // Step 2: Launch image, narration, and music in parallel
      const [imageRes, narrationRes] = await Promise.all([
        fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'image',
            prompt: readingData.imagePrompt,
          }),
        }),
        fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'narration',
            text: readingData.reading,
          }),
        }),
      ])

      if (!imageRes.ok) throw new Error('Failed to generate image')
      if (!narrationRes.ok) throw new Error('Failed to generate narration')

      const imageData = await imageRes.json()
      setProgress(p => ({ ...p, image: true }))

      const narrationData = await narrationRes.json()
      setProgress(p => ({ ...p, narration: true }))

      // Step 3: Queue music (async, poll later)
      let musicResult: { queueId?: string; model?: string; error?: string } = {}
      try {
        const musicRes = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'music',
            prompt: readingData.musicPrompt,
          }),
        })
        if (musicRes.ok) {
          musicResult = await musicRes.json()
          if (musicResult.queueId && musicResult.model) {
            setMusicStatus('queued')
            setProgress(p => ({ ...p, music: true }))
          } else {
            console.warn('Music queue returned no id:', musicResult)
            setMusicStatus('failed')
          }
        } else {
          setMusicStatus('failed')
        }
      } catch (e) {
        console.warn('Music queue threw:', e)
        setMusicStatus('failed')
      }

      const vibeId = `vibe_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

      const forgeResult: ForgeResult = {
        id: vibeId,
        mood: mood.id,
        moodEmoji: mood.emoji,
        description: description.trim(),
        reading: readingData.reading,
        readingTitle: readingData.readingTitle,
        imageBase64: imageData.imageBase64,
        narrationBase64: narrationData.narrationBase64,
        musicQueueId: musicResult.queueId,
        musicModel: musicResult.model,
      }

      setResult(forgeResult)
      setState('complete')

      // Save to localStorage
      saveVibe(forgeResult)

      // Poll for music if queued
      if (musicResult.queueId && musicResult.model) {
        pollMusic(musicResult.queueId, musicResult.model, vibeId)
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
      setState('input')
    }
  }

  function pollMusic(queueId: string, model: string, vibeId: string) {
    let attempts = 0
    const maxAttempts = 60 // 5 minutes at 5s intervals
    let consecutiveErrors = 0
    const maxConsecutiveErrors = 5

    const poll = async () => {
      try {
        const res = await fetch('/api/music-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ queueId, model }),
        })

        if (!res.ok) {
          consecutiveErrors++
          if (consecutiveErrors >= maxConsecutiveErrors) {
            setMusicStatus('failed')
            return
          }
          // Retry on transient error
          pollTimerRef.current = setTimeout(poll, 5000)
          return
        }

        consecutiveErrors = 0
        const data = await res.json()

        if (data.status === 'COMPLETE' && data.musicBase64) {
          setMusicStatus('complete')
          setResult(prev => prev ? { ...prev, musicBase64: data.musicBase64 } : prev)
          updateVibeWithMusic(vibeId, data.musicBase64)
          return // Done
        }

        if (data.status === 'FAILED') {
          console.error('Music generation failed:', data.error)
          setMusicStatus('failed')
          return
        }

        // PROCESSING — still generating
        setMusicStatus('processing')
      } catch {
        consecutiveErrors++
        if (consecutiveErrors >= maxConsecutiveErrors) {
          setMusicStatus('failed')
          return
        }
      }

      attempts++
      if (attempts < maxAttempts) {
        pollTimerRef.current = setTimeout(poll, 5000)
      } else {
        setMusicStatus('failed')
      }
    }

    // Initial delay — music typically takes 15-60s to generate
    // Use average_execution_time from queue response if available, otherwise 10s
    pollTimerRef.current = setTimeout(poll, 10000)
  }

  function resetState() {
    if (pollTimerRef.current) clearTimeout(pollTimerRef.current)
    setState('input')
    setResult(null)
    setSelectedMood(null)
    setDescription('')
    setProgress({ reading: false, image: false, narration: false, music: false })
    setMusicStatus('pending')
    setError(null)
  }

  // Derive soundtrack progress state: show as "done" only when music is complete
  const musicDone = musicStatus === 'complete'
  const musicLoading = musicStatus === 'queued' || musicStatus === 'processing'

  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-accent hover:opacity-80 transition-opacity">
          <SparkIcon />
          <span className="font-display text-xl font-700 tracking-tight">Vibesmith</span>
        </Link>
        <Link href="/vibes" className="text-sm font-medium text-base-300 hover:text-accent transition-colors">
          History
        </Link>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {state === 'input' && (
          <div className="w-full max-w-lg animate-fade-in">
            <h1 className="font-display text-4xl md:text-5xl font-800 tracking-tight text-center mb-2">
              Forge your vibe
            </h1>
            <p className="text-base-300 text-center mb-10">
              Pick a mood. Describe your day. We&apos;ll craft something unique.
            </p>

            {/* Mood selector */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-base-300 mb-3">How are you feeling?</label>
              <div className="grid grid-cols-4 gap-2">
                {MOODS.map((mood) => (
                  <button
                    key={mood.id}
                    onClick={() => setSelectedMood(mood.id as MoodId)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all duration-200 ${
                      selectedMood === mood.id
                        ? 'border-accent bg-accent/10 scale-[1.02]'
                        : 'border-border bg-surface hover:border-base-500'
                    }`}
                  >
                    <span className="text-2xl">{mood.emoji}</span>
                    <span className={`text-xs font-medium ${
                      selectedMood === mood.id ? 'text-accent' : 'text-base-300'
                    }`}>
                      {mood.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-base-300 mb-3">
                What&apos;s on your mind? <span className="text-base-500">(at least 5 characters)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Today felt like a quiet morning before a storm..."
                className="w-full h-28 px-4 py-3 rounded-xl bg-surface border border-border text-base-100 placeholder:text-base-500 focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 resize-none transition-colors"
                maxLength={500}
              />
              <div className="flex justify-between mt-1.5">
                <span className="text-xs text-base-500">Be specific — the more detail, the better your vibe</span>
                <span className="text-xs text-base-500">{description.length}/500</span>
              </div>
            </div>

            {/* Forge button */}
            <button
              onClick={handleForge}
              disabled={!canForge}
              className={`w-full py-4 rounded-xl font-display text-lg font-700 transition-all duration-300 ${
                canForge
                  ? 'bg-accent text-base-950 hover:bg-accent-hover animate-pulse-glow cursor-pointer'
                  : 'bg-base-700 text-base-500 cursor-not-allowed'
              }`}
            >
              ⚒️ Forge My Vibe
            </button>

            {error && (
              <div className="mt-4 p-4 rounded-xl bg-red-900/20 border border-red-800/30 text-red-300 text-sm">
                {error}
              </div>
            )}
          </div>
        )}

        {state === 'generating' && (
          <div className="w-full max-w-lg text-center animate-fade-in">
            <div className="mb-12">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center animate-pulse-glow">
                <span className="text-4xl">⚒️</span>
              </div>
              <h2 className="font-display text-3xl font-700 mb-3">Forging your vibe...</h2>
              <p className="text-base-300">This takes about 30 seconds. Each piece is unique.</p>
            </div>

            <div className="space-y-3">
              {[
                { label: 'Reading', done: progress.reading, icon: '📜' },
                { label: 'Art Card', done: progress.image, icon: '🎨' },
                { label: 'Voice Narration', done: progress.narration, icon: '🗣️' },
                { label: 'Soundtrack', done: progress.music, loading: musicLoading, icon: '🎵' },
              ].map((step) => (
                <div
                  key={step.label}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-500 ${
                    step.done
                      ? 'border-accent/30 bg-accent/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <span className="text-lg">{step.icon}</span>
                  <span className={`flex-1 text-left text-sm font-medium ${
                    step.done ? 'text-accent' : 'text-base-400'
                  }`}>
                    {step.label}
                  </span>
                  {step.done && !step.loading ? (
                    <span className="text-accent text-sm">✓</span>
                  ) : step.done && step.loading ? (
                    <span className="text-xs text-base-400">queued</span>
                  ) : (
                    <div className="w-4 h-4 border-2 border-base-500 border-t-transparent rounded-full animate-spin" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {state === 'complete' && result && (
          <div className="w-full max-w-2xl animate-fade-in">
            {/* Result card */}
            <div className="rounded-2xl overflow-hidden border border-border bg-surface mb-6">
              {/* Image */}
              <div className="relative aspect-[16/9] bg-base-950">
                {result.imageBase64 && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`data:image/webp;base64,${result.imageBase64}`}
                    alt={`Vibe: ${result.mood}`}
                    className="w-full h-full object-cover"
                  />
                )}
                <div className="absolute top-4 left-4 px-3 py-1.5 rounded-lg bg-base-950/80 backdrop-blur-sm border border-border">
                  <span className="text-lg mr-1.5">{result.moodEmoji}</span>
                  <span className="text-sm font-medium text-base-100">{result.readingTitle}</span>
                </div>
              </div>

              {/* Reading */}
              <div className="p-6 md:p-8">
                <h2 className="font-display text-2xl font-700 mb-4">{result.readingTitle}</h2>
                <div className="text-base-200 leading-relaxed whitespace-pre-line mb-6">
                  {result.reading}
                </div>

                {/* Narration player */}
                {result.narrationBase64 && (
                  <div className="mb-6 p-4 rounded-xl bg-surface-raised border border-border">
                    <div className="flex items-center gap-2 mb-3">
                      <span>🗣️</span>
                      <span className="text-sm font-medium text-base-200">Listen to your vibe</span>
                    </div>
                    <audio
                      controls
                      className="w-full h-10"
                      src={`data:audio/mp3;base64,${result.narrationBase64}`}
                    />
                  </div>
                )}

                {/* Music status */}
                {(musicStatus === 'queued' || musicStatus === 'processing') && (
                  <div className="mb-6 p-4 rounded-xl bg-surface-raised border border-border">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      <span className="text-sm text-base-300">
                        {musicStatus === 'queued'
                          ? '🎵 Soundtrack queued, waiting to generate...'
                          : '🎵 Your custom soundtrack is forging...'}
                      </span>
                    </div>
                  </div>
                )}
                {musicStatus === 'complete' && result.musicBase64 && (
                  <div className="mb-6 p-4 rounded-xl bg-surface-raised border border-accent/20">
                    <div className="flex items-center gap-2 mb-3">
                      <span>🎵</span>
                      <span className="text-sm font-medium text-accent">Your custom soundtrack</span>
                    </div>
                    <audio
                      controls
                      className="w-full h-10"
                      src={`data:audio/mp3;base64,${result.musicBase64}`}
                    />
                  </div>
                )}
                {musicStatus === 'failed' && (
                  <div className="mb-6 p-4 rounded-xl bg-surface-raised border border-border">
                    <span className="text-sm text-base-400">🎵 Soundtrack unavailable for this vibe.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => {
                  // Download image
                  if (result.imageBase64) {
                    const link = document.createElement('a')
                    link.href = `data:image/webp;base64,${result.imageBase64}`
                    link.download = `vibesmith-${result.id}.webp`
                    link.click()
                  }
                }}
                className="flex-1 py-3 rounded-xl border border-border text-base-200 font-medium hover:border-accent-muted hover:text-accent transition-colors"
              >
                ⬇️ Download Art Card
              </button>
              <button
                onClick={() => {
                  // Copy reading to clipboard
                  navigator.clipboard.writeText(`${result.readingTitle}\n\n${result.reading}`)
                }}
                className="flex-1 py-3 rounded-xl border border-border text-base-200 font-medium hover:border-accent-muted hover:text-accent transition-colors"
              >
                📋 Copy Reading
              </button>
              <Link
                href="/forge"
                onClick={() => {
                  resetState()
                }}
                className="flex-1 py-3 rounded-xl bg-accent text-base-950 font-display font-700 text-center hover:bg-accent-hover transition-colors"
              >
                ⚒️ Forge Another
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

function saveVibe(result: ForgeResult) {
  if (typeof window === 'undefined') return
  const vibes = JSON.parse(localStorage.getItem('vibesmith_vibes') || '[]')
  vibes.unshift({
    id: result.id,
    createdAt: new Date().toISOString(),
    mood: result.mood,
    moodEmoji: result.moodEmoji,
    description: result.description,
    reading: result.reading,
    readingTitle: result.readingTitle,
  })
  // Keep only last 50
  localStorage.setItem('vibesmith_vibes', JSON.stringify(vibes.slice(0, 50)))
}

function updateVibeWithMusic(vibeId: string, musicBase64: string) {
  if (typeof window === 'undefined') return
  const vibes = JSON.parse(localStorage.getItem('vibesmith_vibes') || '[]')
  const idx = vibes.findIndex((v: any) => v.id === vibeId)
  if (idx !== -1) {
    vibes[idx].hasMusic = true
    localStorage.setItem('vibesmith_vibes', JSON.stringify(vibes))
  }
}