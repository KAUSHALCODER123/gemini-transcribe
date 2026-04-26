import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { GoogleGenerativeAI } from '@google/generative-ai'
import pool from '@/lib/db'
import { initializeDatabase } from '@/lib/init-db'

let dbInitialized = false

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Initialize database on first request
    if (!dbInitialized) {
      await initializeDatabase()
      dbInitialized = true
    }

    const formData = await request.formData()
    const audioFile = formData.get('audio') as File | null

    if (!audioFile) {
      return NextResponse.json({ error: 'No audio file provided' }, { status: 400 })
    }

    // Validate file type
    const validTypes = [
      'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg',
      'audio/webm', 'audio/flac', 'audio/aac', 'audio/m4a',
      'audio/x-m4a', 'audio/mp4'
    ]
    if (!validTypes.includes(audioFile.type) && !audioFile.name.match(/\.(mp3|wav|ogg|webm|flac|aac|m4a)$/i)) {
      return NextResponse.json({ error: 'Invalid audio file type. Supported: MP3, WAV, OGG, WebM, FLAC, AAC, M4A' }, { status: 400 })
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024
    if (audioFile.size > maxSize) {
      return NextResponse.json({ error: 'File too large. Maximum size is 10MB.' }, { status: 400 })
    }

    // Convert to base64
    const arrayBuffer = await audioFile.arrayBuffer()
    const base64Audio = Buffer.from(arrayBuffer).toString('base64')

    // Determine MIME type
    let mimeType = audioFile.type || 'audio/mpeg'
    if (mimeType === 'audio/mp3') mimeType = 'audio/mpeg'

    // Transcribe with Gemini API
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: mimeType,
          data: base64Audio,
        },
      },
      {
        text: 'Transcribe this audio file accurately. Return ONLY the transcription text, nothing else. If the audio is unclear or empty, return "[No speech detected]".',
      },
    ])

    const transcript = result.response.text().trim()

    // Store transcript in database (NOT the audio file)
    const insertResult = await pool.query(
      'INSERT INTO transcripts (user_id, filename, transcript) VALUES ($1, $2, $3) RETURNING id, filename, transcript, created_at',
      [userId, audioFile.name, transcript]
    )

    return NextResponse.json({
      success: true,
      transcript: insertResult.rows[0],
    })
  } catch (error: unknown) {
    console.error('Transcription error:', error)
    const message = error instanceof Error ? error.message : 'Transcription failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
