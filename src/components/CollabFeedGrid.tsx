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
    useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import { useCollabStore } from '../store/collabStore'

const SERVER_URL = 'http://localhost:3001'

interface Post {
    id: string
    imageId: string
    imagePath: string
    createdAt: number
}

/**
 * Sortable post card for collaboration mode
 */
function CollabPostCard({ post }: { post: Post }) {
    const { deletePost } = useCollabStore()
    const [showDelete, setShowDelete] = useState(false)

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

    const handleDelete = async (e: React.MouseEvent) => {
        e.stopPropagation()
        e.preventDefault()
        await deletePost(post.id)
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`post-card ${showDelete ? 'show-delete' : ''}`}
            onTouchStart={() => setShowDelete(true)}
            onTouchEnd={() => setTimeout(() => setShowDelete(false), 2000)}
            {...attributes}
            {...listeners}
        >
            <img
                src={`${SERVER_URL}${post.imagePath}`}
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

/**
 * Collaborative feed grid with real-time sync
 */
export function CollabFeedGrid() {
    const { posts, reorderPosts } = useCollabStore()
    const [activeId, setActiveId] = useState<string | null>(null)

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        }),
        useSensor(TouchSensor, {
            activationConstraint: { delay: 150, tolerance: 5 },
        })
    )

    const activePost = activeId ? posts.find((p) => p.id === activeId) : null

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string)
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
                <h2 className="empty-state-title">Room is Empty</h2>
                <p className="empty-state-text">
                    Upload images to share with your team. Everyone in the room can see and rearrange posts.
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
                    {posts.map((post) => (
                        <CollabPostCard key={post.id} post={post} />
                    ))}
                </div>
            </SortableContext>

            <DragOverlay adjustScale={false}>
                {activeId && activePost ? (
                    <div className="post-card drag-overlay">
                        <img
                            src={`${SERVER_URL}${activePost.imagePath}`}
                            alt="Dragging"
                            draggable={false}
                        />
                    </div>
                ) : null}
            </DragOverlay>
        </DndContext>
    )
}
