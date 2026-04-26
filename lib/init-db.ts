import pool from './db'

export async function initializeDatabase() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transcripts (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        transcript TEXT NOT NULL,
        duration TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `)
    console.log('Database initialized: transcripts table ready')
  } catch (error) {
    console.error('Database initialization error:', error)
    throw error
  }
}
