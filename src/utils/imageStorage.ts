import { openDB, DBSchema, IDBPDatabase } from 'idb'

// Database schema definition
interface FeedDB extends DBSchema {
    images: {
        key: string
        value: {
            id: string
            blob: Blob
            createdAt: number
        }
    }
}

const DB_NAME = 'instagram-feed-preview'
const DB_VERSION = 1
const IMAGES_STORE = 'images'

let dbInstance: IDBPDatabase<FeedDB> | null = null

/**
 * Initialize and get the IndexedDB database instance
 * Uses singleton pattern to reuse connection
 */
export async function getDB(): Promise<IDBPDatabase<FeedDB>> {
    if (dbInstance) {
        return dbInstance
    }

    dbInstance = await openDB<FeedDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // Create images object store if it doesn't exist
            if (!db.objectStoreNames.contains(IMAGES_STORE)) {
                db.createObjectStore(IMAGES_STORE, { keyPath: 'id' })
            }
        },
    })

    return dbInstance
}

/**
 * Save an image blob to IndexedDB
 * @param id - Unique identifier for the image
 * @param blob - Image blob data
 */
export async function saveImage(id: string, blob: Blob): Promise<void> {
    const db = await getDB()
    await db.put(IMAGES_STORE, {
        id,
        blob,
        createdAt: Date.now(),
    })
}

/**
 * Retrieve an image blob from IndexedDB
 * @param id - Image identifier
 * @returns Image blob or null if not found
 */
export async function getImage(id: string): Promise<Blob | null> {
    const db = await getDB()
    const record = await db.get(IMAGES_STORE, id)
    return record?.blob ?? null
}

/**
 * Delete an image from IndexedDB
 * @param id - Image identifier to delete
 */
export async function deleteImage(id: string): Promise<void> {
    const db = await getDB()
    await db.delete(IMAGES_STORE, id)
}

/**
 * Get all stored images from IndexedDB
 * @returns Array of image records
 */
export async function getAllImages(): Promise<Array<{ id: string; blob: Blob; createdAt: number }>> {
    const db = await getDB()
    return db.getAll(IMAGES_STORE)
}

/**
 * Clear all images from IndexedDB
 */
export async function clearAllImages(): Promise<void> {
    const db = await getDB()
    await db.clear(IMAGES_STORE)
}
