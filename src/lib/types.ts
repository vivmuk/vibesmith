// Vibesmith — local storage-based vibe data
// For MVP, we store vibes in localStorage on the client
// Each vibe has: id, date, mood, description, reading, imageUrl, narrationUrl, musicUrl, imageSeed

export interface Vibe {
  id: string;
  createdAt: string;
  mood: string;
  moodEmoji: string;
  description: string;
  reading: string;
  readingTitle: string;
  imageUrl: string; // base64 data URL or API-served URL
  narrationUrl: string; // base64 data URL or API-served URL
  musicUrl?: string; // base64 data URL or API-served URL
  musicPrompt?: string;
  imagePrompt?: string;
  shareCount?: number;
}

export const MOODS = [
  { id: 'radiant', emoji: '☀️', label: 'Radiant', color: 'oklch(0.75 0.18 80)' },
  { id: 'calm', emoji: '🌊', label: 'Calm', color: 'oklch(0.65 0.12 220)' },
  { id: 'electric', emoji: '⚡', label: 'Electric', color: 'oklch(0.70 0.20 280)' },
  { id: 'reflective', emoji: '🌙', label: 'Reflective', color: 'oklch(0.55 0.10 260)' },
  { id: 'fierce', emoji: '🔥', label: 'Fierce', color: 'oklch(0.65 0.22 25)' },
  { id: 'tender', emoji: '🌸', label: 'Tender', color: 'oklch(0.70 0.14 340)' },
  { id: 'curious', emoji: '🔍', label: 'Curious', color: 'oklch(0.65 0.15 170)' },
  { id: 'melancholy', emoji: '🌧️', label: 'Melancholy', color: 'oklch(0.50 0.08 230)' },
] as const;

export type MoodId = typeof MOODS[number]['id'];

export function getMoodById(id: string) {
  return MOODS.find(m => m.id === id) ?? MOODS[0];
}