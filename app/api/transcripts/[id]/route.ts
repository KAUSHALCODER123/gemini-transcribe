import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import pool from '@/lib/db'
import { initializeDatabase } from '@/lib/init-db'

let dbInitialized = false

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!dbInitialized) {
      await initializeDatabase()
      dbInitialized = true
    }

    const { id } = await params

    const result = await pool.query(
      'DELETE FROM transcripts WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, userId]
    )

    if (result.rowCount === 0) {
      return NextResponse.json({ error: 'Transcript not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Delete transcript error:', error)
    const message = error instanceof Error ? error.message : 'Failed to delete transcript'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
