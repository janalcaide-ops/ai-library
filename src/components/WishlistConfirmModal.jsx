import { useState } from 'react'

export default function WishlistConfirmModal({ isOpen, onClose, book, userName, onConfirm }) {
  const [isLoading, setIsLoading] = useState(false)

  const handleConfirm = async () => {
    if (!book || !userName) return
    
    setIsLoading(true)
    try {
      const response = await fetch(`/api/books/${book.id}/wishlist/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName })
      })

      if (!response.ok) {
        throw new Error('Failed to add to wishlist')
      }

      const data = await response.json()
      onConfirm(data)
      onClose()
    } catch (err) {
      alert('Error: ' + err.message)
      onClose()
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen || !book) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wishlist-confirm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add to Wishlist?</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body wishlist-confirm-body">
          <div className="book-cover-confirm">
            {book.image ? (
              <img src={book.image} alt={book.title} />
            ) : book.coverUrl ? (
              <img src={book.coverUrl} alt={book.title} />
            ) : (
              <div className="cover-placeholder-confirm" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
                {book.title.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <p className="confirm-title">Add "{book.title}" to your wishlist?</p>
          <p className="confirm-subtitle">
            You'll be notified when this book becomes available.
          </p>
        </div>

        <div className="modal-footer">
          <button 
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="modal-btn save"
          >
            {isLoading ? 'Adding...' : 'Add to Wishlist'}
          </button>
          <button 
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="modal-btn cancel"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
