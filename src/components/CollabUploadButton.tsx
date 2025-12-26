import { useRef } from 'react'
import { useCollabStore } from '../store/collabStore'

/**
 * Upload button for collaboration mode
 */
export function CollabUploadButton() {
    const { uploadImage, roomCode } = useCollabStore()
    const inputRef = useRef<HTMLInputElement>(null)

    const handleClick = () => {
        inputRef.current?.click()
    }

    const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (files && files.length > 0) {
            for (const file of Array.from(files)) {
                await uploadImage(file)
            }
            e.target.value = ''
        }
    }

    if (!roomCode) return null

    return (
        <>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleChange}
                style={{ display: 'none' }}
                aria-label="Upload images"
            />
            <button type="button" className="upload-btn" onClick={handleClick}>
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                Add Posts
            </button>
        </>
    )
}
