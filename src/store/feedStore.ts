import { create } from 'zustand'
import { saveImage, getImage, deleteImage, clearAllImages } from '../utils/imageStorage'
import { generateId, createObjectURL, revokeObjectURL, arrayMove, compressImage, isValidImageFile } from '../utils/helpers'

// Post data structure
export interface Post {
    id: string
    imageId: string
    createdAt: number
}

// Store state and actions
interface FeedStore {
    posts: Post[]
    imageUrls: Map<string, string>
    isLoading: boolean
    addPost: (file: File) => Promise<void>
    addPosts: (files: File[]) => Promise<void>
    deletePost: (id: string) => Promise<void>
    clearAllPosts: () => Promise<void>
    reorderPosts: (oldIndex: number, newIndex: number) => void
    loadFromStorage: () => Promise<void>
    getImageUrl: (imageId: string) => string | undefined
}

// LocalStorage key for post order metadata
const POSTS_STORAGE_KEY = 'instagram-feed-posts'

/**
 * Save posts array to localStorage
 * Only stores metadata, images are in IndexedDB
 */
function savePostsToStorage(posts: Post[]): void {
    try {
        localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(posts))
    } catch (error) {
        console.error('Failed to save posts to localStorage:', error)
    }
}

/**
 * Load posts array from localStorage
 */
function loadPostsFromStorage(): Post[] {
    try {
        const stored = localStorage.getItem(POSTS_STORAGE_KEY)
        if (stored) {
            return JSON.parse(stored)
        }
    } catch (error) {
        console.error('Failed to load posts from localStorage:', error)
    }
    return []
}

/**
 * Zustand store for managing feed state
 */
export const useFeedStore = create<FeedStore>((set, get) => ({
    posts: [],
    imageUrls: new Map(),
    isLoading: true,

    /**
     * Add a single post from an uploaded file
     */
    addPost: async (file: File) => {
        if (!isValidImageFile(file)) {
            console.warn('Invalid image file type:', file.type)
            return
        }

        try {
            // Compress image before storing
            const compressedBlob = await compressImage(file)

            const id = generateId()
            const imageId = generateId()

            // Save to IndexedDB
            await saveImage(imageId, compressedBlob)

            // Create object URL for display
            const imageUrl = createObjectURL(compressedBlob)

            const newPost: Post = {
                id,
                imageId,
                createdAt: Date.now(),
            }

            set((state) => {
                const newPosts = [...state.posts, newPost]
                const newUrls = new Map(state.imageUrls)
                newUrls.set(imageId, imageUrl)

                // Persist to localStorage
                savePostsToStorage(newPosts)

                return { posts: newPosts, imageUrls: newUrls }
            })
        } catch (error) {
            console.error('Failed to add post:', error)
        }
    },

    /**
     * Add multiple posts from uploaded files
     */
    addPosts: async (files: File[]) => {
        const validFiles = files.filter(isValidImageFile)

        for (const file of validFiles) {
            await get().addPost(file)
        }
    },

    /**
     * Delete a post and its associated image
     */
    deletePost: async (id: string) => {
        const { posts, imageUrls } = get()
        const post = posts.find((p) => p.id === id)

        if (!post) return

        try {
            // Remove from IndexedDB
            await deleteImage(post.imageId)

            // Revoke object URL
            const url = imageUrls.get(post.imageId)
            if (url) {
                revokeObjectURL(url)
            }

            set((state) => {
                const newPosts = state.posts.filter((p) => p.id !== id)
                const newUrls = new Map(state.imageUrls)
                newUrls.delete(post.imageId)

                // Persist to localStorage
                savePostsToStorage(newPosts)

                return { posts: newPosts, imageUrls: newUrls }
            })
        } catch (error) {
            console.error('Failed to delete post:', error)
        }
    },

    /**
     * Clear all posts and images
     */
    clearAllPosts: async () => {
        const { imageUrls } = get()

        try {
            // Clear IndexedDB
            await clearAllImages()

            // Revoke all object URLs
            imageUrls.forEach((url) => {
                revokeObjectURL(url)
            })

            // Clear localStorage
            localStorage.removeItem(POSTS_STORAGE_KEY)

            set({ posts: [], imageUrls: new Map() })
        } catch (error) {
            console.error('Failed to clear all posts:', error)
        }
    },

    /**
     * Reorder posts via drag & drop
     */
    reorderPosts: (oldIndex: number, newIndex: number) => {
        set((state) => {
            const newPosts = arrayMove(state.posts, oldIndex, newIndex)

            // Persist new order to localStorage
            savePostsToStorage(newPosts)

            return { posts: newPosts }
        })
    },

    /**
     * Load posts and images from storage on app init
     */
    loadFromStorage: async () => {
        set({ isLoading: true })

        try {
            const storedPosts = loadPostsFromStorage()
            const newUrls = new Map<string, string>()
            const validPosts: Post[] = []

            // Load image blobs and create object URLs
            for (const post of storedPosts) {
                const blob = await getImage(post.imageId)
                if (blob) {
                    const url = createObjectURL(blob)
                    newUrls.set(post.imageId, url)
                    validPosts.push(post)
                }
            }

            // If some posts were invalid (missing images), update storage
            if (validPosts.length !== storedPosts.length) {
                savePostsToStorage(validPosts)
            }

            set({ posts: validPosts, imageUrls: newUrls, isLoading: false })
        } catch (error) {
            console.error('Failed to load from storage:', error)
            set({ isLoading: false })
        }
    },

    /**
     * Get the object URL for an image by ID
     */
    getImageUrl: (imageId: string) => {
        return get().imageUrls.get(imageId)
    },
}))
