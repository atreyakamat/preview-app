import type { Server, Socket } from 'socket.io'
import type { ServerToClientEvents, ClientToServerEvents } from '../types.js'
import { getRoom, reorderPosts, deletePost } from '../db/database.js'

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents>
type TypedServer = Server<ClientToServerEvents, ServerToClientEvents>

// Track socket-to-room mapping
const socketRooms = new Map<string, string>()

/**
 * Get count of users in a room
 */
function getRoomUserCount(io: TypedServer, roomCode: string): number {
    const room = io.sockets.adapter.rooms.get(roomCode)
    return room ? room.size : 0
}

/**
 * Broadcast user count to all clients in a room
 */
function broadcastUserCount(io: TypedServer, roomCode: string): void {
    const count = getRoomUserCount(io, roomCode)
    io.to(roomCode).emit('user-count', count)
}

/**
 * Set up Socket.IO event handlers
 */
export function setupSocketHandlers(io: TypedServer): void {
    io.on('connection', (socket: TypedSocket) => {
        console.log(`Client connected: ${socket.id}`)

        // Handle joining a room
        socket.on('join-room', (code: string) => {
            // Leave previous room if any
            const previousRoom = socketRooms.get(socket.id)
            if (previousRoom) {
                socket.leave(previousRoom)
                broadcastUserCount(io, previousRoom)
            }

            // Check if room exists
            const room = getRoom(code)
            if (!room) {
                socket.emit('error', 'Room not found')
                return
            }

            // Join the new room
            socket.join(code)
            socketRooms.set(socket.id, code)

            // Send current room state to the joining client
            socket.emit('room-state', room)

            // Broadcast updated user count
            broadcastUserCount(io, code)

            console.log(`Client ${socket.id} joined room: ${code}`)
        })

        // Handle leaving a room
        socket.on('leave-room', () => {
            const roomCode = socketRooms.get(socket.id)
            if (roomCode) {
                socket.leave(roomCode)
                socketRooms.delete(socket.id)
                broadcastUserCount(io, roomCode)
                console.log(`Client ${socket.id} left room: ${roomCode}`)
            }
        })

        // Handle post reordering
        socket.on('reorder-posts', (postIds: string[]) => {
            const roomCode = socketRooms.get(socket.id)
            if (!roomCode) {
                socket.emit('error', 'Not in a room')
                return
            }

            try {
                // Update database
                reorderPosts(roomCode, postIds)

                // Broadcast to all other clients in the room
                socket.to(roomCode).emit('posts-reordered', postIds)
            } catch (error) {
                console.error('Reorder error:', error)
                socket.emit('error', 'Failed to reorder posts')
            }
        })

        // Handle post deletion
        socket.on('delete-post', (postId: string) => {
            const roomCode = socketRooms.get(socket.id)
            if (!roomCode) {
                socket.emit('error', 'Not in a room')
                return
            }

            try {
                const deleted = deletePost(roomCode, postId)
                if (deleted) {
                    // Broadcast to all other clients in the room
                    socket.to(roomCode).emit('post-deleted', postId)
                }
            } catch (error) {
                console.error('Delete error:', error)
                socket.emit('error', 'Failed to delete post')
            }
        })

        // Handle disconnection
        socket.on('disconnect', () => {
            const roomCode = socketRooms.get(socket.id)
            if (roomCode) {
                socketRooms.delete(socket.id)
                broadcastUserCount(io, roomCode)
            }
            console.log(`Client disconnected: ${socket.id}`)
        })
    })
}
