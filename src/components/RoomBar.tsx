import { useState, useEffect } from 'react'
import { useCollabStore } from '../store/collabStore'

/**
 * Room bar component for creating/joining collaboration rooms
 */
export function RoomBar() {
    const {
        connect,
        isConnected,
        isConnecting,
        roomCode,
        roomName,
        userCount,
        error,
        createRoom,
        joinRoom,
        leaveRoom,
        clearError
    } = useCollabStore()

    const [joinCode, setJoinCode] = useState('')
    const [isJoining, setIsJoining] = useState(false)
    const [showJoinInput, setShowJoinInput] = useState(false)

    // Connect to server on mount
    useEffect(() => {
        connect()
    }, [connect])

    const handleCreateRoom = async () => {
        await createRoom()
    }

    const handleJoinRoom = async () => {
        if (!joinCode.trim()) return
        setIsJoining(true)
        const success = await joinRoom(joinCode.trim())
        setIsJoining(false)
        if (success) {
            setJoinCode('')
            setShowJoinInput(false)
        }
    }

    const handleLeaveRoom = () => {
        leaveRoom()
    }

    const copyRoomCode = () => {
        if (roomCode) {
            navigator.clipboard.writeText(roomCode)
        }
    }

    // Not connected state
    if (!isConnected) {
        return (
            <div className="room-bar">
                <div className="room-bar-content">
                    {isConnecting ? (
                        <span className="room-status">Connecting...</span>
                    ) : (
                        <span className="room-status">Offline</span>
                    )}
                </div>
            </div>
        )
    }

    // In a room
    if (roomCode) {
        return (
            <div className="room-bar room-bar-active">
                <div className="room-bar-content">
                    <div className="room-info">
                        <span className="room-name">{roomName}</span>
                        <button
                            className="room-code-btn"
                            onClick={copyRoomCode}
                            title="Click to copy"
                        >
                            {roomCode}
                        </button>
                    </div>
                    <div className="room-actions">
                        <span className="user-count">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                                <circle cx="9" cy="7" r="4"></circle>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                            </svg>
                            {userCount}
                        </span>
                        <button className="leave-btn" onClick={handleLeaveRoom}>
                            Leave
                        </button>
                    </div>
                </div>
                {error && (
                    <div className="room-error" onClick={clearError}>
                        {error}
                    </div>
                )}
            </div>
        )
    }

    // Not in a room - show create/join options
    return (
        <div className="room-bar">
            <div className="room-bar-content">
                {showJoinInput ? (
                    <div className="join-form">
                        <input
                            type="text"
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                            placeholder="Enter room code"
                            maxLength={8}
                            className="join-input"
                            disabled={isJoining}
                        />
                        <button
                            className="join-btn"
                            onClick={handleJoinRoom}
                            disabled={isJoining || !joinCode.trim()}
                        >
                            {isJoining ? '...' : 'Join'}
                        </button>
                        <button
                            className="cancel-btn"
                            onClick={() => {
                                setShowJoinInput(false)
                                setJoinCode('')
                            }}
                        >
                            ✕
                        </button>
                    </div>
                ) : (
                    <div className="room-options">
                        <button className="create-room-btn" onClick={handleCreateRoom}>
                            Create Room
                        </button>
                        <span className="divider">or</span>
                        <button
                            className="join-room-btn"
                            onClick={() => setShowJoinInput(true)}
                        >
                            Join Room
                        </button>
                    </div>
                )}
            </div>
            {error && (
                <div className="room-error" onClick={clearError}>
                    {error}
                </div>
            )}
        </div>
    )
}
