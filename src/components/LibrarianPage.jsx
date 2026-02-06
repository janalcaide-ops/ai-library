import { useState, useEffect } from 'react'

export default function LibrarianPage({ user, onNavigate, onLogout }) {
  const [books, setBooks] = useState([])
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [booksRes, apptRes] = await Promise.all([
          fetch('/api/books'),
          fetch('/api/appointments')
        ])
        setBooks(await booksRes.json())
        setAppointments(await apptRes.json())
      } catch (err) {
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const totalBooks = books.length
  const availableBooks = books.reduce((sum, b) => sum + Math.max(0, b.total_copies - (b.reserved_copies || 0)), 0)
  const borrowedBooks = books.reduce((sum, b) => sum + (b.reserved_copies || 0), 0)

  const handleApproveAppointment = async (id) => {
    try {
      await fetch(`/api/appointments/${id}`, { method: 'DELETE' })
      setAppointments(appointments.filter(a => a.id !== id))
      alert('Appointment approved!')
    } catch (err) {
      alert('Error approving appointment')
    }
  }

  const handleRejectAppointment = async (id) => {
    try {
      await fetch(`/api/appointments/${id}`, { method: 'DELETE' })
      setAppointments(appointments.filter(a => a.id !== id))
      alert('Appointment rejected!')
    } catch (err) {
      alert('Error rejecting appointment')
    }
  }

  const handleAddBook = () => {
    const title = prompt('Book title:')
    const author = prompt('Author:')
    const copies = prompt('Number of copies:', '1')
    
    if (title && author) {
      fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, author, total_copies: parseInt(copies) || 1 })
      })
        .then(r => r.json())
        .then(newBook => {
          setBooks([...books, newBook])
          alert('Book added!')
        })
        .catch(err => alert('Error adding book'))
    }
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
              <span className="card-number">{borrowedBooks}</span>
              <p>Currently Borrowed</p>
              <small>out of library</small>
            </div>
            <div className="role-card">
              <span className="card-number">{appointments.length}</span>
              <p>Pending Requests</p>
              <small>need action</small>
            </div>
          </div>
        </div>

        <div className="role-section">
          <h2>Book Management</h2>
          <div className="action-buttons">
            <button onClick={handleAddBook} className="action-btn">
              Add New Book
            </button>
            <button onClick={() => onNavigate('books')} className="action-btn">
              View All Books
            </button>
            <button className="action-btn">
              Process Returns
            </button>
            <button className="action-btn">
              Generate Reports
            </button>
          </div>
        </div>

        <div className="role-section">
          <h2>Pending Appointments ({appointments.length})</h2>
          <div className="appointments-list">
            {appointments.length > 0 ? (
              appointments.map(apt => (
                <div key={apt.id} className="appointment-item">
                  <div className="apt-date">New</div>
                  <div className="apt-info">
                    <p className="apt-title">{apt.user_name} - {apt.book_title}</p>
                    <p className="apt-time">{apt.date}</p>
                  </div>
                  <div className="apt-actions">
                    <button onClick={() => handleApproveAppointment(apt.id)} className="apt-action-btn approve">
                      Approve
                    </button>
                    <button onClick={() => handleRejectAppointment(apt.id)} className="apt-action-btn cancel">
                      Reject
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="no-results">No pending appointments</p>
            )}
          </div>
        </div>

        <div className="role-section">
          <h2>Library Management</h2>
          <div className="action-buttons">
            <button className="action-btn">
              User Statistics
            </button>
            <button className="action-btn">
              Activity Reports
            </button>
            <button className="action-btn">
              System Settings
            </button>
          </div>
        </div>

        <button onClick={onLogout} className="logout-btn">Logout</button>
      </div>
    </div>
  )
}
