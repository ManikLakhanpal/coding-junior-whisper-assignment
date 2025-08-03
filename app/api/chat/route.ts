import { NextRequest, NextResponse } from 'next/server'
import { getChatCompletion } from '@/lib/langchain'

export async function POST(req: NextRequest) {
  try {
    const { prompt, systemPrompt } = await req.json()
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 })
    }
    const result = await getChatCompletion(prompt, systemPrompt)
    return NextResponse.json({ result })
  } catch (err) {
    console.log(err)
    return NextResponse.json('Failed to fetch response', { status: 500 })
  }
}
