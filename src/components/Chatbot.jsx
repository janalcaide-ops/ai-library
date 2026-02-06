import { useState } from 'react'

export default function Chatbot(){
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  async function send(e){
    e && e.preventDefault()
    if(!text) return
    setMessages(m => [...m, { from: 'you', text, url: url || null }])
    setText('')
    setUrl('')
    setLoading(true)
    try{
      const payload = { message: text }
      if (url) payload.url = url
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await res.json()
      setMessages(m => [...m, { from: 'ai', text: data.reply || 'no reply' }])
    }catch(err){
      setMessages(m => [...m, { from: 'ai', text: 'Error: could not reach chat service' }])
    }finally{ setLoading(false) }
  }

  return (
    <div className="card">
      <h3>AI Chatbot (MCP-enabled)</h3>
      <div className="chat-window">
        {messages.map((m,i) => <div key={i} className={`msg ${m.from}`}><strong>{m.from}:</strong> {m.text} {m.url && <small>(src: {m.url})</small>}</div>)}
      </div>
      <form onSubmit={send} className="chat-form">
        <input value={text} onChange={e=>setText(e.target.value)} placeholder="Ask the library assistant..." />
        <input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Optional: URL for context (MCP will scrape)" />
        <button type="submit" disabled={loading}>{loading? '...' : 'Send'}</button>
      </form>
    </div>
  )
}
