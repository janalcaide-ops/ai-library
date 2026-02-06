import { useState, useEffect } from 'react'

export default function StudentPage({ user, onNavigate, onLogout }) {
  const [borrowedBooks, setBorrowedBooks] = useState([])
  const [appointments, setAppointments] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadUserData() {
      try {
        const [booksRes, apptRes, wishRes] = await Promise.all([
          fetch(`/api/books/user/${user.name}/borrowed`),
          fetch(`/api/appointments/user/${user.name}`),
          fetch(`/api/books/user/${user.name}/wishlist`)
        ])
        setBorrowedBooks(await booksRes.json())
        setAppointments(await apptRes.json())
        setWishlist(await wishRes.json())
      } catch (err) {
        console.error('Failed to load user data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadUserData()
  }, [user.name])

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
          </div>
        </div>

        <div className="role-section">
          <h2>Your Borrowed Books</h2>
          <div className="appointments-list">
            {borrowedBooks.length > 0 ? (
              borrowedBooks.map(book => (
                <div key={book.id} className="appointment-item">
                  <div className="apt-date">Due</div>
                  <div className="apt-info">
                    <p className="apt-title">{book.book_title}</p>
                    <p className="apt-time">Due: {new Date(book.due_date).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No borrowed books yet</p>
            )}
          </div>
        </div>

        <div className="role-section">
          <h2>Your Appointments</h2>
          <div className="appointments-list">
            {appointments.length > 0 ? (
              appointments.map(apt => (
                <div key={apt.id} className="appointment-item">
                  <div className="apt-date">{new Date(apt.date).toLocaleDateString()}</div>
                  <div className="apt-info">
                    <p className="apt-title">{apt.book_title || 'Appointment'}</p>
                    <p className="apt-time">{apt.date}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No appointments scheduled</p>
            )}
          </div>
        </div>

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
          </div>
        </div>

        {wishlist.length > 0 && (
          <div className="role-section">
            <h2>Your Wishlist</h2>
            <div className="recommendations">
              <ul>
                {wishlist.map(book => (
                  <li key={book.id}>{book.title} by {book.author}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <button onClick={onLogout} className="logout-btn">Logout</button>
      </div>
    </div>
  )
}
