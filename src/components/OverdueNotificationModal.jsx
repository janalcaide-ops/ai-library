import { useState } from 'react'

export default function OverdueNotificationModal({ isOpen, onClose, book, onNotificationSent }) {
  const [message, setMessage] = useState(`This book is overdue and must be returned immediately.`)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !book) return null

  const handleSendNotification = async () => {
    if (!message.trim()) {
      setError('Please enter a message')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      // Store notification in localStorage for the student
      const overdueNotifications = JSON.parse(localStorage.getItem('overdueNotifications') || '{}')
      if (!overdueNotifications[book.user_name]) {
        overdueNotifications[book.user_name] = []
      }

      const notification = {
        id: Date.now().toString(),
        bookTitle: book.book_title,
        daysOverdue: Math.floor((new Date() - new Date(book.due_date)) / (1000 * 60 * 60 * 24)),
        message: message,
        timestamp: new Date().toISOString(),
        read: false
      }

      overdueNotifications[book.user_name].push(notification)
      localStorage.setItem('overdueNotifications', JSON.stringify(overdueNotifications))

      // Create report entry
      const reports = JSON.parse(localStorage.getItem('overdueReports') || '[]')
      reports.push({
        id: Date.now().toString(),
        type: 'overdue_notification',
        bookTitle: book.book_title,
        studentName: book.user_name,
        daysOverdue: notification.daysOverdue,
        notificationMessage: message,
        sentAt: new Date().toISOString(),
        status: 'sent'
      })
      localStorage.setItem('overdueReports', JSON.stringify(reports))

      // Notify callback
      if (onNotificationSent) {
        onNotificationSent(notification)
      }

      alert(`✅ Notification sent to ${book.user_name}`)
      setMessage(`This book is overdue and must be returned immediately.`)
      onClose()
    } catch (err) {
      setError(err.message || 'Error sending notification')
      console.error('Notification error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📧 Notify Student - Overdue Book</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          {error && <div className="error-message">{error}</div>}

          <div style={{ padding: '1rem', background: '#fef2f2', borderRadius: '8px', marginBottom: '1rem' }}>
            <p style={{ margin: '0 0 0.5rem 0', fontWeight: 'bold' }}>📚 {book.book_title}</p>
            <p style={{ margin: '0 0 0.25rem 0', fontSize: '0.875rem', color: '#666' }}>
              Student: <strong>{book.user_name}</strong>
            </p>
            <p style={{ margin: '0', fontSize: '0.875rem', color: '#991b1b', fontWeight: 'bold' }}>
              ⏱️ {Math.floor((new Date() - new Date(book.due_date)) / (1000 * 60 * 60 * 24))} days overdue
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="message">Notification Message</label>
            <textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message for the student..."
              className="form-textarea"
              rows="4"
              style={{ width: '100%', padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
            />
            <p style={{ fontSize: '0.75rem', color: '#666', marginTop: '0.25rem' }}>
              This message will be sent to the student's notifications.
            </p>
          </div>
        </div>

        <div className="modal-footer">
          <button
            onClick={handleSendNotification}
            disabled={isLoading}
            className="modal-btn save"
            style={{
              background: '#991b1b',
              color: 'white',
              padding: '0.75rem 1.5rem',
              border: 'none',
              borderRadius: '4px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1
            }}
          >
            {isLoading ? '⏳ Sending...' : '📧 Send Notification'}
          </button>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="modal-btn cancel"
            style={{
              background: '#e5e7eb',
              color: '#374151',
              padding: '0.75rem 1.5rem',
              border: 'none',
              borderRadius: '4px',
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
