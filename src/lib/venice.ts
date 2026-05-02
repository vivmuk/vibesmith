// Venice AI API client for Vibesmith

const VENICE_BASE = 'https://api.venice.ai/api/v1';

function getApiKey(): string {
  const key = process.env.VENICE_API_KEY;
  if (!key) throw new Error('VENICE_API_KEY is not set');
  return key;
}

function headers(): Record<string, string> {
  return {
    'Authorization': `Bearer ${getApiKey()}`,
    'Content-Type': 'application/json',
  };
}

// ─── Chat Completions ───

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function chatCompletion(
  messages: ChatMessage[],
  options?: { model?: string; temperature?: number; maxTokens?: number }
): Promise<string> {
  const res = await fetch(`${VENICE_BASE}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: options?.model || 'google-gemma-4-31b-it',
      messages,
      temperature: options?.temperature ?? 0.8,
      max_tokens: options?.maxTokens ?? 1500,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

// ─── Image Generation ───

export async function generateImage(prompt: string, options?: {
  model?: string;
  width?: number;
  height?: number;
  aspect_ratio?: string;
  seed?: number;
}): Promise<Buffer> {
  const body: Record<string, unknown> = {
    model: options?.model || 'nano-banana-2',
    prompt,
    aspect_ratio: options?.aspect_ratio || '16:9',
    return_binary: true,
    format: 'webp',
    safe_mode: true,
  };

  if (options?.seed) body.seed = options.seed;

  const res = await fetch(`${VENICE_BASE}/image/generate`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Image API error ${res.status}: ${err}`);
  }

  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

// ─── Text-to-Speech ───

export async function generateSpeech(
  text: string,
  options?: { model?: string; voice?: string; speed?: number }
): Promise<Buffer> {
  const res = await fetch(`${VENICE_BASE}/audio/speech`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: options?.model || 'tts-xai-v1',
      voice: options?.voice || 'eve',
      input: text,
      response_format: 'mp3',
      speed: options?.speed ?? 0.95,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`TTS API error ${res.status}: ${err}`);
  }

  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

// ─── Music Generation (Async) ───

export async function quoteMusic(
  model: string,
  durationSeconds: number
): Promise<number> {
  const res = await fetch(`${VENICE_BASE}/audio/quote`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model, duration_seconds: durationSeconds }),
  });

  if (!res.ok) throw new Error(`Music quote error ${res.status}`);
  const data = await res.json();
  return data.quote ?? 0;
}

export async function queueMusic(params: {
  model?: string;
  prompt: string;
  durationSeconds?: number;
  lyricsPrompt?: string;
  forceInstrumental?: boolean;
}): Promise<{ queueId: string; model: string }> {
  // ace-step-15: $0.03/track, supports duration, lyrics optional (omit → instrumental).
  // Does NOT support `force_instrumental`. Don't send it.
  const model = params.model || 'ace-step-15';
  const body: Record<string, unknown> = {
    model,
    prompt: params.prompt,
    duration_seconds: params.durationSeconds ?? 60,
  };
  if (params.lyricsPrompt) body.lyrics_prompt = params.lyricsPrompt;

  const res = await fetch(`${VENICE_BASE}/audio/queue`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Music queue error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return { queueId: data.queue_id, model: data.model };
}

export async function retrieveMusic(
  model: string,
  queueId: string
): Promise<{ status: 'PROCESSING' | 'COMPLETE'; audio?: Buffer; averageExecutionTime?: number }> {
  const res = await fetch(`${VENICE_BASE}/audio/retrieve`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model, queue_id: queueId, delete_media_on_completion: true }),
  });

  const contentType = res.headers.get('content-type') ?? '';

  if (contentType.startsWith('audio/')) {
    const arrayBuf = await res.arrayBuffer();
    return { status: 'COMPLETE', audio: Buffer.from(arrayBuf) };
  }

  const data = await res.json();
  if (data.status === 'PROCESSING') {
    return { status: 'PROCESSING', averageExecutionTime: data.average_execution_time };
  }

  // Completed but content-type wasn't audio — try reading as buffer anyway
  if (res.ok) {
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 1000) {
      return { status: 'COMPLETE', audio: Buffer.from(arrayBuf) };
    }
  }

  return { status: 'PROCESSING' };
}

export async function completeMusic(model: string, queueId: string): Promise<void> {
  await fetch(`${VENICE_BASE}/audio/complete`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model, queue_id: queueId }),
  });
}