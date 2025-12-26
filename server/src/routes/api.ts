import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { nanoid } from 'nanoid'
import { createRoom, getRoom, roomExists, addPost, deletePost, getPost } from '../db/database.js'
import type { Server } from 'socket.io'
import type { ServerToClientEvents, ClientToServerEvents } from '../types.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadsDir = path.join(__dirname, '../../uploads')

// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir)
    },
    filename: (_req, file, cb) => {
        const uniqueId = nanoid(10)
        const ext = path.extname(file.originalname)
        cb(null, `${uniqueId}${ext}`)
    }
})

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter: (_req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true)
        } else {
            cb(new Error('Invalid file type'))
        }
    }
})

/**
 * Create API router with Socket.IO reference for real-time updates
 */
export function createApiRouter(io: Server<ClientToServerEvents, ServerToClientEvents>): Router {
    const router = Router()

    /**
     * POST /api/rooms - Create a new collaboration room
     */
    router.post('/rooms', (req, res) => {
        try {
            const name = req.body.name || 'Untitled Feed'
            const code = nanoid(8).toUpperCase() // 8-char room code

            const room = createRoom(code, name)

            res.status(201).json(room)
        } catch (error) {
            console.error('Create room error:', error)
            res.status(500).json({ error: 'Failed to create room' })
        }
    })

    /**
     * GET /api/rooms/:code - Get room data
     */
    router.get('/rooms/:code', (req, res) => {
        try {
            const { code } = req.params
            const room = getRoom(code.toUpperCase())

            if (!room) {
                res.status(404).json({ error: 'Room not found' })
                return
            }

            res.json(room)
        } catch (error) {
            console.error('Get room error:', error)
            res.status(500).json({ error: 'Failed to get room' })
        }
    })

    /**
     * POST /api/rooms/:code/upload - Upload image to room
     */
    router.post('/rooms/:code/upload', upload.single('image'), (req, res) => {
        try {
            const { code } = req.params
            const upperCode = code.toUpperCase()

            if (!roomExists(upperCode)) {
                res.status(404).json({ error: 'Room not found' })
                return
            }

            if (!req.file) {
                res.status(400).json({ error: 'No image provided' })
                return
            }

            const postId = nanoid(12)
            const imageId = nanoid(12)
            const imagePath = `/uploads/${req.file.filename}`

            const post = addPost(upperCode, {
                id: postId,
                imageId,
                imagePath
            })

            // Broadcast to all clients in the room
            io.to(upperCode).emit('post-added', post)

            res.status(201).json(post)
        } catch (error) {
            console.error('Upload error:', error)
            res.status(500).json({ error: 'Failed to upload image' })
        }
    })

    /**
     * DELETE /api/rooms/:code/posts/:postId - Delete a post
     */
    router.delete('/rooms/:code/posts/:postId', (req, res) => {
        try {
            const { code, postId } = req.params
            const upperCode = code.toUpperCase()

            const post = getPost(postId)
            if (!post) {
                res.status(404).json({ error: 'Post not found' })
                return
            }

            // Delete the image file
            const imagePath = path.join(__dirname, '../..', post.imagePath)
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath)
            }

            const deleted = deletePost(upperCode, postId)
            if (!deleted) {
                res.status(404).json({ error: 'Post not found' })
                return
            }

            // Broadcast to all clients in the room
            io.to(upperCode).emit('post-deleted', postId)

            res.status(204).send()
        } catch (error) {
            console.error('Delete error:', error)
            res.status(500).json({ error: 'Failed to delete post' })
        }
    })

    return router
}
