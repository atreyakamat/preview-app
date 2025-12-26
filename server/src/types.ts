// Shared types between server and client

export interface Post {
    id: string
    imageId: string
    imagePath: string
    createdAt: number
}

export interface Room {
    code: string
    name: string
    posts: Post[]
    createdAt: number
}

// Socket.IO event types
export interface ServerToClientEvents {
    'room-state': (room: Room) => void
    'post-added': (post: Post) => void
    'post-deleted': (postId: string) => void
    'posts-reordered': (postIds: string[]) => void
    'user-count': (count: number) => void
    'error': (message: string) => void
}

export interface ClientToServerEvents {
    'join-room': (code: string) => void
    'leave-room': () => void
    'reorder-posts': (postIds: string[]) => void
    'delete-post': (postId: string) => void
}
