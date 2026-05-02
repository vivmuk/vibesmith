import { NextRequest, NextResponse } from 'next/server'

// This endpoint serves as a proxy to re-generate content on demand
// For MVP, we store base64 in localStorage on the client side
// This route exists for future use when we add database storage

export async function GET(req: NextRequest) {
  return NextResponse.json({ status: 'ok', service: 'vibesmith' })
}