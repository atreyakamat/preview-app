import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Post, useFeedStore } from '../store/feedStore'
import { useState } from 'react'

interface PostCardProps {
    post: Post
}

/**
 * Individual post card component with drag & drop support
 * Displays square image with delete button overlay
 */
export function PostCard({ post }: PostCardProps) {
    const { deletePost, getImageUrl } = useFeedStore()
    const [showDelete, setShowDelete] = useState(false)

    const imageUrl = getImageUrl(post.imageId)

    // dnd-kit sortable hook for drag & drop
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: post.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 100 : 'auto',
    }

    // Handle delete button click
    const handleDelete = async (e: React.MouseEvent) => {
        e.stopPropagation()
        e.preventDefault()
        await deletePost(post.id)
    }

    // Handle touch for mobile delete button visibility
    const handleTouchStart = () => {
        setShowDelete(true)
    }

    const handleTouchEnd = () => {
        // Delay hiding to allow tap on delete button
        setTimeout(() => setShowDelete(false), 2000)
    }

    if (!imageUrl) {
        return null
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`post-card ${showDelete ? 'show-delete' : ''}`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            {...attributes}
            {...listeners}
        >
            <img
                src={imageUrl}
                alt={`Post ${post.id}`}
                draggable={false}
            />
            <button
                className="delete-btn"
                onClick={handleDelete}
                onPointerDown={(e) => e.stopPropagation()}
                aria-label="Delete post"
                type="button"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>
    )
}
