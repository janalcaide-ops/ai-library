import NotificationBell from './NotificationBell'

export default function Navigation({ user, onNavigate, onLogout, notifications = [], onClearNotification, onShowNotificationDetail }) {
  const role = user?.role

  return (
    <nav className="nav-header">
      <div className="nav-container">
        <div className="nav-logo" onClick={() => onNavigate('dashboard')} style={{cursor: 'pointer'}}>
          <span className="logo-icon">L</span>
          <h1>Librobot</h1>
        </div>

        {/* Show top menu only for students (hide for admin and librarian) */}
        {role === 'student' && (
          <div className="nav-menu">
            <button onClick={() => onNavigate('dashboard')} className="nav-link">Dashboard</button>
            <button onClick={() => onNavigate('books')} className="nav-link">Browse</button>
            <button onClick={() => onNavigate('chatbot')} className="nav-link">Ask AI</button>
          </div>
        )}

        <div className="nav-user">
          {role === 'student' && (
            <NotificationBell 
              notifications={notifications}
              onClearNotification={onClearNotification}
              onShowNotificationDetail={onShowNotificationDetail}
            />
          )}
          <span className="user-name">{user?.name || 'Guest'}</span>
          <button onClick={onLogout} className="logout-btn">Logout</button>
        </div>
      </div>
    </nav>
  )
}
