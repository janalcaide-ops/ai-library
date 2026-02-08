import { useState, useEffect } from 'react'

export default function ApproveReservationModal({ isOpen, onClose, appointment, onApprove }) {
  const [dueDate, setDueDate] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [book, setBook] = useState(null)
  const [bookLoading, setBookLoading] = useState(false)

  // Fetch book data to get cover image
  useEffect(() => {
    if (isOpen && appointment && appointment.book_id) {
      setBookLoading(true)
      fetch(`/api/books/${appointment.book_id}`)
        .then(res => res.json())
        .then(data => {
          setBook(data)
          setBookLoading(false)
        })
        .catch(err => {
          console.error('Error fetching book:', err)
          setBookLoading(false)
        })
    }
  }, [isOpen, appointment])

  if (!isOpen || !appointment) return null

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!dueDate) {
      setError('Please select a due date')
      return
    }

    setLoading(true)
    setError('')

    try {
      await onApprove(appointment.id, dueDate)
      onClose()
      setDueDate('')
    } catch (err) {
      setError(err.message || 'Error approving reservation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content approval-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Approve Book Reservation</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="approval-book-display">
          <div className="approval-book-cover">
            {bookLoading ? (
              <div className="cover-placeholder-approval" style={{ background: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                Loading...
              </div>
            ) : book?.image ? (
              <img src={book.image} alt={appointment.book_title} />
            ) : (
              <div className="cover-placeholder-approval" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
                {appointment.book_title?.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="approval-book-info">
            <h3>{appointment.book_title}</h3>
            <p className="student-info">
              Requested by: <strong>{appointment.user_name}</strong>
            </p>
            {appointment.notes && (
              <p className="student-notes">
                📝 <strong>Notes:</strong> {appointment.notes}
              </p>
            )}
          </div>
        </div>

        <div className="modal-form" style={{ padding: '0 1.75rem 1.75rem' }}>
          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="dueDate">Set Book Due Date *</label>
              <input
                id="dueDate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="form-input"
                required
              />
              <small className="form-hint">When should the student return this book?</small>
            </div>

            <div className="modal-footer" style={{ marginTop: '2rem', padding: 0, border: 'none', background: 'none', borderRadius: 0 }}>
              <button
                type="button"
                className="modal-btn cancel"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="modal-btn save"
                disabled={loading}
              >
                {loading ? 'Approving...' : 'Approve Reservation'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
