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
): Promise<{ status: 'PROCESSING' | 'COMPLETE' | 'FAILED'; audio?: Buffer; averageExecutionTime?: number; error?: string }> {
  const res = await fetch(`${VENICE_BASE}/audio/retrieve`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model, queue_id: queueId, delete_media_on_completion: true }),
  });

  if (!res.ok) {
    // HTTP error from Venice — queue_id may be invalid/expired
    const text = await res.text().catch(() => '');
    return { status: 'FAILED', error: `Retrieve error ${res.status}: ${text.slice(0, 200)}` };
  }

  const contentType = res.headers.get('content-type') ?? '';

  // Venice returns binary audio when complete (content-type: audio/mpeg)
  if (contentType.startsWith('audio/') || contentType.startsWith('application/octet-stream')) {
    const arrayBuf = await res.arrayBuffer();
    return { status: 'COMPLETE', audio: Buffer.from(arrayBuf) };
  }

  // Otherwise it's JSON — could be PROCESSING, an error, or (edge case) a successful response
  // Read the body ONCE as text, then decide how to parse
  const bodyText = await res.text();

  try {
    const data = JSON.parse(bodyText);

    if (data.status === 'PROCESSING') {
      return { status: 'PROCESSING', averageExecutionTime: data.average_execution_time };
    }

    // Some models return { status: 'COMPLETE', ... } as JSON with a URL or base64
    if (data.status === 'COMPLETE' && data.url) {
      // Fetch the audio from the provided URL
      const audioRes = await fetch(data.url);
      const audioBuf = await audioRes.arrayBuffer();
      return { status: 'COMPLETE', audio: Buffer.from(audioBuf) };
    }

    // Venice sometimes returns completed audio as JSON with base64
    if (data.status === 'COMPLETE' && data.data) {
      return { status: 'COMPLETE', audio: Buffer.from(data.data, 'base64') };
    }

    // Error response from Venice
    if (data.error || data.detail) {
      return { status: 'FAILED', error: data.error || data.detail };
    }
  } catch {
    // Body wasn't valid JSON — could be raw audio bytes
    // Use the bodyText we already read
    const buf = Buffer.from(bodyText, 'binary');
    if (buf.length > 1000) {
      return { status: 'COMPLETE', audio: buf };
    }
  }

  // Unknown state — treat as still processing but log a warning
  console.warn('[retrieveMusic] Unexpected response, content-type:', contentType, 'body length:', bodyText.length);
  return { status: 'PROCESSING' };
}

export async function completeMusic(model: string, queueId: string): Promise<void> {
  await fetch(`${VENICE_BASE}/audio/complete`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ model, queue_id: queueId }),
  });
}