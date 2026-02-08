import { useState, useEffect } from 'react'
import AddBookModal from './AddBookModal'
import DeleteBookModal from './DeleteBookModal'
import ProcessStudentReturnsModal from './ProcessStudentReturnsModal'
import ViewBooksModal from './ViewBooksModal'
import ApproveReservationModal from './ApproveReservationModal'
import DeclineReservationModal from './DeclineReservationModal'
import OverdueNotificationModal from './OverdueNotificationModal'

export default function LibrarianPage({ user, onNavigate, onLogout, onAddNotification }) {
  const [books, setBooks] = useState([])
  const [appointments, setAppointments] = useState([])
  const [returnRequests, setReturnRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddBookModal, setShowAddBookModal] = useState(false)
  const [showDeleteBookModal, setShowDeleteBookModal] = useState(false)
  const [showProcessStudentReturnsModal, setShowProcessStudentReturnsModal] = useState(false)
  const [showViewBooksModal, setShowViewBooksModal] = useState(false)
  const [showApproveReservationModal, setShowApproveReservationModal] = useState(false)
  const [showDeclineReservationModal, setShowDeclineReservationModal] = useState(false)
  const [borrowedBooks, setBorrowedBooks] = useState([])
  const [overdueBooks, setOverdueBooks] = useState([])
  const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [showOverdueNotificationModal, setShowOverdueNotificationModal] = useState(false)
  const [selectedOverdueBook, setSelectedOverdueBook] = useState(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [booksRes, apptRes, returnRes, borrowedRes] = await Promise.all([
          fetch('/api/books'),
          fetch('/api/appointments'),
          fetch('/api/books/return-request/pending'),
          fetch('/api/books/borrowed')
        ])
        setBooks(await booksRes.json())
        setAppointments(await apptRes.json())
        setReturnRequests(await returnRes.json())
        
        // Get borrowed books and check for overdue
        const borrowed = await borrowedRes.json()
        setBorrowedBooks(borrowed)
        
        // Calculate overdue books
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const overdue = borrowed.filter(b => {
          const dueDate = new Date(b.due_date)
          dueDate.setHours(0, 0, 0, 0)
          return dueDate < today
        })
        setOverdueBooks(overdue)
      } catch (err) {
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  // Refresh books when View All Books modal opens
  useEffect(() => {
    if (showViewBooksModal) {
      const refreshBooks = async () => {
        try {
          const booksRes = await fetch('/api/books')
          setBooks(await booksRes.json())
        } catch (err) {
          console.error('Error refreshing books:', err)
        }
      }
      refreshBooks()
    }
  }, [showViewBooksModal])

  // Refresh borrowed and overdue books when Process Student Returns modal opens
  useEffect(() => {
    if (showProcessStudentReturnsModal) {
      const refreshBorrowedBooks = async () => {
        try {
          const borrowedRes = await fetch('/api/books/borrowed')
          const borrowed = await borrowedRes.json()
          setBorrowedBooks(borrowed)
          
          // Calculate overdue books
          const today = new Date()
          today.setHours(0, 0, 0, 0)
          const overdue = borrowed.filter(b => {
            const dueDate = new Date(b.due_date)
            dueDate.setHours(0, 0, 0, 0)
            return dueDate < today
          })
          setOverdueBooks(overdue)
        } catch (err) {
          console.error('Error refreshing borrowed books:', err)
        }
      }
      refreshBorrowedBooks()
    }
  }, [showProcessStudentReturnsModal])

  const totalBooks = books.length
  const availableBooks = books.reduce((sum, b) => sum + Math.max(0, b.total_copies - (b.reserved_copies || 0)), 0)
  const borrowedCount = books.reduce((sum, b) => sum + (b.reserved_copies || 0), 0)

  const handleApproveAppointment = (appointment) => {
    setSelectedAppointment(appointment)
    setShowApproveReservationModal(true)
  }

  const handleConfirmApproveAppointment = async (appointmentId, dueDate) => {
    try {
      const appointment = appointments.find(a => a.id === appointmentId)
      if (!appointment) {
        throw new Error('Appointment not found')
      }

      // Create a borrow record for the student with the librarian-set due date
      const borrowResponse = await fetch(`/api/books/${appointment.book_id}/borrow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userName: appointment.user_name,
          due_date: dueDate
        })
      })

      if (!borrowResponse.ok) {
        throw new Error('Failed to create borrow record')
      }

      // Delete the appointment WITHOUT decrementing reserved_copies
      // (book stays reserved because it's now being borrowed, not cancelled)
      await fetch(`/api/appointments/${appointmentId}?decrementReserved=false`, { method: 'DELETE' })
      setAppointments(appointments.filter(a => a.id !== appointmentId))
      setShowApproveReservationModal(false)
      setSelectedAppointment(null)
      
      alert(`✅ Reservation approved! Student ${appointment.user_name} can pickup on ${new Date(appointment.date).toLocaleDateString()} and must return by ${new Date(dueDate).toLocaleDateString()}`)
    } catch (err) {
      console.error('Error:', err)
      throw err
    }
  }

  const handleRejectAppointment = async (id, declineReason) => {
    try {
      const appointment = appointments.find(a => a.id === id)
      if (!appointment) {
        alert('Appointment not found in the system')
        return
      }

      // Delete the appointment
      const deleteResponse = await fetch(`/api/appointments/${id}`, { 
        method: 'DELETE'
      })

      if (!deleteResponse.ok && deleteResponse.status !== 204) {
        throw new Error('Failed to delete appointment')
      }

      // Store decline notification in localStorage for the student to see
      try {
        const declineNotifications = JSON.parse(localStorage.getItem('declineNotifications') || '{}')
        if (!declineNotifications[appointment.user_name]) {
          declineNotifications[appointment.user_name] = []
        }

        declineNotifications[appointment.user_name].push({
          id: Date.now().toString(),
          bookTitle: appointment.book_title,
          message: `Your reservation request for "${appointment.book_title}" has been declined.`,
          reason: declineReason || '',
          timestamp: new Date().toISOString()
        })

        localStorage.setItem('declineNotifications', JSON.stringify(declineNotifications))
      } catch (e) {
        console.error('Error storing decline notification:', e)
      }

      // Update local state
      setAppointments(appointments.filter(a => a.id !== id))
      setShowDeclineReservationModal(false)
      setSelectedAppointment(null)

      alert(`✅ Reservation declined for ${appointment.user_name}`)
    } catch (err) {
      console.error('Error:', err)
      alert('Error rejecting appointment: ' + err.message)
    }
  }

  const handleAddBookClick = () => {
    setShowAddBookModal(true)
  }

  const handleBookAdded = (newBook) => {
    setBooks([...books, newBook])
    setShowAddBookModal(false)
  }

  const handleBookDeleted = (bookId) => {
    setBooks(books.filter(b => b.id !== bookId))
    setShowDeleteBookModal(false)
  }

  const handleReturnProcessed = () => {
    setShowProcessReturnModal(false)
    // Reload books to get updated reserved_copies
    const loadUpdatedBooks = async () => {
      try {
        const booksRes = await fetch('/api/books')
        setBooks(await booksRes.json())
      } catch (err) {
        console.error('Error reloading books:', err)
      }
    }
    loadUpdatedBooks()
  }

  const handleStudentReturnProcessed = (returnRequestId) => {
    // Remove the processed return from the list
    setReturnRequests(returnRequests.filter(r => r.id !== returnRequestId))
    
    // Reload books to get updated reserved_copies
    const loadUpdatedBooks = async () => {
      try {
        const booksRes = await fetch('/api/books')
        setBooks(await booksRes.json())
      } catch (err) {
        console.error('Error reloading books:', err)
      }
    }
    loadUpdatedBooks()
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="role-page">
      <div className="page-hero">
        <h1>Librarian Dashboard</h1>
        <p>Welcome, {user.name}. Manage library operations</p>
      </div>

      <div className="role-content">
        <div className="role-section">
          <h2>Library Overview</h2>
          <div className="role-card-grid">
            <div className="role-card">
              <span className="card-number">{totalBooks}</span>
              <p>Total Books</p>
              <small>in catalog</small>
            </div>
            <div className="role-card">
              <span className="card-number">{availableBooks}</span>
              <p>Available Now</p>
              <small>ready to borrow</small>
            </div>
            <div className="role-card">
              <span className="card-number">{borrowedCount}</span>
              <p>Currently Borrowed</p>
              <small>out of library</small>
            </div>
            <div className="role-card">
              <span className="card-number">{appointments.length}</span>
              <p>Pending Requests</p>
              <small>need action</small>
            </div>
            <div className="role-card">
              <span className="card-number">{returnRequests.length}</span>
              <p>Return Requests</p>
              <small>awaiting approval</small>
            </div>
          </div>
        </div>

        <div className="role-section">
          <h2>Book Management</h2>
          <div className="action-buttons">
            <button onClick={handleAddBookClick} className="action-btn">
              Add New Book
            </button>
            <button onClick={() => setShowViewBooksModal(true)} className="action-btn">
              View All Books
            </button>
            <button onClick={() => setShowProcessStudentReturnsModal(true)} className="action-btn">
              Process Student Returns
            </button>
            <button onClick={() => setShowDeleteBookModal(true)} className="action-btn">
              Delete Books
            </button>
            <button onClick={() => onNavigate('chatbot')} className="action-btn">
              Ask AI Assistant
            </button>
          </div>
        </div>

        {returnRequests.length > 0 && (
          <div className="role-section">
            <h2>Pending Student Return Requests ({returnRequests.length})</h2>
            <div className="appointments-list">
              {returnRequests.map(ret => (
                <div key={ret.id} className="appointment-item">
                  <div className="apt-date">
                    <span className="status-badge pending">Review</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">
                      <strong>{ret.user_name}</strong> returned <strong>{ret.book_title}</strong>
                    </p>
                    <p className="apt-time">Condition: <span style={{ textTransform: 'capitalize' }}>{ret.condition}</span></p>
                    {ret.notes && <p className="apt-notes">Notes: {ret.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
            <button 
              onClick={() => setShowProcessStudentReturnsModal(true)}
              className="action-btn"
              style={{ marginTop: '1rem' }}
            >
              Process All Returns
            </button>
          </div>
        )}

        {overdueBooks.length > 0 && (
          <div className="role-section" style={{ borderLeft: '4px solid #dc2626', background: '#fef2f2' }}>
            <h2 style={{ color: '#991b1b' }}>⚠️ Overdue Books Report ({overdueBooks.length})</h2>
            <div className="appointments-list">
              {overdueBooks.map(book => {
                const daysOverdue = Math.floor((new Date() - new Date(book.due_date)) / (1000 * 60 * 60 * 24))
                return (
                  <div key={book.id} className="appointment-item" style={{ borderLeft: '4px solid #dc2626' }}>
                    <div className="apt-date">
                      <span className="status-badge" style={{ background: '#dc2626', color: 'white' }}>
                        {daysOverdue} days
                      </span>
                    </div>
                    <div className="apt-info">
                      <p className="apt-title">
                        <strong>{book.user_name}</strong> - <strong>{book.book_title}</strong>
                      </p>
                      <p className="apt-time">📅 Due: {new Date(book.due_date).toLocaleDateString()} ({daysOverdue} days overdue)</p>
                      <p style={{ fontSize: '0.85rem', color: '#991b1b', marginTop: '0.35rem' }}>
                        Borrowed: {new Date(book.borrowed_date).toLocaleDateString()}
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        setSelectedOverdueBook(book)
                        setShowOverdueNotificationModal(true)
                      }}
                      className="apt-action-btn"
                      style={{ background: '#dc2626', color: 'white' }}
                    >
                      📧 Notify Student
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="role-section">
          <h2>📋 Pending Reservation Requests ({appointments.length})</h2>
          <div className="appointments-list">
            {appointments.length > 0 ? (
              appointments.map(apt => (
                <div key={apt.id} className="appointment-item">
                  <div className="apt-date">
                    <span className="status-badge pending">Review</span>
                  </div>
                  <div className="apt-info">
                    <p className="apt-title">
                      <strong>{apt.user_name}</strong> requested <strong>{apt.book_title}</strong>
                    </p>
                    <p className="apt-time">📅 Requested for: {new Date(apt.date).toLocaleDateString()}</p>
                    {apt.notes && <p className="apt-notes">📝 Notes: {apt.notes}</p>}
                  </div>
                  <div className="apt-actions">
                    <button onClick={() => handleApproveAppointment(apt)} className="apt-action-btn approve" title="Approve with custom due date">
                      ✅ Approve
                    </button>
                    <button onClick={() => {
                      setSelectedAppointment(apt)
                      setShowDeclineReservationModal(true)
                    }} className="apt-action-btn cancel" title="Reject: Student will be notified">
                      ❌ Decline
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No pending reservation requests 🎉</p>
            )}
          </div>
        </div>

        <div className="role-section">
          <h2>Library Statistics</h2>
          <div className="action-buttons">
            <button className="action-btn" disabled>
              📊 Total Circulation
            </button>
            <button className="action-btn" disabled>
              👥 Active Borrowers
            </button>
            <button className="action-btn" disabled>
              📅 Books Added This Month
            </button>
          </div>
          <p style={{color: 'var(--text-secondary)', fontSize: '0.875rem', marginTop: '1rem'}}>
            📌 Advanced statistics coming soon
          </p>
        </div>

        <div className="role-section">
          <h2>📋 Overdue Notifications Report</h2>
          {(() => {
            try {
              const reports = JSON.parse(localStorage.getItem('overdueReports') || '[]')
              if (reports.length === 0) {
                return <p className="no-results">No notifications sent yet</p>
              }
              return (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.875rem'
                  }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Book Title</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Student</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Days Overdue</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Message</th>
                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Sent At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt)).map((report, idx) => (
                        <tr key={report.id} style={{
                          borderBottom: '1px solid #f3f4f6',
                          background: idx % 2 === 0 ? '#f9fafb' : 'white'
                        }}>
                          <td style={{ padding: '0.75rem', fontWeight: '500' }}>{report.bookTitle}</td>
                          <td style={{ padding: '0.75rem' }}>{report.studentName}</td>
                          <td style={{ padding: '0.75rem', color: '#991b1b', fontWeight: 'bold' }}>{report.daysOverdue} days</td>
                          <td style={{ padding: '0.75rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {report.notificationMessage}
                          </td>
                          <td style={{ padding: '0.75rem', fontSize: '0.75rem', color: '#666' }}>
                            {new Date(report.sentAt).toLocaleDateString()} {new Date(report.sentAt).toLocaleTimeString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            } catch (err) {
              return <p className="no-results">Error loading reports</p>
            }
          })()}
        </div>

        <button onClick={onLogout} className="logout-btn">Logout</button>

        <AddBookModal 
          isOpen={showAddBookModal}
          onClose={() => setShowAddBookModal(false)}
          onBookAdded={handleBookAdded}
        />

        <DeleteBookModal 
          isOpen={showDeleteBookModal}
          onClose={() => setShowDeleteBookModal(false)}
          books={books}
          onBookDeleted={handleBookDeleted}
        />

        <ProcessStudentReturnsModal 
          isOpen={showProcessStudentReturnsModal}
          onClose={() => setShowProcessStudentReturnsModal(false)}
          returnRequests={returnRequests}
          onAddNotification={onAddNotification}
          onReturnProcessed={handleStudentReturnProcessed}
          overdueBooks={overdueBooks}
        />

        <ViewBooksModal 
          isOpen={showViewBooksModal}
          onClose={() => setShowViewBooksModal(false)}
          books={books}
        />

        <ApproveReservationModal
          isOpen={showApproveReservationModal}
          onClose={() => setShowApproveReservationModal(false)}
          appointment={selectedAppointment}
          onApprove={handleConfirmApproveAppointment}
        />
        <DeclineReservationModal
          isOpen={showDeclineReservationModal}
          onClose={() => setShowDeclineReservationModal(false)}
          appointment={selectedAppointment}
          onConfirm={handleRejectAppointment}
        />
        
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
            setShowOverdueNotificationModal(false)
          }}
        />      </div>
    </div>
  )
}
