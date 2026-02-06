import { useState } from 'react'

export default function LibrarianModal({ onClose, onCreated }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!name || !email || !password) {
      setError('All fields are required')
      return
    }

    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/admin/create-librarian', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, email, password })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to create librarian')
        setLoading(false)
        return
      }

      // Show success with credentials
      setSuccess({ email, password, user: data.user })
      if (onCreated) onCreated(data.user)
    } catch (err) {
      setError('Network error: ' + String(err))
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text) => {
    try {
      navigator.clipboard.writeText(text)
      alert('Copied to clipboard')
    } catch (e) {
      // fallback
      prompt('Copy this value', text)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{success ? 'Librarian Created' : 'Create Librarian Account'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {!success ? (
          <form onSubmit={handleSubmit} className="modal-form">
            <div className="form-group">
              <label>Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {error && <div className="error-message">{error}</div>}

            <div className="modal-actions">
              <button type="button" onClick={onClose} className="modal-btn cancel">Cancel</button>
              <button type="submit" disabled={loading} className="modal-btn save">{loading ? 'Creating...' : 'Create Librarian'}</button>
            </div>
          </form>
        ) : (
          <div className="modal-form">
            <div className="form-group">
              <label>Account Created</label>
              <p className="success-message">Librarian account was created successfully.</p>
            </div>

            <div className="form-group">
              <label>Email</label>
              <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                <code style={{padding: '0.25rem 0.5rem', background: '#f3f4f6', borderRadius: 4}}>{success.email}</code>
                <button type="button" className="action-btn-small" onClick={() => handleCopy(success.email)}>Copy</button>
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                <code style={{padding: '0.25rem 0.5rem', background: '#f3f4f6', borderRadius: 4}}>{success.password}</code>
                <button type="button" className="action-btn-small" onClick={() => handleCopy(success.password)}>Copy</button>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" onClick={onClose} className="modal-btn save">Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
