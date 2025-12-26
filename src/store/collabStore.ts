import { create } from 'zustand'
import { io, Socket } from 'socket.io-client'

// Types matching server
interface Post {
    id: string
    imageId: string
    imagePath: string
    createdAt: number
}

interface Room {
    code: string
    name: string
    posts: Post[]
    createdAt: number
}

interface CollabStore {
    // Connection state
    socket: Socket | null
    isConnected: boolean
    isConnecting: boolean

    // Room state
    roomCode: string | null
    roomName: string | null
    posts: Post[]
    userCount: number
    error: string | null

    // Actions
    connect: () => void
    disconnect: () => void
    createRoom: (name?: string) => Promise<string | null>
    joinRoom: (code: string) => Promise<boolean>
    leaveRoom: () => void
    uploadImage: (file: File) => Promise<void>
    deletePost: (postId: string) => Promise<void>
    reorderPosts: (oldIndex: number, newIndex: number) => void
    clearError: () => void
}

const SERVER_URL = 'http://localhost:3001'

/**
 * Collaboration store for real-time feed sharing
 */
export const useCollabStore = create<CollabStore>((set, get) => ({
    socket: null,
    isConnected: false,
    isConnecting: false,
    roomCode: null,
    roomName: null,
    posts: [],
    userCount: 0,
    error: null,

    /**
     * Connect to the Socket.IO server
     */
    connect: () => {
        const { socket } = get()
        if (socket?.connected) return

        set({ isConnecting: true, error: null })

        const newSocket = io(SERVER_URL, {
            transports: ['websocket', 'polling']
        })

        newSocket.on('connect', () => {
            set({ isConnected: true, isConnecting: false })
            console.log('Connected to collaboration server')
        })

        newSocket.on('disconnect', () => {
            set({ isConnected: false })
            console.log('Disconnected from collaboration server')
        })

        newSocket.on('room-state', (room: Room) => {
            set({
                roomCode: room.code,
                roomName: room.name,
                posts: room.posts
            })
        })

        newSocket.on('post-added', (post: Post) => {
            set((state) => ({
                posts: [...state.posts, post]
            }))
        })

        newSocket.on('post-deleted', (postId: string) => {
            set((state) => ({
                posts: state.posts.filter((p) => p.id !== postId)
            }))
        })

        newSocket.on('posts-reordered', (postIds: string[]) => {
            set((state) => {
                // Reorder posts based on received order
                const postMap = new Map(state.posts.map((p) => [p.id, p]))
                const reordered = postIds
                    .map((id) => postMap.get(id))
                    .filter((p): p is Post => p !== undefined)
                return { posts: reordered }
            })
        })

        newSocket.on('user-count', (count: number) => {
            set({ userCount: count })
        })

        newSocket.on('error', (message: string) => {
            set({ error: message })
        })

        set({ socket: newSocket })
    },

    /**
     * Disconnect from server
     */
    disconnect: () => {
        const { socket } = get()
        if (socket) {
            socket.disconnect()
            set({
                socket: null,
                isConnected: false,
                roomCode: null,
                roomName: null,
                posts: [],
                userCount: 0
            })
        }
    },

    /**
     * Create a new collaboration room
     */
    createRoom: async (name?: string) => {
        const { socket } = get()

        try {
            const response = await fetch(`${SERVER_URL}/api/rooms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: name || 'My Feed' })
            })

            if (!response.ok) {
                throw new Error('Failed to create room')
            }

            const room: Room = await response.json()

            // Join the room via socket
            if (socket?.connected) {
                socket.emit('join-room', room.code)
            }

            set({
                roomCode: room.code,
                roomName: room.name,
                posts: room.posts
            })

            return room.code
        } catch (error) {
            console.error('Create room error:', error)
            set({ error: 'Failed to create room' })
            return null
        }
    },

    /**
     * Join an existing room by code
     */
    joinRoom: async (code: string) => {
        const { socket } = get()
        const upperCode = code.toUpperCase()

        try {
            // Verify room exists
            const response = await fetch(`${SERVER_URL}/api/rooms/${upperCode}`)
            if (!response.ok) {
                set({ error: 'Room not found' })
                return false
            }

            // Join via socket
            if (socket?.connected) {
                socket.emit('join-room', upperCode)
                return true
            } else {
                set({ error: 'Not connected to server' })
                return false
            }
        } catch (error) {
            console.error('Join room error:', error)
            set({ error: 'Failed to join room' })
            return false
        }
    },

    /**
     * Leave current room
     */
    leaveRoom: () => {
        const { socket } = get()
        if (socket?.connected) {
            socket.emit('leave-room')
        }
        set({
            roomCode: null,
            roomName: null,
            posts: [],
            userCount: 0
        })
    },

    /**
     * Upload image to current room
     */
    uploadImage: async (file: File) => {
        const { roomCode } = get()
        if (!roomCode) {
            set({ error: 'Not in a room' })
            return
        }

        try {
            const formData = new FormData()
            formData.append('image', file)

            const response = await fetch(`${SERVER_URL}/api/rooms/${roomCode}/upload`, {
                method: 'POST',
                body: formData
            })

            if (!response.ok) {
                throw new Error('Upload failed')
            }

            // Post will be added via socket event
        } catch (error) {
            console.error('Upload error:', error)
            set({ error: 'Failed to upload image' })
        }
    },

    /**
     * Delete a post from current room
     */
    deletePost: async (postId: string) => {
        const { roomCode, socket } = get()
        if (!roomCode) return

        try {
            // Emit via socket for real-time sync
            socket?.emit('delete-post', postId)

            // Also call REST API for persistence
            await fetch(`${SERVER_URL}/api/rooms/${roomCode}/posts/${postId}`, {
                method: 'DELETE'
            })
        } catch (error) {
            console.error('Delete error:', error)
        }
    },

    /**
     * Reorder posts and broadcast to other clients
     */
    reorderPosts: (oldIndex: number, newIndex: number) => {
        const { posts, socket } = get()

        // Move item in array
        const newPosts = [...posts]
        const [removed] = newPosts.splice(oldIndex, 1)
        newPosts.splice(newIndex, 0, removed)

        // Update local state immediately
        set({ posts: newPosts })

        // Broadcast new order to other clients
        const postIds = newPosts.map((p) => p.id)
        socket?.emit('reorder-posts', postIds)
    },

    /**
     * Clear error message
     */
    clearError: () => set({ error: null })
}))
