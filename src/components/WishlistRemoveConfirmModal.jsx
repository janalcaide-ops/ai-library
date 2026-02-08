import { useState } from 'react'

export default function WishlistRemoveConfirmModal({ isOpen, onClose, bookTitle, onConfirm }) {
  const [isLoading, setIsLoading] = useState(false)

  const handleConfirm = async () => {
    setIsLoading(true)
    try {
      await onConfirm()
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wishlist-remove-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Remove from Wishlist?</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body wishlist-remove-body">
          <div className="warning-icon">⚠️</div>
          <p className="remove-title">Remove "{bookTitle}" from wishlist?</p>
          <p className="remove-subtitle">
            You won't receive notifications about this book anymore.
          </p>
        </div>

        <div className="modal-footer">
          <button 
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="modal-btn danger"
          >
            {isLoading ? '⏳ Removing...' : '❌ Yes, Remove'}
          </button>
          <button 
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="modal-btn cancel"
          >
            Keep in Wishlist
          </button>
        </div>
      </div>
    </div>
  )
}
