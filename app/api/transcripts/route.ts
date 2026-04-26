import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import pool from '@/lib/db'
import { initializeDatabase } from '@/lib/init-db'

let dbInitialized = false

export async function GET() {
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

    const result = await pool.query(
      'SELECT id, filename, transcript, created_at FROM transcripts WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    )

    return NextResponse.json({ transcripts: result.rows })
  } catch (error: unknown) {
    console.error('Fetch transcripts error:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch transcripts'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
