import { useState } from 'react'

// Simple NLP intent classifier
function classifyIntent(text) {
  const lower = text.toLowerCase()
  if (lower.includes('book') && (lower.includes('available') || lower.includes('where') || lower.includes('find'))) {
    return 'search_book'
  }
  if (lower.includes('recommend') || lower.includes('suggest') || lower.includes('like')) {
    return 'recommend'
  }
  if (lower.includes('borrow') || lower.includes('reserve') || lower.includes('how')) {
    return 'how_to_use'
  }
  if (lower.includes('due') || lower.includes('return') || lower.includes('overdue')) {
    return 'return_info'
  }
  if (lower.includes('available') || lower.includes('stock') || lower.includes('copies')) {
    return 'availability'
  }
  return 'general'
}

export default function ChatbotNLP(){
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [messages, setMessages] = useState([
    { from: 'ai', text: 'Hey! 👋 I\'m your AI Library Assistant. You can ask me about books, availability, borrowing, or I can help you search our catalog!', intent: null }
  ])
  const [loading, setLoading] = useState(false)

  async function send(e){
    e && e.preventDefault()
    if(!text) return
    
    const intent = classifyIntent(text)
    setMessages(m => [...m, { from: 'you', text, intent }])
    setText('')
    setUrl('')
    setLoading(true)

    try{
      const payload = { message: text, intent, url }
      if (url) payload.url = url
      const res = await fetch('/api/chat', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' }, 
        body: JSON.stringify(payload) 
      })
      const data = await res.json()
      setMessages(m => [...m, { from: 'ai', text: data.reply || 'Sorry, I couldn\'t process that.', intent }])
    }catch(err){
      setMessages(m => [...m, { from: 'ai', text: 'Error: Chat service unavailable' }])
    }finally{ setLoading(false) }
  }

  return (
    <div className="chatbot-container">
      <div className="chatbot-header">
        <h2>AI Library Assistant</h2>
        <p>Ask about books, availability, borrowing & more</p>
      </div>
      <div className="chat-window">
        {messages.map((m,i) => (
          <div key={i} className={`msg ${m.from}`}>
            <div className="msg-avatar">{m.from === 'ai' ? 'AI' : 'You'}</div>
            <div className="msg-bubble">
              {m.text}
              {m.intent && <small className="msg-intent">Intent: {m.intent}</small>}
            </div>
          </div>
        ))}
        {loading && <div className="msg ai"><div className="msg-avatar">AI</div><div className="msg-bubble">Thinking...</div></div>}
      </div>
      <form onSubmit={send} className="chat-form">
        <input 
          value={text} 
          onChange={e=>setText(e.target.value)} 
          placeholder="Ask anything... (e.g., 'Is Introduction to AI available?')" 
          className="chat-input"
        />
        <input 
          value={url} 
          onChange={e=>setUrl(e.target.value)} 
          placeholder="Optional: URL for context" 
          className="chat-url"
        />
        <button type="submit" disabled={loading} className="chat-send">
          {loading? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  )
}
