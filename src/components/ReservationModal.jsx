import { useState } from 'react'

export default function ReservationModal({ isOpen, onClose, book, userName, onReservationCreated }) {
  const [notes, setNotes] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !book) return null

  // Calculate available copies
  const availableCopies = Math.max(0, book.total_copies - (book.reserved_copies || 0))
  const isUnavailable = availableCopies <= 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book_id: book.id,
          user_name: userName,
          notes: notes || `Reservation for ${book.title}`
        })
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create reservation')
      }

      const data = await response.json()
      alert('✅ Reservation request sent! The librarian will review it shortly.')
      onReservationCreated(data)
      onClose()
      setNotes('')
    } catch (err) {
      setError(err.message || 'Error creating reservation')
      console.error('Reservation error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  // Simplified modal: no date selection or calendar

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content reservation-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Reserve: {book.title}</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>

        <div className="reservation-details">
          <div className="book-summary">
            <div className="book-cover-small">
              {book.image ? (
                <img src={book.image} alt={book.title} />
              ) : book.coverUrl ? (
                <img src={book.coverUrl} alt={book.title} />
              ) : (
                <div className="cover-placeholder-small" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
                  {book.title.slice(0, 2).toUpperCase()}
                </div>
              )}
            </div>
            <div className="book-summary-info">
              <h3>{book.title}</h3>
              <p className="author">{book.author}</p>
              <p className="availability">
                <strong>{availableCopies}</strong> of <strong>{book.total_copies}</strong> copies available
              </p>
              {isUnavailable && (
                <p style={{ color: '#dc2626', fontWeight: 'bold', marginTop: '0.5rem' }}>
                  ❌ This book is currently unavailable. All copies are reserved.
                </p>
              )}
            </div>
          </div>

          <div className="reservation-status">
            <p className="status-info">
              ℹ️ Once you submit your reservation request, the librarian will review it and either <strong>accept</strong> or <strong>decline</strong> your request within 3 hours.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-form">
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <div className="form-group">
              <label>Reservation Details</label>
              <p className="small muted">librarian will assign return due date details.</p>
            </div>

            <div className="form-group">
              <label htmlFor="notes">Additional Notes (Optional)</label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any special requests or notes for the librarian..."
                className="form-textarea"
                rows="3"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button 
              type="submit" 
              disabled={isLoading || isUnavailable}
              className="modal-btn save"
              title={isUnavailable ? 'Book is unavailable' : 'Submit reservation request'}
            >
              {isLoading ? '⏳ Sending...' : isUnavailable ? '❌ Unavailable' : 'Confirm Reservation'}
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
        </form>
      </div>
    </div>
  )
}
