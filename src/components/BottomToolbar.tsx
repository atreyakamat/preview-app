import { useFeedStore } from '../store/feedStore'
import { UploadButton } from './UploadButton'

/**
 * Bottom toolbar component with upload and clear actions
 * Fixed position on mobile, static on desktop
 */
export function BottomToolbar() {
    const { posts, clearAllPosts } = useFeedStore()

    const handleClearAll = async () => {
        if (posts.length === 0) return

        // Confirm before clearing
        if (window.confirm('Clear all posts? This cannot be undone.')) {
            await clearAllPosts()
        }
    }

    return (
        <div className="bottom-toolbar">
            <UploadButton />
            {posts.length > 0 && (
                <button
                    type="button"
                    className="clear-btn"
                    onClick={handleClearAll}
                >
                    Clear All
                </button>
            )}
        </div>
    )
}
