import Database from 'better-sqlite3'
import path from 'path'
import { fileURLToPath } from 'url'
import type { Post, Room } from '../types.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, '../../data/feed.db')

// Initialize database connection
const db = new Database(dbPath)

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    code TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    image_id TEXT NOT NULL,
    image_path TEXT NOT NULL,
    position INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (room_code) REFERENCES rooms(code) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_posts_room ON posts(room_code);
`)

/**
 * Create a new collaboration room
 */
export function createRoom(code: string, name: string): Room {
    const createdAt = Date.now()

    db.prepare(`
    INSERT INTO rooms (code, name, created_at) VALUES (?, ?, ?)
  `).run(code, name, createdAt)

    return { code, name, posts: [], createdAt }
}

/**
 * Get a room by code with all its posts
 */
export function getRoom(code: string): Room | null {
    const room = db.prepare(`
    SELECT code, name, created_at as createdAt FROM rooms WHERE code = ?
  `).get(code) as { code: string; name: string; createdAt: number } | undefined

    if (!room) return null

    const posts = db.prepare(`
    SELECT id, image_id as imageId, image_path as imagePath, created_at as createdAt
    FROM posts WHERE room_code = ? ORDER BY position ASC
  `).all(code) as Post[]

    return { ...room, posts }
}

/**
 * Check if a room exists
 */
export function roomExists(code: string): boolean {
    const result = db.prepare(`SELECT 1 FROM rooms WHERE code = ?`).get(code)
    return !!result
}

/**
 * Add a post to a room
 */
export function addPost(roomCode: string, post: Omit<Post, 'createdAt'> & { createdAt?: number }): Post {
    const createdAt = post.createdAt || Date.now()

    // Get current max position
    const maxPos = db.prepare(`
    SELECT COALESCE(MAX(position), -1) as maxPos FROM posts WHERE room_code = ?
  `).get(roomCode) as { maxPos: number }

    db.prepare(`
    INSERT INTO posts (id, room_code, image_id, image_path, position, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(post.id, roomCode, post.imageId, post.imagePath, maxPos.maxPos + 1, createdAt)

    return { ...post, createdAt }
}

/**
 * Delete a post from a room
 */
export function deletePost(roomCode: string, postId: string): boolean {
    const result = db.prepare(`
    DELETE FROM posts WHERE room_code = ? AND id = ?
  `).run(roomCode, postId)

    return result.changes > 0
}

/**
 * Reorder posts in a room
 */
export function reorderPosts(roomCode: string, postIds: string[]): void {
    const updateStmt = db.prepare(`
    UPDATE posts SET position = ? WHERE room_code = ? AND id = ?
  `)

    const transaction = db.transaction(() => {
        postIds.forEach((id, index) => {
            updateStmt.run(index, roomCode, id)
        })
    })

    transaction()
}

/**
 * Get post by ID
 */
export function getPost(postId: string): (Post & { roomCode: string }) | null {
    const post = db.prepare(`
    SELECT id, room_code as roomCode, image_id as imageId, image_path as imagePath, created_at as createdAt
    FROM posts WHERE id = ?
  `).get(postId) as (Post & { roomCode: string }) | undefined

    return post || null
}

export default db
