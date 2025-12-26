import { useEffect } from 'react'
import { useFeedStore } from '../store/feedStore'
import { useCollabStore } from '../store/collabStore'
import { FeedGrid } from '../components/FeedGrid'
import { CollabFeedGrid } from '../components/CollabFeedGrid'
import { BottomToolbar } from '../components/BottomToolbar'
import { CollabUploadButton } from '../components/CollabUploadButton'
import { RoomBar } from '../components/RoomBar'

/**
 * Home page - supports both solo and collaboration modes
 */
export function Home() {
    const { isLoading, loadFromStorage } = useFeedStore()
    const { roomCode, isConnected } = useCollabStore()

    // Load local posts on mount (for solo mode)
    useEffect(() => {
        loadFromStorage()
    }, [loadFromStorage])

    const isCollabMode = isConnected && roomCode

    if (isLoading && !isCollabMode) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="loading-spinner"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#fafafa]">
            <header className="app-header">
                <h1>Feed Preview</h1>
            </header>

            {/* Collaboration room bar */}
            <RoomBar />

            <main>
                {isCollabMode ? <CollabFeedGrid /> : <FeedGrid />}
            </main>

            {isCollabMode ? (
                <div className="bottom-toolbar">
                    <CollabUploadButton />
                </div>
            ) : (
                <BottomToolbar />
            )}
        </div>
    )
}

