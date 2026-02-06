import { useState } from 'react'

export default function Signup({ onSignupSuccess, onNavigateToLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSignup(e) {
    e.preventDefault()
    setError('')

    // Client-side validation
    if (!email || !password || !name) {
      setError('All fields are required')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, role: 'student' })
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Account creation failed')
        setLoading(false)
        return
      }

      // Store token and user info
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      
      onSignupSuccess(data.user)
    } catch (err) {
      setError('Network error: ' + String(err))
      setLoading(false)
    }
  }

  return (
    <div className="login-container">
      <div className="login-box signup-box">
        <div className="login-header">
          <h1>Create Account</h1>
          <p>Join Librobot as a Student</p>
        </div>

        <form onSubmit={handleSignup} className="login-form">
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              required
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
            />
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading} className="login-btn">
            {loading ? 'Creating Account...' : 'Create Student Account'}
          </button>
        </form>

        <div className="signup-prompt">
          <p>Already have an account?</p>
          <button 
            type="button" 
            onClick={onNavigateToLogin}
            className="signup-link-btn"
          >
            Back to Login
          </button>
        </div>

        <div className="login-footer">
          Your data is secure and encrypted using Firebase
        </div>
      </div>
    </div>
  )
}
