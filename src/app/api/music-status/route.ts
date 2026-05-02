import { NextRequest, NextResponse } from 'next/server'
import { retrieveMusic, completeMusic } from '@/lib/venice'

export async function POST(req: NextRequest) {
  try {
    const { queueId, model } = await req.json()

    if (!queueId || !model) {
      return NextResponse.json({ error: 'Missing queueId or model' }, { status: 400 })
    }

    const result = await retrieveMusic(model, queueId)

    if (result.status === 'COMPLETE' && result.audio) {
      // Audio is ready — return as base64
      const base64 = result.audio.toString('base64')
      return NextResponse.json({
        status: 'COMPLETE',
        musicBase64: base64,
      })
    }

    // Still processing
    return NextResponse.json({
      status: 'PROCESSING',
      averageExecutionTime: result.averageExecutionTime,
    })
  } catch (err: any) {
    console.error('Music status error:', err)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}