import { useState, useRef, useEffect } from 'react'

export default function StudentChatbot({ user, isFullPage = true, isMinimized = false, onMinimize = null, onAddNotification = null }) {
  const [text, setText] = useState('')
  const [messages, setMessages] = useState([
    { 
      from: 'ai', 
      text: 'Welcome to your Library Assistant. I can help you find books, reserve them, add to your wishlist, and answer questions about using the library. How can I help you today?',
      timestamp: new Date()
    }
  ])
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send(e) {
    e && e.preventDefault()
    if (!text.trim()) return

    const userMessage = text
    setMessages(m => [...m, { from: 'you', text: userMessage, timestamp: new Date() }])
    setText('')
    setLoading(true)

    try {
      const res = await fetch('/api/student-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          userName: user.name,
          userId: user.id
        })
      })
      
      const data = await res.json()
      
      if (res.ok && data.reply) {
        setMessages(m => [...m, { 
          from: 'ai', 
          text: data.reply,
          timestamp: new Date()
        }])
        
        // Show notification if action was performed
        if (data.action && onAddNotification) {
          const actionMessages = {
            'book_reserved': `Book reserved successfully`,
            'wishlist_added': `Book added to your wishlist`,
            'reservation_failed': `Could not complete reservation`,
            'wishlist_failed': `Could not add to wishlist`
          }
          if (actionMessages[data.action]) {
            onAddNotification(actionMessages[data.action], data.action.includes('failed') ? 'error' : 'success')
          }
        }
      } else {
        setMessages(m => [...m, { 
          from: 'ai', 
          text: 'Sorry, I encountered an error. Please try again.',
          timestamp: new Date(),
          error: true
        }])
      }
    } catch (err) {
      console.error('Chat error:', err)
      setMessages(m => [...m, { 
        from: 'ai', 
        text: 'Connection error. Please check your internet and try again.',
        timestamp: new Date(),
        error: true
      }])
    } finally {
      setLoading(false)
    }
  }

  const suggestedQuestions = [
    'Show me available books',
    'How do I reserve a book?',
    'Can you recommend a book?',
    'Add Mystery Book to wishlist',
    'How do returns work?'
  ]

  // Full page view
  if (isFullPage) {
    return (
      <div className="chatbot-full-page">
        <div className="chatbot-full-header">
          <div className="chatbot-header-content">
            <h2>Student Library Assistant</h2>
            <p>Find books, reserve, and learn to navigate the system</p>
          </div>
        </div>

        <div className="chatbot-full-container">
          <div className="chatbot-messages-area">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <p>No messages yet</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={`chatbot-message ${msg.from}`}>
                  <div className="message-avatar">
                    {msg.from === 'ai' ? 'LA' : 'You'}
                  </div>
                  <div className={`message-bubble ${msg.error ? 'error' : ''}`}>
                    {msg.text}
                    <div className="message-time">
                      {msg.timestamp?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="chatbot-message ai">
                <div className="message-avatar">LA</div>
                <div className="message-bubble">
                  <div className="loader-dots">
                    <div></div>
                    <div></div>
                    <div></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length === 1 && (
            <div className="chatbot-suggestions">
              <p className="suggestions-title">Quick questions:</p>
              <div className="suggestions-grid">
                {suggestedQuestions.map((q, idx) => (
                  <button key={idx} onClick={() => setText(q)} className="suggestion-btn">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={send} className="chatbot-input-form">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Ask me anything about books and the library..."
              className="chatbot-input"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !text.trim()} className="chatbot-send-btn">
              {loading ? '...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Floating widget view
  return (
    <div className={`chatbot-floating-widget ${isMinimized ? 'minimized' : ''}`}>
      {!isMinimized && (
        <>
          <div className="chatbot-widget-header">
            <div>
              <h3>Student Chat</h3>
            </div>
            <button onClick={() => onMinimize && onMinimize(true)} className="minimize-btn" title="Minimize">
              −
            </button>
          </div>

          <div className="chatbot-widget-messages">
            {messages.slice(-3).map((msg, idx) => (
              <div key={idx} className={`widget-msg ${msg.from}`}>
                <div className={`widget-bubble ${msg.error ? 'error' : ''}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="widget-msg ai">
                <div className="widget-bubble">
                  <div className="loader-dots-small">
                    <div></div>
                    <div></div>
                    <div></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={send} className="chatbot-widget-form">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Ask..."
              className="chatbot-widget-input"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !text.trim()} className="chatbot-widget-send">
              Send
            </button>
          </form>
        </>
      )}

      {isMinimized && (
        <button onClick={() => onMinimize && onMinimize(false)} className="expand-btn" title="Open Chat">
          💬
        </button>
      )}
    </div>
  )
}
