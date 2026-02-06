import { useState, useEffect } from 'react'
import './App.css'
import Login from './components/Login'
import Navigation from './components/Navigation'
import Dashboard from './components/Dashboard'
import SearchBooks from './components/SearchBooks'
import ChatbotNLP from './components/ChatbotNLP'
import AppointmentForm from './components/AppointmentForm'
import StudentPage from './components/StudentPage'
import LibrarianPage from './components/LibrarianPage'
import AdminPage from './components/AdminPage'

function App(){
  const [user, setUser] = useState(null)
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [loading, setLoading] = useState(true)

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
        return <StudentPage user={user} onNavigate={handleNavigate} onLogout={handleLogout} />
      case 'librarian':
        return <LibrarianPage user={user} onNavigate={handleNavigate} onLogout={handleLogout} />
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
      case 'appointments':
        return <AppointmentForm />
      case 'chatbot':
        return <ChatbotNLP />
      default:
        return renderRolePage()
    }
  }

  return (
    <div className="app">
      <Navigation user={user} onNavigate={handleNavigate} onLogout={handleLogout} />
      <main className="main-content">
        {renderPage()}
      </main>
      <footer className="app-footer">
        <p>AI Librobot — Your Smart Library Assistant</p>
        <small>Role: {user.role.toUpperCase()} | Powered by AI & Modern Web Tech</small>
      </footer>
    </div>
  )
}

export default App
