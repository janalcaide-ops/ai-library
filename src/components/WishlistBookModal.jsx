import { useState } from 'react'
import WishlistRemoveConfirmModal from './WishlistRemoveConfirmModal'

export default function WishlistBookModal({ isOpen, onClose, book, userName, onRemoved, onGoToCatalog }) {
  const [isRemoving, setIsRemoving] = useState(false)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)

  if (!isOpen || !book) return null

  const handleRemoveFromWishlist = async () => {
    if (!userName) {
      alert('Please login to remove from wishlist')
      return
    }
    
    setIsRemoving(true)
    try {
      const response = await fetch(`/api/books/${book.id}/wishlist/remove`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userName })
      })
      
      if (response.ok) {
        onRemoved(book.id)
        onClose()
      } else {
        alert('Error removing from wishlist')
      }
    } catch (err) {
      alert('Error: ' + err.message)
    } finally {
      setIsRemoving(false)
      setShowRemoveConfirm(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wishlist-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{book.title}</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="book-view-details">
          <div className="book-cover-large">
            {book.image ? (
              <img src={book.image} alt={book.title} />
            ) : book.coverUrl ? (
              <img src={book.coverUrl} alt={book.title} />
            ) : (
              <div className="cover-placeholder-large" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
                {book.title.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="book-details-view">
            <p><strong>Author:</strong> {book.author || 'Unknown'}</p>
            {book.subject && <p><strong>Subject:</strong> {book.subject}</p>}
            {book.department && <p><strong>Department:</strong> {book.department}</p>}
            {book.gradeLevel && <p><strong>Grade Level:</strong> {book.gradeLevel}</p>}
            {book.description && (
              <p><strong>Description:</strong> <br/>{book.description}</p>
            )}
            <div className="book-availability-info">
              <p>
                <strong>Available Copies:</strong> {Math.max(0, book.total_copies - (book.reserved_copies || 0))} of {book.total_copies}
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer wishlist-modal-footer">
          <div className="modal-actions wishlist-actions">
            {Math.max(0, book.total_copies - (book.reserved_copies || 0)) > 0 && (
              <button
                onClick={() => {
                  if (onGoToCatalog) onGoToCatalog(book)
                  else onClose()
                }}
                className="modal-btn save"
              >
                Available
              </button>
            )}

            <button onClick={onClose} className="modal-btn cancel">
              Close
            </button>

            <button 
              onClick={() => setShowRemoveConfirm(true)}
              disabled={isRemoving}
              className="modal-btn danger"
            >
              {isRemoving ? 'Removing...' : '❌ Remove'}
            </button>
          </div>
        </div>
      </div>

      <WishlistRemoveConfirmModal
        isOpen={showRemoveConfirm}
        onClose={() => setShowRemoveConfirm(false)}
        bookTitle={book.title}
        onConfirm={handleRemoveFromWishlist}
      />
    </div>
  )
}
