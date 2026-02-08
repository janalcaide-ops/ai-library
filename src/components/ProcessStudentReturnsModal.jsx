import { useState } from 'react'
import OverdueNotificationModal from './OverdueNotificationModal'

export default function ProcessStudentReturnsModal({ isOpen, onClose, returnRequests = [], onAddNotification, onReturnProcessed, overdueBooks = [] }) {
  const [selectedReturn, setSelectedReturn] = useState(null)
  const [approvalNotes, setApprovalNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showOverdueSection, setShowOverdueSection] = useState(true)
  const [showOverdueNotificationModal, setShowOverdueNotificationModal] = useState(false)
  const [selectedOverdueBook, setSelectedOverdueBook] = useState(null)

  const handleApproveReturn = async () => {
    if (!selectedReturn) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/books/return-request/${selectedReturn.id}/accept`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          librarian_notes: approvalNotes,
          status: 'approved'
        })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to approve return')
      }

      if (onAddNotification) {
        onAddNotification(`✅ Return approved for ${selectedReturn.user_name} - ${selectedReturn.book_title}`, 'success')
      }

      if (onReturnProcessed) {
        onReturnProcessed(selectedReturn.id)
      }

      setSelectedReturn(null)
      setApprovalNotes('')
    } catch (err) {
      setError(err.message || 'Error approving return')
    } finally {
      setLoading(false)
    }
  }

  const handleRejectReturn = async () => {
    if (!selectedReturn) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/books/return-request/${selectedReturn.id}/reject`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          librarian_notes: approvalNotes || 'Return rejected by librarian',
          status: 'rejected'
        })
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to reject return')
      }

      if (onAddNotification) {
        onAddNotification(`❌ Return rejected for ${selectedReturn.user_name} - ${selectedReturn.book_title}`, 'error')
      }

      if (onReturnProcessed) {
        onReturnProcessed(selectedReturn.id)
      }

      setSelectedReturn(null)
      setApprovalNotes('')
    } catch (err) {
      setError(err.message || 'Error rejecting return')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📋 Process Book Returns</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          {error && <div className="error-message">{error}</div>}

          {!selectedReturn ? (
            <>
              {overdueBooks && overdueBooks.length > 0 && (
                <div style={{ 
                  padding: '1rem', 
                  background: '#fef2f2', 
                  border: '2px solid #dc2626',
                  borderRadius: '8px',
                  marginBottom: '1.5rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ color: '#991b1b', margin: 0 }}>
                      ⚠️ {overdueBooks.length} Overdue Book(s)
                    </h3>
                    <button 
                      onClick={() => setShowOverdueSection(!showOverdueSection)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#991b1b',
                        cursor: 'pointer',
                        fontSize: '1.25rem'
                      }}
                    >
                      {showOverdueSection ? '−' : '+'}
                    </button>
                  </div>
                  
                  {showOverdueSection && (
                    <div style={{ marginTop: '1rem' }}>
                      {overdueBooks.map(book => {
                        const daysOverdue = Math.floor((new Date() - new Date(book.due_date)) / (1000 * 60 * 60 * 24))
                        return (
                          <div key={book.id} style={{
                            padding: '0.75rem',
                            background: 'white',
                            borderRadius: '4px',
                            marginBottom: '0.5rem',
                            fontSize: '0.875rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}>
                            <div style={{ flex: 1 }}>
                              <p style={{ margin: '0 0 0.25rem 0', fontWeight: '500' }}>
                                {book.book_title}
                              </p>
                              <p style={{ margin: '0 0 0.25rem 0', color: '#666' }}>
                                📚 Student: {book.user_name}
                              </p>
                              <p style={{ margin: '0', color: '#991b1b', fontWeight: '500' }}>
                                ⏱️ {daysOverdue} days overdue (Due: {new Date(book.due_date).toLocaleDateString()})
                              </p>
                            </div>
                            <button
                              onClick={() => {
                                setSelectedOverdueBook(book)
                                setShowOverdueNotificationModal(true)
                              }}
                              style={{
                                background: '#991b1b',
                                color: 'white',
                                border: 'none',
                                padding: '0.5rem 0.75rem',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '0.75rem',
                                whiteSpace: 'nowrap',
                                marginLeft: '0.5rem'
                              }}
                            >
                              📧 Notify
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                {returnRequests.length > 0 ? `${returnRequests.length} pending return request(s):` : 'No pending return requests'}
              </p>
              {returnRequests && returnRequests.length > 0 ? (
                <div className="borrowed-books-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {returnRequests.map(ret => (
                    <div key={ret.id} className="borrowed-book-item" style={{
                      padding: '1rem',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      marginBottom: '0.75rem'
                    }}>
                      <div className="borrowed-book-info" style={{ marginBottom: '0.5rem' }}>
                        <h3 style={{ marginBottom: '0.25rem' }}>{ret.book_title}</h3>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                          Student: <strong>{ret.user_name}</strong>
                        </p>
                        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                          Condition: <span style={{ fontWeight: '500', textTransform: 'capitalize' }}>{ret.condition}</span>
                        </p>
                        {ret.notes && (
                          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                            Notes: {ret.notes}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => setSelectedReturn(ret)}
                        className="action-btn small"
                      >
                        Review Return
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-results">No pending return requests 🎉</p>
              )}
            </>
          ) : (
            <div className="return-form-display">
              <div style={{ padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px', marginBottom: '1.5rem' }}>
                <h3 style={{ marginBottom: '0.5rem' }}>{selectedReturn.book_title}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  Student: <strong>{selectedReturn.user_name}</strong>
                </p>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                  Condition Reported: <span style={{ textTransform: 'capitalize', fontWeight: '500' }}>{selectedReturn.condition}</span>
                </p>
                {selectedReturn.notes && (
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                    Student Notes: {selectedReturn.notes}
                  </p>
                )}
              </div>

              <div className="form-group">
                <label>Librarian Notes (optional)</label>
                <textarea
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="e.g., Book inspected, condition verified, placed on shelf..."
                  rows="3"
                  className="form-textarea"
                />
              </div>

              <div className="modal-actions" style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="modal-btn cancel"
                  onClick={() => setSelectedReturn(null)}
                >
                  Back to List
                </button>
                <button
                  type="button"
                  className="modal-btn"
                  style={{ background: '#ef4444', color: 'white' }}
                  disabled={loading}
                  onClick={handleRejectReturn}
                >
                  ❌ Reject Return
                </button>
                <button
                  type="button"
                  className="modal-btn save"
                  disabled={loading}
                  onClick={handleApproveReturn}
                >
                  {loading ? 'Processing...' : '✅ Approve & Archive'}
                </button>
              </div>
            </div>
          )}
        </div>

        <OverdueNotificationModal
          isOpen={showOverdueNotificationModal}
          onClose={() => setShowOverdueNotificationModal(false)}
          book={selectedOverdueBook}
          onNotificationSent={(notification) => {
            if (onAddNotification) {
              onAddNotification(
                `✅ Overdue notification sent to ${selectedOverdueBook.user_name}`,
                'success'
              )
            }
          }}
        />
      </div>
    </div>
  )
}
