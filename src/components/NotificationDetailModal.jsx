import { useState } from 'react'

export default function NotificationDetailModal({ isOpen, onClose, notification }) {
  if (!isOpen || !notification) return null

  // Determine icon based on type
  const isError = notification.type === 'error' || notification.type?.includes('declined') || notification.type === 'overdue'
  const isOverdue = notification.type === 'overdue' || notification.type === 'overdue_notification'
  const icon = isOverdue ? '⚠️' : isError ? '❌' : '✅'

  // Get book title
  const bookTitle = notification.bookTitle || notification.book_title || 'Library Update'

  // Get reason (for declined notifications)
  let reason = notification.reason || ''
  
  // Extract from message if not in separate field
  if (!reason && notification.message?.includes('Reason:')) {
    const reasonMatch = notification.message?.match(/Reason:\s*(.+?)(?:\n|$)/s)
    if (reasonMatch) {
      reason = reasonMatch[1].trim()
    }
  }

  // Clean message
  const messageText = notification.message?.replace(/\n\nReason:.*$/s, '') || notification.message || ''
  
  // Days overdue for overdue notifications
  const daysOverdue = notification.daysOverdue

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content notification-detail-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isOverdue ? '📖 Overdue Book Notification' : 'Notification Details'}</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body notification-detail-body">
          <div className="notification-detail-icon">
            {icon}
          </div>

          <h3 className="notification-detail-title">
            {bookTitle}
          </h3>

          {daysOverdue !== undefined && (
            <p style={{
              fontSize: '1.1rem',
              fontWeight: 'bold',
              color: '#991b1b',
              marginBottom: '1rem',
              padding: '0.75rem',
              background: '#fee2e2',
              borderRadius: '4px',
              textAlign: 'center'
            }}>
              ⏱️ {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} overdue
            </p>
          )}

          <p className="notification-detail-message">
            {messageText}
          </p>

          {reason && (
            <div className="decline-reason-section">
              <strong>Reason for Declination:</strong>
              <p className="decline-reason-text">{reason}</p>
            </div>
          )}

          {notification.timestamp && (
            <p className="notification-detail-time">
              📅 {new Date(notification.timestamp).toLocaleDateString()} at {new Date(notification.timestamp).toLocaleTimeString()}
            </p>
          )}

          {notification.created_at && !notification.timestamp && (
            <p className="notification-detail-time">
              📅 {new Date(notification.created_at).toLocaleDateString()} at {new Date(notification.created_at).toLocaleTimeString()}
            </p>
          )}
        </div>

        <div className="modal-footer">
          <button 
            type="button"
            onClick={onClose}
            className="modal-btn save"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
