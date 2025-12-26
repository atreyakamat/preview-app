import {
    DndContext,
    DragEndEvent,
    PointerSensor,
    TouchSensor,
    closestCenter,
    useSensor,
    useSensors,
    DragOverlay,
    DragStartEvent,
} from '@dnd-kit/core'
import {
    SortableContext,
    rectSortingStrategy,
} from '@dnd-kit/sortable'
import { useState } from 'react'
import { Post, useFeedStore } from '../store/feedStore'
import { PostCard } from './PostCard'

/**
 * Feed grid component with drag & drop reordering
 * Uses CSS Grid for 3-column Instagram-like layout
 */
export function FeedGrid() {
    const { posts, reorderPosts, getImageUrl } = useFeedStore()
    const [activeId, setActiveId] = useState<string | null>(null)

    // Configure sensors for both mouse and touch
    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8, // 8px movement before drag starts
            },
        }),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 150, // 150ms hold before drag starts on touch
                tolerance: 5, // 5px movement tolerance during delay
            },
        })
    )

    // Find the active post for drag overlay
    const activePost = activeId
        ? posts.find((p) => p.id === activeId)
        : null
    const activeImageUrl = activePost ? getImageUrl(activePost.imageId) : null

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string)
        // Add dragging class to body for global styles
        document.body.classList.add('dragging')
    }

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event

        setActiveId(null)
        document.body.classList.remove('dragging')

        if (over && active.id !== over.id) {
            const oldIndex = posts.findIndex((p) => p.id === active.id)
            const newIndex = posts.findIndex((p) => p.id === over.id)

            if (oldIndex !== -1 && newIndex !== -1) {
                reorderPosts(oldIndex, newIndex)
            }
        }
    }

    const handleDragCancel = () => {
        setActiveId(null)
        document.body.classList.remove('dragging')
    }

    // Empty state when no posts
    if (posts.length === 0) {
        return (
            <div className="empty-state">
                <svg
                    className="empty-state-icon"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="3" y1="9" x2="21" y2="9"></line>
                    <line x1="9" y1="21" x2="9" y2="9"></line>
                </svg>
                <h2 className="empty-state-title">Your Feed is Empty</h2>
                <p className="empty-state-text">
                    Upload images to preview how your Instagram feed will look.
                    Drag & drop to rearrange the order.
                </p>
            </div>
        )
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
        >
            <SortableContext items={posts.map((p) => p.id)} strategy={rectSortingStrategy}>
                <div className="feed-grid">
                    {posts.map((post: Post) => (
                        <PostCard key={post.id} post={post} />
                    ))}
                </div>
            </SortableContext>

            {/* Drag overlay for smooth animation */}
            <DragOverlay adjustScale={false}>
                {activeId && activeImageUrl ? (
                    <div className="post-card drag-overlay">
                        <img
                            src={activeImageUrl}
                            alt="Dragging"
                            draggable={false}
                        />
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    )
}
