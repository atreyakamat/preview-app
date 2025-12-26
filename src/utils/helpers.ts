/**
 * Generate a unique ID for posts
 * Uses timestamp + random string for uniqueness
 */
export function generateId(): string {
    const timestamp = Date.now().toString(36)
    const randomPart = Math.random().toString(36).substring(2, 9)
    return `${timestamp}-${randomPart}`
}

/**
 * Create an object URL from a Blob
 * @param blob - Blob to create URL for
 * @returns Object URL string
 */
export function createObjectURL(blob: Blob): string {
    return URL.createObjectURL(blob)
}

/**
 * Revoke an object URL to free memory
 * @param url - Object URL to revoke
 */
export function revokeObjectURL(url: string): void {
    URL.revokeObjectURL(url)
}

/**
 * Move an item in an array from one index to another
 * Used for drag & drop reordering
 * @param array - Array to modify
 * @param from - Source index
 * @param to - Destination index
 * @returns New array with item moved
 */
export function arrayMove<T>(array: T[], from: number, to: number): T[] {
    const result = [...array]
    const [removed] = result.splice(from, 1)
    result.splice(to, 0, removed)
    return result
}

/**
 * Validate if a file is an acceptable image type
 * @param file - File to validate
 * @returns true if file is a valid image
 */
export function isValidImageFile(file: File): boolean {
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/heic', 'image/heif']
    return validTypes.includes(file.type)
}

/**
 * Compress an image file to reduce storage size
 * Uses canvas to resize and compress
 * @param file - Original image file
 * @param maxSize - Maximum dimension (width or height)
 * @param quality - JPEG quality (0-1)
 * @returns Compressed image blob
 */
export async function compressImage(
    file: File,
    maxSize: number = 1200,
    quality: number = 0.85
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        const img = new Image()
        const url = URL.createObjectURL(file)

        img.onload = () => {
            URL.revokeObjectURL(url)

            // Calculate new dimensions maintaining aspect ratio
            let { width, height } = img
            if (width > maxSize || height > maxSize) {
                if (width > height) {
                    height = Math.round((height / width) * maxSize)
                    width = maxSize
                } else {
                    width = Math.round((width / height) * maxSize)
                    height = maxSize
                }
            }

            // Create canvas and draw resized image
            const canvas = document.createElement('canvas')
            canvas.width = width
            canvas.height = height

            const ctx = canvas.getContext('2d')
            if (!ctx) {
                reject(new Error('Failed to get canvas context'))
                return
            }

            ctx.drawImage(img, 0, 0, width, height)

            // Convert to blob
            canvas.toBlob(
                (blob) => {
                    if (blob) {
                        resolve(blob)
                    } else {
                        reject(new Error('Failed to create blob'))
                    }
                },
                'image/jpeg',
                quality
            )
        }

        img.onerror = () => {
            URL.revokeObjectURL(url)
            reject(new Error('Failed to load image'))
        }

        img.src = url
    })
}
