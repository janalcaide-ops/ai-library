import { useState } from 'react'

export default function ProcessReturnModal({ isOpen, onClose, books, onReturnProcessed }) {
  const [selectedBook, setSelectedBook] = useState(null)
  const [copiesToReturn, setCopiesToReturn] = useState(1)
  const [returnNotes, setReturnNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const borrowedBooks = books.filter(b => (b.reserved_copies || 0) > 0)

  const handleSelectBook = (book) => {
    setSelectedBook(book)
    setCopiesToReturn(1)
    setReturnNotes('')
    setError('')
  }

  const handleReturnBook = async () => {
    if (!selectedBook || copiesToReturn < 1) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/books/${selectedBook.id}/return/1`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      })

      if (!res.ok) {
        throw new Error('Failed to process return')
      }

      onReturnProcessed(selectedBook.id)
      setSelectedBook(null)
      setCopiesToReturn(1)
      setReturnNotes('')
    } catch (err) {
      setError(err.message || 'Error processing return')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content process-return-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Process Book Return</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-form process-return-form">
          {error && <div className="error-message">{error}</div>}

          {!selectedBook ? (
            <div className="borrowed-books-list">
              <p className="list-label">Select a borrowed book to process return:</p>
              {borrowedBooks.length > 0 ? (
                borrowedBooks.map(book => {
                  const copiesOut = book.reserved_copies || 0
                  return (
                    <div key={book.id} className="borrowed-book-item">
                      <div className="borrowed-book-info">
                        <h3>{book.title}</h3>
                        <p className="book-author">By {book.author}</p>
                        <p className="copies-status">
                          <span className="status-badge">{copiesOut} copies out of {book.total_copies}</span>
                        </p>
                      </div>
                      <button
                        onClick={() => handleSelectBook(book)}
                        className="btn-select"
                      >
                        Process Return
                      </button>
                    </div>
                  )
                })
              ) : (
                <p className="no-results">No borrowed books to return</p>
              )}
            </div>
          ) : (
            <div className="return-form-display">
              <div className="returning-book-info">
                <h3>{selectedBook.title}</h3>
                <p className="book-author">By {selectedBook.author}</p>
                <p className="copies-info">
                  Currently borrowed: <strong>{selectedBook.reserved_copies} copies</strong>
                </p>
              </div>

              <div className="form-group">
                <label>Number of Copies to Return *</label>
                <input
                  type="number"
                  value={copiesToReturn}
                  onChange={(e) => setCopiesToReturn(Math.max(1, parseInt(e.target.value) || 1))}
                  min="1"
                  max={selectedBook.reserved_copies || 1}
                  className="form-input"
                />
                <small>Available to return: 1 - {selectedBook.reserved_copies || 1}</small>
              </div>

              <div className="form-group">
                <label>Return Notes (optional)</label>
                <textarea
                  value={returnNotes}
                  onChange={(e) => setReturnNotes(e.target.value)}
                  placeholder="e.g., Condition, damage, missing pages..."
                  rows="3"
                  className="form-textarea"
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
                  onClick={handleReturnBook}
                >
                  {loading ? 'Processing Return...' : 'Confirm Return'}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          Process returns when books are checked back in
        </div>
      </div>
    </div>
  )
}
