import { useState, useEffect } from 'react'
import WishlistBookModal from './WishlistBookModal'
import StudentReturnModal from './StudentReturnModal'
import NotificationDetailModal from './NotificationDetailModal'

export default function StudentPage({ user, onNavigate, onLogout, onAddNotification }) {
  const [borrowedBooks, setBorrowedBooks] = useState([])
  const [appointments, setAppointments] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [archives, setArchives] = useState([])
  const [returnRequests, setReturnRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showWishlistModal, setShowWishlistModal] = useState(false)
  const [selectedWishlistBook, setSelectedWishlistBook] = useState(null)
  const [showReturnModal, setShowReturnModal] = useState(false)
  const [showArchives, setShowArchives] = useState(false)
  const [declinedNotifications, setDeclinedNotifications] = useState([])
  const [overdueNotifications, setOverdueNotifications] = useState([])
  const [showNotificationDetail, setShowNotificationDetail] = useState(false)
  const [selectedNotification, setSelectedNotification] = useState(null)

  useEffect(() => {
    async function loadUserData() {
      try {
        const [booksRes, apptRes, wishRes, archRes, returnRes, notifRes] = await Promise.all([
          fetch(`/api/books/user/${user.name}/borrowed`),
          fetch(`/api/appointments/user/${user.name}`),
          fetch(`/api/books/user/${user.name}/wishlist`),
          fetch(`/api/books/user/${user.name}/archives`),
          fetch(`/api/books/return-request/user/${user.name}`),
          fetch(`/api/books/notifications/user/${user.name}`)
        ])
        setBorrowedBooks(await booksRes.json())
        setAppointments(await apptRes.json())
        const wishListData = await wishRes.json()
        setWishlist(wishListData)

        // Notify student for wishlist items that just became available (once)
        try {
          const notifiedKey = `wishlistNotified_${user.name}`
          const notified = JSON.parse(localStorage.getItem(notifiedKey) || '[]')
          const newlyAvailable = []
          wishListData.forEach(b => {
            const available = Math.max(0, b.total_copies - (b.reserved_copies || 0))
            if (available > 0 && !notified.includes(b.id)) {
              newlyAvailable.push(b)
              notified.push(b.id)
            }
          })
          if (newlyAvailable.length > 0 && onAddNotification) {
            newlyAvailable.forEach(b => onAddNotification(`Good news — "${b.title}" is available now!`, 'success'))
            localStorage.setItem(notifiedKey, JSON.stringify(notified))
          }
        } catch (e) {
          console.error('Error handling wishlist notifications', e)
        }
        setArchives(await archRes.json())
        setReturnRequests(await returnRes.json())

        // Handle decline notifications from localStorage
        try {
          const declineNotifications = JSON.parse(localStorage.getItem('declineNotifications') || '{}')
          const studentDeclines = declineNotifications[user.name] || []
          
          if (studentDeclines.length > 0) {
            setDeclinedNotifications(studentDeclines)
            
            // Show each decline notification with full data including reason
            if (onAddNotification) {
              studentDeclines.forEach(decline => {
                // Pass full decline object to preserve reason field
                onAddNotification(
                  `Reservation Declined: Your reservation for "${decline.bookTitle}" was declined.`,
                  'error',
                  {
                    type: 'reservation_declined',
                    message: `Your reservation request for "${decline.bookTitle}" has been declined.`,
                    bookTitle: decline.bookTitle,
                    reason: decline.reason || '',
                    timestamp: decline.timestamp,
                    read: false
                  }
                )
              })
            }

            // Clear the decline notifications after showing them
            delete declineNotifications[user.name]
            localStorage.setItem('declineNotifications', JSON.stringify(declineNotifications))
          }
        } catch (e) {
          console.error('Error handling decline notifications:', e)
        }

        // Handle overdue notifications from localStorage
        try {
          const overdueNotifications = JSON.parse(localStorage.getItem('overdueNotifications') || '{}')
          const studentOverdue = overdueNotifications[user.name] || []
          
          if (studentOverdue.length > 0) {
            setOverdueNotifications(studentOverdue)
            
            // Show each overdue notification
            if (onAddNotification) {
              studentOverdue.forEach(overdue => {
                onAddNotification(
                  `📖 Overdue: "${overdue.bookTitle}" is ${overdue.daysOverdue} days overdue!`,
                  'error',
                  {
                    type: 'overdue_notification',
                    message: overdue.message,
                    bookTitle: overdue.bookTitle,
                    daysOverdue: overdue.daysOverdue,
                    timestamp: overdue.timestamp,
                    read: false
                  }
                )
              })
            }
          }
        } catch (e) {
          console.error('Error handling overdue notifications:', e)
        }

        // Handle notifications
        const notifications = await notifRes.json()
        
        // Show new notifications from database
        if (notifications.length > 0 && onAddNotification) {
          notifications.forEach(notif => {
            // Show toast notification with the message
            if (notif.type === 'return_declined') {
              onAddNotification(
                `Return Declined: ${notif.message}`,
                'error'
              )
            } else if (notif.type === 'appointment_declined') {
              onAddNotification(
                `Reservation Declined: ${notif.message}`,
                'error',
                notif  // Pass full notification object as third parameter
              )
            }
            // Mark notification as read
            fetch(`/api/books/notifications/${notif.id}/read`, {
              method: 'PATCH'
            })
          })
        }
      } catch (err) {
        console.error('Failed to load user data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadUserData()
  }, [user.name, onAddNotification])

  const handleViewWishlistBook = (book) => {
    setSelectedWishlistBook(book)
    setShowWishlistModal(true)
  }

  const handleGoToCatalogAndReserve = (book) => {
    // store a flag so SearchBooks can open the reservation modal for this book
    try { localStorage.setItem('openReserveFor', String(book.id)) } catch (e) {}
    setShowWishlistModal(false)
    // navigate to books catalog; SearchBooks will read the flag and open modal
    onNavigate('books')
  }

  const handleRemoveFromWishlist = (bookId) => {
    setWishlist(wishlist.filter(b => b.id !== bookId))
  }

  const handleReturnRequested = (bookId) => {
    // Reload borrowed books and return requests to update the list
    const reloadData = async () => {
      try {
        const [booksRes, returnRes] = await Promise.all([
          fetch(`/api/books/user/${user.name}/borrowed`),
          fetch(`/api/books/return-request/user/${user.name}`)
        ])
        setBorrowedBooks(await booksRes.json())
        setReturnRequests(await returnRes.json())
      } catch (err) {
        console.error('Error reloading data:', err)
      }
    }
    reloadData()
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="role-page">
      <div className="page-hero">
        <h1>Welcome, {user.name}</h1>
        <p>Your personal library dashboard</p>
      </div>

      <div className="role-content">
        <div className="role-section">
          <h2>My Books</h2>
          <div className="role-card-grid">
            <div className="role-card">
              <span className="card-number">{borrowedBooks.length}</span>
              <p>Borrowed Books</p>
              <small>Currently borrowed</small>
            </div>
            <div className="role-card">
              <span className="card-number">{appointments.filter(a => !a.completed).length}</span>
              <p>Pending Appointments</p>
              <small>Awaiting pickup</small>
            </div>
            <div className="role-card">
              <span className="card-number">{wishlist.length}</span>
              <p>Books-to-Read</p>
              <small>On your wishlist</small>
            </div>
            <div className="role-card">
              <span className="card-number">{archives.length}</span>
              <p>Returned Books</p>
              <small>In archives</small>
            </div>
          </div>
        </div>

        <div className="role-section">
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <h2>Your Borrowed Books</h2>
            <button
              onClick={() => setShowReturnModal(true)}
              className="action-btn small"
              style={{marginLeft: '1rem'}}
            >
              Return Book
            </button>
          </div>
          <div className="appointments-list">
            {borrowedBooks.length > 0 ? (
              borrowedBooks.map(book => {
                // Check if there's a pending return request for this book
                const returnRequest = returnRequests.find(req => req.borrow_id === book.id)
                const isPendingReturn = returnRequest && returnRequest.status === 'pending'
                
                // Check if book is overdue
                const dueDate = new Date(book.due_date)
                const today = new Date()
                today.setHours(0, 0, 0, 0)
                dueDate.setHours(0, 0, 0, 0)
                const isOverdue = dueDate < today
                const daysOverdue = isOverdue ? Math.floor((today - dueDate) / (1000 * 60 * 60 * 24)) : 0
                
                return (
                  <div 
                    key={book.id} 
                    className="appointment-item"
                    style={isOverdue ? { borderLeft: '4px solid #dc2626', background: '#fef2f2' } : {}}
                  >
                    <div className="apt-date">
                      {isPendingReturn ? (
                        <span className="status-badge" style={{ background: '#f59e0b' }}>Waiting for Approval</span>
                      ) : isOverdue ? (
                        <span className="status-badge" style={{ background: '#dc2626', color: 'white' }}>Overdue</span>
                      ) : (
                        'Due'
                      )}
                    </div>
                    <div className="apt-info">
                      <p className="apt-title">{book.book_title}</p>
                      {isOverdue ? (
                        <p className="apt-time" style={{ color: '#991b1b', fontWeight: 'bold' }}>
                          Overdue by {daysOverdue} day{daysOverdue !== 1 ? 's' : ''} (Due: {new Date(book.due_date).toLocaleDateString()})
                        </p>
                      ) : (
                        <p className="apt-time">Due: {new Date(book.due_date).toLocaleDateString()}</p>
                      )}
                      {isPendingReturn && (
                        <p style={{ fontSize: '0.875rem', color: '#f59e0b', marginTop: '0.25rem' }}>
                          Return requested on {new Date(returnRequest.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    {/* single return button lives in the section header; item rows are display-only */}
                  </div>
                )
              })
            ) : (
              <p className="no-results">No borrowed books yet</p>
            )}
          </div>
        </div>

        <div className="role-section">
          <h2>Your Reservation Requests</h2>
          <div className="appointments-list">
            {appointments.length > 0 ? (
              appointments.map(apt => (
                <div 
                  key={apt.id} 
                  className="appointment-item"
                  onClick={() => {
                    if (apt.notes) {
                      setSelectedNotification({
                        bookTitle: apt.book_title,
                        message: apt.notes,
                        timestamp: new Date().toISOString(),
                        type: 'info'
                      })
                      setShowNotificationDetail(true)
                    }
                  }}
                  style={{ cursor: apt.notes ? 'pointer' : 'default' }}
                >
                  <div className="apt-date">
                    <span className="status-badge pending">Pending</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">{apt.book_title || 'Book Reservation'}</p>
                    {apt.notes && <p className="apt-notes">📝 {apt.notes}</p>}
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No pending reservations. Browse the catalog to request a book!</p>
            )}
          </div>
        </div>

        {declinedNotifications.length > 0 && (
          <div className="role-section">
            <h2>Declined Reservation Requests</h2>
            <div className="appointments-list">
              {declinedNotifications.map(notif => (
                <div 
                  key={notif.id} 
                  className="appointment-item declined-notification-item"
                  onClick={() => {
                    setSelectedNotification({
                      bookTitle: notif.bookTitle,
                      message: notif.message,
                      reason: notif.reason,
                      timestamp: notif.timestamp,
                      type: 'error'
                    })
                    setShowNotificationDetail(true)
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="apt-date">
                    <span className="status-badge" style={{ background: '#dc2626', color: 'white' }}>Declined</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">❌ {notif.bookTitle}</p>
                    <p className="apt-notes" style={{ color: '#7f1d1d' }}>{notif.message.split('\n')[0]}</p>
                    {notif.reason && (
                      <p className="decline-reason-preview" style={{ 
                        fontSize: '0.85rem', 
                        color: '#991b1b', 
                        marginTop: '0.5rem',
                        fontWeight: '500',
                        paddingTop: '0.5rem',
                        borderTop: '1px solid #fee2e2',
                        fontStyle: 'italic'
                      }}>
                        <strong>Reason:</strong> {notif.reason}
                      </p>
                    )}
                    <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.35rem' }}>Click to see full details</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {overdueNotifications.length > 0 && (
          <div className="role-section" style={{ borderLeft: '4px solid #dc2626', background: '#fef2f2' }}>
            <h2 style={{ color: '#991b1b' }}>⚠️ Overdue Books Notification ({overdueNotifications.length})</h2>
            <div className="appointments-list">
              {overdueNotifications.map(notif => (
                <div 
                  key={notif.id} 
                  className="appointment-item"
                  onClick={() => {
                    setSelectedNotification({
                      bookTitle: notif.bookTitle,
                      message: notif.message,
                      daysOverdue: notif.daysOverdue,
                      timestamp: notif.timestamp,
                      type: 'overdue'
                    })
                    setShowNotificationDetail(true)
                  }}
                  style={{ cursor: 'pointer', borderLeft: '4px solid #dc2626' }}
                >
                  <div className="apt-date">
                    <span className="status-badge" style={{ background: '#dc2626', color: 'white' }}>Overdue</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">📚 {notif.bookTitle}</p>
                    <p className="apt-time" style={{ color: '#991b1b', fontWeight: 'bold' }}>
                      ⏱️ {notif.daysOverdue} days overdue
                    </p>
                    <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '0.5rem' }}>
                      {notif.message}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: '#6b7280', marginTop: '0.35rem' }}>Click to see full notification</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="role-section">
          <h2>Quick Actions</h2>
          <div className="action-buttons">
            <button onClick={() => onNavigate('books')} className="action-btn">
              Browse Catalog
            </button>
            <button onClick={() => onNavigate('appointments')} className="action-btn">
              Schedule Pickup
            </button>
            <button onClick={() => onNavigate('chatbot')} className="action-btn">
              Ask AI Assistant
            </button>
            <button onClick={() => setShowArchives(!showArchives)} className="action-btn">
              View Archives
            </button>
          </div>
        </div>

        {wishlist.length > 0 && (
          <div className="role-section">
            <h2>Your Wishlist</h2>
            <div className="recommendations">
              {wishlist.map(book => (
                <div key={book.id} className="wishlist-item">
                  <div className="wishlist-info">
                    <h4>{book.title}</h4>
                    <p>{book.author}</p>
                  </div>
                  <button 
                    onClick={() => handleViewWishlistBook(book)}
                    className="action-btn small"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {showArchives && archives.length > 0 && (
          <div className="role-section">
            <h2>Book Return Archives</h2>
            <div className="appointments-list" style={{ maxHeight: '500px', overflowY: 'auto' }}>
              {archives.map(archive => (
                <div key={archive.id} className="appointment-item">
                  <div className="apt-date">
                    <span className="status-badge" style={{ background: '#10b981' }}>Returned</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">{archive.book_title}</p>
                    <p className="apt-time">By {archive.author || 'Unknown'}</p>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                      Condition: <span style={{ textTransform: 'capitalize', fontWeight: '500' }}>{archive.condition}</span>
                    </p>
                    {archive.notes && (
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                        Notes: {archive.notes}
                      </p>
                    )}
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                      Returned: {new Date(archive.approved_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <button onClick={onLogout} className="logout-btn">Logout</button>

        <WishlistBookModal 
          isOpen={showWishlistModal}
          onClose={() => setShowWishlistModal(false)}
          book={selectedWishlistBook}
          userName={user.name}
          onRemoved={handleRemoveFromWishlist}
          onGoToCatalog={handleGoToCatalogAndReserve}
        />

        <StudentReturnModal 
          isOpen={showReturnModal}
          onClose={() => setShowReturnModal(false)}
          borrowedBooks={borrowedBooks}
          userName={user.name}
          onReturnRequested={handleReturnRequested}
          onAddNotification={onAddNotification}
        />

        <NotificationDetailModal
          isOpen={showNotificationDetail}
          onClose={() => setShowNotificationDetail(false)}
          notification={selectedNotification}
        />
      </div>
    </div>
  )
}
