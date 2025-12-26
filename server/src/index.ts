import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server } from 'socket.io'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { createApiRouter } from './routes/api.js'
import { setupSocketHandlers } from './socket/handlers.js'
import type { ServerToClientEvents, ClientToServerEvents } from './types.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Ensure data directory exists
const dataDir = path.join(__dirname, '../data')
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
}

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads')
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
}

// Initialize Express app
const app = express()
const httpServer = createServer(app)

// Initialize Socket.IO with CORS
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
        origin: ['http://localhost:5173', 'http://localhost:3000'],
        methods: ['GET', 'POST', 'DELETE']
    }
})

// Middleware
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:3000']
}))
app.use(express.json())

// Serve uploaded files statically
app.use('/uploads', express.static(uploadsDir))

// API routes
app.use('/api', createApiRouter(io))

// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: Date.now() })
})

// Set up Socket.IO handlers
setupSocketHandlers(io)

// Start server
const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
    console.log(`   Socket.IO enabled for real-time collaboration`)
})
