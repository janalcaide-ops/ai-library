import { useState, useEffect } from 'react'

export default function AppointmentForm() {
  const [books, setBooks] = useState([])
  const [appointments, setAppointments] = useState([])
  const [bookId, setBookId] = useState('')
  const [userName, setUserName] = useState(localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).name : '')
  const [date, setDate] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadData() {
      try {
        const [booksRes, apptRes] = await Promise.all([
          fetch('/api/books'),
          fetch(`/api/appointments/user/${userName}`)
        ])
        const booksData = await booksRes.json()
        setBooks(booksData)
        if (booksData.length > 0 && !bookId) setBookId(booksData[0].id)
        
        if (userName) {
          const apptData = await apptRes.json()
          setAppointments(apptData)
        }
      } catch (err) {
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [userName])

  async function submit(e) {
    e.preventDefault()
    if (!bookId || !userName || !date) {
      alert('Please fill all fields')
      return
    }
    
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ book_id: bookId, user_name: userName, date })
      })
      
      if (res.ok) {
        const newAppt = await res.json()
        setAppointments([...appointments, newAppt])
        setDate('')
        alert('Appointment scheduled successfully!')
      } else {
        const err = await res.json()
        alert('Error: ' + (err.error || 'unknown'))
      }
    } catch (err) {
      alert('Error creating appointment: ' + err.message)
    }
  }

  const handleCancelAppointment = async (id) => {
    if (confirm('Cancel this appointment?')) {
      try {
        await fetch(`/api/appointments/${id}`, { method: 'DELETE' })
        setAppointments(appointments.filter(a => a.id !== id))
        alert('Appointment cancelled')
      } catch (err) {
        alert('Error cancelling appointment')
      }
    }
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="search-section">
      <form onSubmit={submit} className="card" style={{ maxWidth: '500px', margin: '0 auto 2rem' }}>
        <h2>Schedule an Appointment</h2>
        
        <label>Your Name</label>
        <input 
          type="text"
          placeholder="Your name" 
          value={userName} 
          onChange={e => setUserName(e.target.value)} 
          required 
          className="form-input"
        />
        
        <label>Select Book</label>
        <select value={bookId} onChange={e => setBookId(e.target.value)} className="form-select" required>
          <option value="">-- Choose a book --</option>
          {books.map(b => (
            <option key={b.id} value={b.id}>
              {b.title} by {b.author}
            </option>
          ))}
        </select>
        
        <label>Preferred Date</label>
        <input 
          type="date" 
          value={date} 
          onChange={e => setDate(e.target.value)} 
          required 
          className="form-input"
        />
        
        <button type="submit" className="btn-primary" style={{ width: '100%' }}>
          Schedule Appointment
        </button>
      </form>

      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <h2>Your Appointments</h2>
        {appointments.length > 0 ? (
          <div className="appointments-list">
            {appointments.map(apt => (
              <div key={apt.id} className="appointment-item">
                <div className="apt-date">{apt.date}</div>
                <div className="apt-info">
                  <p className="apt-title">{apt.book_title || 'Book ' + apt.book_id}</p>
                  <p className="apt-time">Scheduled with {apt.user_name}</p>
                </div>
                <div className="apt-actions">
                  <button 
                    onClick={() => handleCancelAppointment(apt.id)} 
                    className="apt-action-btn cancel"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="no-results">No appointments yet</p>
        )}
      </div>
    </div>
  )
}
