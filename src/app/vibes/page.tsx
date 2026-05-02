'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

function SparkIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z" />
    </svg>
  )
}

interface StoredVibe {
  id: string
  createdAt: string
  mood: string
  moodEmoji: string
  description: string
  reading: string
  readingTitle: string
  hasMusic?: boolean
}

export default function VibesPage() {
  const [vibes, setVibes] = useState<StoredVibe[]>([])
  const [selectedVibe, setSelectedVibe] = useState<StoredVibe | null>(null)

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('vibesmith_vibes') || '[]')
    setVibes(stored)
  }, [])

  return (
    <main className="min-h-screen flex flex-col">
      <header className="px-6 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-accent hover:opacity-80 transition-opacity">
          <SparkIcon />
          <span className="font-display text-xl font-700 tracking-tight">Vibesmith</span>
        </Link>
        <Link href="/forge" className="text-sm font-medium bg-accent text-base-950 px-4 py-2 rounded-lg hover:bg-accent-hover transition-colors">
          ⚒️ New Vibe
        </Link>
      </header>

      <div className="flex-1 px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-display text-4xl font-800 tracking-tight mb-2">Your vibes</h1>
          <p className="text-base-300 mb-10">A timeline of your emotional landscape.</p>

          {vibes.length === 0 ? (
            <div className="text-center py-20">
              <span className="text-6xl block mb-4">✨</span>
              <h2 className="font-display text-2xl font-700 mb-3">No vibes yet</h2>
              <p className="text-base-400 mb-8">Forge your first vibe to start building your collection.</p>
              <Link
                href="/forge"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-base-950 font-display font-700 hover:bg-accent-hover transition-colors"
              >
                ⚒️ Start Forging
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {vibes.map((vibe) => (
                <button
                  key={vibe.id}
                  onClick={() => setSelectedVibe(vibe)}
                  className="w-full text-left p-5 rounded-xl bg-surface border border-border hover:border-accent-muted transition-all duration-200 vibe-card"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xl">{vibe.moodEmoji}</span>
                        <span className="font-display font-700 text-lg">{vibe.readingTitle}</span>
                      </div>
                      <p className="text-base-300 text-sm line-clamp-2">{vibe.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs text-base-500">
                        {new Date(vibe.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                      <div className="text-xs text-base-500">
                        {new Date(vibe.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                  {vibe.hasMusic && (
                    <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-accent/10 text-accent text-xs">
                      🎵 Soundtrack
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail modal */}
      {selectedVibe && (
        <div
          className="fixed inset-0 bg-base-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedVibe(null)}
        >
          <div
            className="bg-surface rounded-2xl border border-border max-w-lg w-full max-h-[80vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-700">
                {selectedVibe.moodEmoji} {selectedVibe.readingTitle}
              </h3>
              <button
                onClick={() => setSelectedVibe(null)}
                className="text-base-500 hover:text-base-100 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="text-sm text-base-400 mb-4">
              {new Date(selectedVibe.createdAt).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </div>
            <p className="text-base-200 leading-relaxed whitespace-pre-line">
              {selectedVibe.reading}
            </p>
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-base-400 italic">"{selectedVibe.description}"</p>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}