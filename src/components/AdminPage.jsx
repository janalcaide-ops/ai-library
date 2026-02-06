import { useState, useEffect } from 'react'
import EditUserModal from './EditUserModal'

export default function AdminPage({ user, onNavigate, onLogout }) {
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalLibrarians: 0,
    totalAdmins: 0,
    totalBooks: 0,
    borrowedBooks: 0,
    totalAppointments: 0,
    pendingAppointments: 0
  })
  const [allUsers, setAllUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState(null)
  const [showUserList, setShowUserList] = useState(false)
  const [showAddLibrarian, setShowAddLibrarian] = useState(false)
  const [librarianForm, setLibrarianForm] = useState({
    name: '',
    email: '',
    password: ''
  })
  const [librarianError, setLibrarianError] = useState('')
  const [librarianLoading, setLibrarianLoading] = useState(false)
  const [features, setFeatures] = useState({
    chatbot: localStorage.getItem('feature_chatbot') !== 'false',
    mcp: localStorage.getItem('feature_mcp') !== 'false',
    recommendations: localStorage.getItem('feature_recommendations') !== 'false',
    notifications: localStorage.getItem('feature_notifications') !== 'false'
  })

  useEffect(() => {
    loadAdminData()
  }, [])

  async function loadAdminData() {
    try {
      const token = localStorage.getItem('token')
      const headers = {
        'Authorization': `Bearer ${token}`
      }

      const [statsRes, usersRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/users', { headers })
      ])

      const statsData = await statsRes.json()
      const usersData = await usersRes.json()

      setStats(statsData)
      // Filter out admin accounts, keep only students and librarians
      setAllUsers(usersData.filter(u => u.role !== 'admin'))
    } catch (err) {
      console.error('Failed to load admin data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteUser = async (uid) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/admin/users/${uid}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!res.ok) {
        alert('Failed to delete user')
        return
      }

      // Remove from local state
      setAllUsers(allUsers.filter(u => u.uid !== uid))
      alert('User deleted successfully')
    } catch (err) {
      console.error('Delete error:', err)
      alert('Failed to delete user')
    }
  }

  const handleEditUser = (user) => {
    setSelectedUser(user)
  }

  const handleSaveUser = (updatedUser) => {
    setAllUsers(allUsers.map(u => u.uid === updatedUser.uid ? updatedUser : u))
    setSelectedUser(null)
    alert('User updated successfully')
    loadAdminData()
  }

  const handleToggleFeature = (featureName) => {
    const newValue = !features[featureName]
    const newFeatures = { ...features, [featureName]: newValue }
    setFeatures(newFeatures)
    localStorage.setItem(`feature_${featureName}`, newValue)
  }

  const handleLibrarianFormChange = (e) => {
    const { name, value } = e.target
    setLibrarianForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleAddLibrarian = async (e) => {
    e.preventDefault()
    setLibrarianError('')
    setLibrarianLoading(true)

    // Validate form
    if (!librarianForm.name || !librarianForm.email || !librarianForm.password) {
      setLibrarianError('All fields are required')
      setLibrarianLoading(false)
      return
    }

    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/admin/create-librarian', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: librarianForm.name,
          email: librarianForm.email,
          password: librarianForm.password
        })
      })

      const data = await res.json()

      if (!res.ok) {
        setLibrarianError(data.error || 'Failed to create librarian account')
        setLibrarianLoading(false)
        return
      }

      alert('Librarian account created successfully!\nEmail: ' + librarianForm.email + '\nPassword: ' + librarianForm.password)
      setLibrarianForm({ name: '', email: '', password: '' })
      setShowAddLibrarian(false)
      loadAdminData()
    } catch (err) {
      setLibrarianError('Error: ' + String(err))
    } finally {
      setLibrarianLoading(false)
    }
  }

  if (loading) return <div className="loading">Loading...</div>

  return (
    <div className="role-page">
      <div className="page-hero">
        <h1>Admin Dashboard</h1>
        <p>System Administration - {user.name}</p>
      </div>

      <div className="role-content">
        {/* System Statistics */}
        <div className="role-section">
          <h2>System Statistics</h2>
          <div className="role-card-grid">
            <div className="role-card">
              <span className="card-number">{stats.totalUsers}</span>
              <p>Total Users</p>
              <small>{stats.activeUsers} students</small>
            </div>
            <div className="role-card">
              <span className="card-number">{stats.totalLibrarians}</span>
              <p>Librarians</p>
              <small>staff members</small>
            </div>
            <div className="role-card">
              <span className="card-number">{stats.totalBooks}</span>
              <p>Books</p>
              <small>in system</small>
            </div>
            <div className="role-card">
              <span className="card-number">{stats.totalAppointments}</span>
              <p>Appointments</p>
              <small>{stats.pendingAppointments} pending</small>
            </div>
          </div>
        </div>

        {/* Library Metrics */}
        <div className="role-section">
          <h2>Library Metrics</h2>
          <div className="metrics-grid">
            <div className="metric">
              <p className="metric-label">Total Books</p>
              <p className="metric-value">{stats.totalBooks}</p>
            </div>
            <div className="metric">
              <p className="metric-label">Books Borrowed</p>
              <p className="metric-value">{stats.borrowedBooks}</p>
            </div>
            <div className="metric">
              <p className="metric-label">Pending Requests</p>
              <p className="metric-value">{stats.pendingAppointments}</p>
            </div>
            <div className="metric">
              <p className="metric-label">Active Users</p>
              <p className="metric-value">{stats.activeUsers}</p>
            </div>
          </div>
        </div>

        {/* Manage Users & Librarians */}
        <div className="role-section">
          <div className="section-header">
            <h2>Manage Users & Librarians</h2>
            <button 
              onClick={() => setShowUserList(!showUserList)}
              className="toggle-btn"
            >
              {showUserList ? 'Hide ▼' : 'Show ▶'}
            </button>
          </div>
          
          {showUserList && (
            <div className="users-list">
              {allUsers.length > 0 ? (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map(u => (
                      <tr key={u.uid}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`role-badge ${u.role}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="actions-cell">
                          <button 
                            onClick={() => handleEditUser(u)}
                            className="action-btn-small edit"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(u.uid)}
                            className="action-btn-small delete"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="no-results">No users registered</p>
              )}
            </div>
          )}
        </div>

        {/* Add Librarian Account */}
        <div className="role-section">
          <div className="section-header">
            <h2>Add Librarian Account</h2>
            <button 
              onClick={() => setShowAddLibrarian(!showAddLibrarian)}
              className="toggle-btn"
            >
              {showAddLibrarian ? 'Hide ▼' : 'Show ▶'}
            </button>
          </div>
          
          {showAddLibrarian && (
            <form onSubmit={handleAddLibrarian} className="add-librarian-form">
              <div className="form-group">
                <label>Librarian Name</label>
                <input
                  type="text"
                  name="name"
                  value={librarianForm.name}
                  onChange={handleLibrarianFormChange}
                  placeholder="Enter librarian name"
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={librarianForm.email}
                  onChange={handleLibrarianFormChange}
                  placeholder="Enter email"
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={librarianForm.password}
                  onChange={handleLibrarianFormChange}
                  placeholder="Enter password"
                  required
                />
              </div>

              {librarianError && (
                <div className="error-message">{librarianError}</div>
              )}

              <button 
                type="submit" 
                disabled={librarianLoading}
                className="admin-btn"
              >
                {librarianLoading ? 'Creating...' : 'Create Librarian Account'}
              </button>
            </form>
          )}
        </div>

        {/* Feature Management */}
        <div className="role-section">
          <h2>Feature Management</h2>
          <div className="feature-toggle">
            <div className="feature-item">
              <input 
                type="checkbox" 
                id="chatbot" 
                checked={features.chatbot}
                onChange={() => handleToggleFeature('chatbot')}
              />
              <label htmlFor="chatbot">AI Chatbot Enabled</label>
            </div>
            <div className="feature-item">
              <input 
                type="checkbox" 
                id="mcp" 
                checked={features.mcp}
                onChange={() => handleToggleFeature('mcp')}
              />
              <label htmlFor="mcp">Web Scraper Active</label>
            </div>
            <div className="feature-item">
              <input 
                type="checkbox" 
                id="recommendations" 
                checked={features.recommendations}
                onChange={() => handleToggleFeature('recommendations')}
              />
              <label htmlFor="recommendations">Book Recommendations</label>
            </div>
            <div className="feature-item">
              <input 
                type="checkbox" 
                id="notifications" 
                checked={features.notifications}
                onChange={() => handleToggleFeature('notifications')}
              />
              <label htmlFor="notifications">User Notifications</label>
            </div>
          </div>
        </div>

        <button onClick={onLogout} className="logout-btn">Logout</button>
      </div>

      {/* Edit User Modal */}
      {selectedUser && (
        <EditUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSave={handleSaveUser}
        />
      )}
    </div>
  )
}
