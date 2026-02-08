import { useState, useEffect } from 'react'
import './App.css'
import Login from './components/Login'
import Navigation from './components/Navigation'
import Dashboard from './components/Dashboard'
import SearchBooks from './components/SearchBooks'
import ChatbotNLP from './components/ChatbotNLP'
import StudentChatbot from './components/StudentChatbot'
import LibrarianChatbot from './components/LibrarianChatbot'
import StudentPage from './components/StudentPage'
import LibrarianPage from './components/LibrarianPage'
import AdminPage from './components/AdminPage'
import NotificationDetailModal from './components/NotificationDetailModal'

function App(){
  const [user, setUser] = useState(null)
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [loading, setLoading] = useState(true)
  const [allNotifications, setAllNotifications] = useState([])
  const [showNotificationDetail, setShowNotificationDetail] = useState(false)
  const [selectedNotification, setSelectedNotification] = useState(null)
  const [chatMinimized, setChatMinimized] = useState(true)

  useEffect(() => {
    // Check if user is already logged in
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (e) {
        localStorage.removeItem('user')
      }
    }
    setLoading(false)
  }, [])

  function handleLoginSuccess(loginUser) {
    setUser(loginUser)
    setCurrentPage('dashboard')
  }

  function handleSignupSuccess(signupUser) {
    setUser(signupUser)
    setCurrentPage('dashboard')
  }

  function handleLogout() {
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setCurrentPage('dashboard')
  }

  function handleNavigate(page) {
    setCurrentPage(page)
  }

  function handleShowNotificationDetail(notification) {
    setSelectedNotification(notification)
    setShowNotificationDetail(true)
  }

  function addNotification(message, type = 'info', fullNotificationObject = null) {
    if (!user) return
    const id = fullNotificationObject?.id || Date.now().toString()
    const notification = fullNotificationObject ? {
      id,
      ...fullNotificationObject,
      userName: user.name
    } : {
      id,
      message,
      type,
      timestamp: new Date().toISOString(),
      read: false,
      userName: user.name
    }
    setAllNotifications(prev => [notification, ...prev])
    return id
  }

  function clearNotification(id) {
    setAllNotifications(prev => prev.filter(n => n.id !== id))
  }

  // Filter notifications for current user only
  const userNotifications = user ? allNotifications.filter(n => n.userName === user.name) : []

  if (loading) {
    return <div className="loading">Loading...</div>
  }

  // Show login if not authenticated
  if (!user) {
    return (
      <Login 
        onLoginSuccess={handleLoginSuccess}
      />
    )
  }

  // Role-based homepage
  const renderRolePage = () => {
    switch(user.role) {
      case 'student':
        return <StudentPage 
          user={user} 
          onNavigate={handleNavigate} 
          onLogout={handleLogout}
          onAddNotification={addNotification}
        />
      case 'librarian':
        return <LibrarianPage 
          user={user} 
          onNavigate={handleNavigate} 
          onLogout={handleLogout}
          onAddNotification={addNotification}
        />
      case 'admin':
        return <AdminPage user={user} onNavigate={handleNavigate} onLogout={handleLogout} />
      default:
        return <Dashboard user={user} />
    }
  }

  const renderPage = () => {
    switch(currentPage) {
      case 'dashboard':
        return renderRolePage()
      case 'books':
        return <SearchBooks />
      case 'chatbot':
        if (user.role === 'student') {
          return <StudentChatbot isFullPage={true} user={user} onAddNotification={addNotification} />
        } else if (user.role === 'librarian') {
          return <LibrarianChatbot isFullPage={true} user={user} onAddNotification={addNotification} />
        }
        return <ChatbotNLP isFullPage={true} />
      default:
        return renderRolePage()
    }
  }

  return (
    <div className="app">
      <Navigation 
        user={user} 
        onNavigate={handleNavigate} 
        onLogout={handleLogout}
        notifications={userNotifications}
        onClearNotification={clearNotification}
        onShowNotificationDetail={handleShowNotificationDetail}
      />
      <main className="main-content">
        {renderPage()}
      </main>

      {/* Floating Chat Button - only on non-chatbot pages */}
      {currentPage !== 'chatbot' && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 40
        }}>
          {chatMinimized ? (
            <button
              onClick={() => setChatMinimized(false)}
              className="expand-btn"
              title="Chat with AI"
            >
              {user.role === 'librarian' ? '📚' : '💬'}
            </button>
          ) : (
            <>
              {user.role === 'student' && (
                <StudentChatbot 
                  isFullPage={false} 
                  isMinimized={chatMinimized}
                  onMinimize={setChatMinimized}
                  user={user}
                  onAddNotification={addNotification}
                />
              )}
              {user.role === 'librarian' && (
                <LibrarianChatbot 
                  isFullPage={false} 
                  isMinimized={chatMinimized}
                  onMinimize={setChatMinimized}
                  user={user}
                  onAddNotification={addNotification}
                />
              )}
              {user.role !== 'student' && user.role !== 'librarian' && (
                <ChatbotNLP 
                  isFullPage={false} 
                  isMinimized={chatMinimized}
                  onMinimize={setChatMinimized}
                />
              )}
            </>
          )}
        </div>
      )}

      <footer className="app-footer">
        <p>AI Librobot — Your Smart Library Assistant</p>
        <small>Role: {user.role.toUpperCase()} | Powered by AI & Modern Web Tech</small>
      </footer>
      <NotificationDetailModal
        isOpen={showNotificationDetail}
        onClose={() => setShowNotificationDetail(false)}
        notification={selectedNotification}
      />
    </div>
  )
}

export default App
