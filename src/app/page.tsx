import Link from 'next/link'

function SparkIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L13.09 8.26L18 6L14.74 10.91L21 12L14.74 13.09L18 18L13.09 15.74L12 22L10.91 15.74L6 18L9.26 13.09L3 12L9.26 10.91L6 6L10.91 8.26L12 2Z" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 text-accent hover:opacity-80 transition-opacity">
          <SparkIcon />
          <span className="font-display text-xl font-700 tracking-tight">Vibesmith</span>
        </Link>
        <nav className="flex items-center gap-6">
          <Link href="/forge" className="text-sm font-medium text-base-300 hover:text-accent transition-colors">
            Forge
          </Link>
          <Link href="/vibes" className="text-sm font-medium text-base-300 hover:text-accent transition-colors">
            History
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-6 py-16 md:py-24">
        <div className="max-w-2xl text-center animate-fade-in">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-surface-raised mb-8">
            <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
            <span className="text-sm font-medium text-base-300">Powered by Venice AI</span>
          </div>

          <h1 className="font-display text-5xl md:text-7xl font-800 tracking-tight leading-[1.05] mb-6">
            Forge your
            <br />
            <span className="text-accent">daily vibe</span>
          </h1>

          <p className="text-lg md:text-xl text-base-300 leading-relaxed max-w-lg mx-auto mb-12">
            Describe your mood. Vibesmith transforms it into a personal art card, 
            custom soundtrack, and spoken reading — your daily ritual in 60 seconds.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/forge"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-accent text-base-950 font-display font-700 text-lg hover:bg-accent-hover transition-all duration-300 animate-pulse-glow"
            >
              Start Forging
              <ArrowRightIcon />
            </Link>
            <Link
              href="/vibes"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl border border-border text-base-200 font-medium hover:border-accent-muted hover:text-accent transition-all duration-300"
            >
              View Past Vibes
            </Link>
          </div>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-16 animate-fade-in" style={{ animationDelay: '0.3s' }}>
          {[
            { icon: '🎨', text: 'AI Art Card' },
            { icon: '🎵', text: 'Custom Soundtrack' },
            { icon: '🗣️', text: 'Spoken Reading' },
            { icon: '📊', text: 'Mood Patterns' },
            { icon: '↗️', text: 'Share Anywhere' },
          ].map((f) => (
            <div
              key={f.text}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-raised border border-border"
            >
              <span className="text-base">{f.icon}</span>
              <span className="text-sm text-base-300 font-medium">{f.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="px-6 py-16 md:py-24 border-t border-border">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-display text-3xl md:text-4xl font-700 text-center mb-16">
            Three steps. Sixty seconds.
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '01',
                title: 'Describe',
                desc: 'Pick a mood and write a few words about how you\'re feeling today.',
              },
              {
                step: '02',
                title: 'Forge',
                desc: 'Vibesmith crafts your reading, art card, and custom soundtrack — all in parallel.',
              },
              {
                step: '03',
                title: 'Ritualize',
                desc: 'Save your vibe. Share it. Over time, discover patterns in your emotional landscape.',
              },
            ].map((s) => (
              <div key={s.step} className="p-6 rounded-2xl bg-surface border border-border">
                <div className="text-accent font-display text-sm font-600 tracking-wider mb-3">
                  STEP {s.step}
                </div>
                <h3 className="font-display text-xl font-700 mb-2">{s.title}</h3>
                <p className="text-base-300 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-8 border-t border-border text-center">
        <p className="text-sm text-base-500">
          Vibesmith — Built with Venice AI. Your vibes are private and ephemeral.
        </p>
      </footer>
    </main>
  )
}