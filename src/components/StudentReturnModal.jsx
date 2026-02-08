import { useState } from 'react'

export default function StudentReturnModal({ isOpen, onClose, borrowedBooks, userName, onReturnRequested, onAddNotification }) {
  const [selectedBook, setSelectedBook] = useState(null)
  const [condition, setCondition] = useState('good')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSelectBook = (book) => {
    setSelectedBook(book)
    setCondition('good')
    setNotes('')
    setError('')
  }

  const handleRequestReturn = async () => {
    if (!selectedBook) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/books/return-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          borrow_id: selectedBook.id,
          book_id: selectedBook.book_id,
          user_name: userName,
          condition,
          notes
        })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to request return')
      }

      if (onAddNotification) {
        onAddNotification(`Return request submitted for "${selectedBook.book_title}". Waiting for librarian approval.`, 'info')
      }

      onReturnRequested(selectedBook.id)
      setSelectedBook(null)
      setCondition('good')
      setNotes('')
      onClose()
    } catch (err) {
      setError(err.message || 'Error requesting return')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content return-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Return Book Request</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          {error && <div className="error-message">{error}</div>}

          {!selectedBook ? (
            <>
              <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                Select a borrowed book to request return:
              </p>
              {borrowedBooks && borrowedBooks.length > 0 ? (
                <div className="borrowed-books-list">
                  {borrowedBooks.map(book => (
                    <div key={book.id} className="borrowed-book-item">
                      <div style={{display: 'flex', gap: '0.75rem', alignItems: 'center'}}>
                        <div className="borrowed-book-thumb">
                          {(book.image || book.coverUrl) ? (
                            <img src={book.image || book.coverUrl} alt={book.book_title} />
                          ) : (
                            <div className="cover-placeholder-small">{(book.book_title || 'B').slice(0,2).toUpperCase()}</div>
                          )}
                        </div>
                        <div className="borrowed-book-info">
                          <h3 className="borrowed-book-title">{book.book_title}</h3>
                          <p className="borrowed-book-author">By {book.book_author || 'Unknown'}</p>
                          <p className="borrowed-book-due">Due: {new Date(book.due_date).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleSelectBook(book)}
                        className="action-btn small"
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-results">No borrowed books to return</p>
              )}
            </>
          ) : (
            <div className="return-form-display return-form-grid">
              <div className="return-form-left">
                <div className="selected-book-image">
                  {(selectedBook.image || selectedBook.coverUrl) ? (
                    <img src={selectedBook.image || selectedBook.coverUrl} alt={selectedBook.book_title} />
                  ) : (
                    <div className="cover-placeholder-large">{(selectedBook.book_title || 'B').slice(0,2).toUpperCase()}</div>
                  )}
                </div>
                <div className="selected-return-summary">
                  <h3 className="selected-return-title">{selectedBook.book_title}</h3>
                  <p className="selected-return-author">By {selectedBook.book_author || 'Unknown'}</p>
                  <p className="selected-return-due">Due: {new Date(selectedBook.due_date).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="return-form-right">
                <div className="form-group">
                  <label>Book Condition *</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="form-input"
                    style={{ marginBottom: 0 }}
                  >
                    <option value="excellent">Excellent - No damage</option>
                    <option value="good">Good - Minor wear</option>
                    <option value="fair">Fair - Some damage</option>
                    <option value="poor">Poor - Significant damage</option>
                  </select>
                  <small>Please honestly report book condition</small>
                </div>

                <div className="form-group">
                  <label>Additional Notes (optional)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Spine damage, water marks, missing pages..."
                    rows="4"
                    className="form-textarea"
                    style={{ marginBottom: 0 }}
                  />
                </div>

                <div className="modal-actions">
                  <button
                    type="button"
                    className="modal-btn cancel"
                    onClick={() => setSelectedBook(null)}
                  >
                    Select Another Book
                  </button>
                  <button
                    type="button"
                    className="modal-btn save"
                    disabled={loading}
                    onClick={handleRequestReturn}
                  >
                    {loading ? 'Submitting...' : 'Submit Return Request'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
