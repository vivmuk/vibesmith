import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Vibesmith — Your Daily AI Vibe Ritual',
  description: 'Transform your mood into art, music & readings. Forge your daily vibe with AI.',
  openGraph: {
    title: 'Vibesmith — Your Daily AI Vibe Ritual',
    description: 'Transform your mood into art, music & readings. Forge your daily vibe with AI.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  )
}