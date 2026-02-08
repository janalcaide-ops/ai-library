import { useState, useRef, useEffect } from 'react'

export default function ChatbotNLP({ isFullPage = true, isMinimized = false, onMinimize = null }) {
  const [text, setText] = useState('')
  const [messages, setMessages] = useState([
    { 
      from: 'ai', 
      text: 'Welcome to the Library Assistant. I can help you find books, check availability, manage reservations, and answer questions about our library. How can I assist you today?',
      timestamp: new Date()
    }
  ])
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  // Auto scroll to latest message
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
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
      })
      
      const data = await res.json()
      
      if (res.ok && data.reply) {
        setMessages(m => [...m, { 
          from: 'ai', 
          text: data.reply,
          timestamp: new Date()
        }])
      } else {
        setMessages(m => [...m, { 
          from: 'ai', 
          text: 'Sorry, I encountered an error processing your request. Please try again.',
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
    'What books are available?',
    'How do I reserve a book?',
    'Show me available books',
    'Can you recommend something?',
    'How do returns work?'
  ]

  // Full page view
  if (isFullPage) {
    return (
      <div className="chatbot-full-page">
        {/* Header */}
        <div className="chatbot-full-header">
          <div className="chatbot-header-content">
            <h2>Library Assistant</h2>
            <p>Intelligent search and support available 24/7</p>
          </div>
        </div>

        {/* Main Chat Container */}
        <div className="chatbot-full-container">
          {/* Messages Area */}
          <div className="chatbot-messages-area">
            {messages.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                <p>No messages yet</p>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`chatbot-message ${msg.from}`}
                >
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

          {/* Suggested Questions */}
          {messages.length === 1 && (
            <div className="chatbot-suggestions">
              <p className="suggestions-title">Quick questions:</p>
              <div className="suggestions-grid">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => setText(q)}
                    className="suggestion-btn"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <form onSubmit={send} className="chatbot-input-form">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Ask about books, availability, reservations..."
              className="chatbot-input"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="chatbot-send-btn"
            >
              {loading ? '...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Floating widget view (minimized)
  return (
    <div className={`chatbot-floating-widget ${isMinimized ? 'minimized' : ''}`}>
      {!isMinimized && (
        <>
          {/* Header */}
          <div className="chatbot-widget-header">
            <div>
              <h3>Chat Assistant</h3>
            </div>
            <button
              onClick={() => onMinimize && onMinimize(true)}
              className="minimize-btn"
              title="Minimize"
            >
              −
            </button>
          </div>

          {/* Messages Area */}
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

          {/* Input Area */}
          <form onSubmit={send} className="chatbot-widget-form">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Ask..."
              className="chatbot-widget-input"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="chatbot-widget-send"
            >
              Send
            </button>
          </form>
        </>
      )}

      {isMinimized && (
        <button
          onClick={() => onMinimize && onMinimize(false)}
          className="expand-btn"
          title="Open Chat"
        >
          +
        </button>
      )}
    </div>
  )
}
