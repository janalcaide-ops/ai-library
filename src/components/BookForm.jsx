import { useState } from 'react'

export default function BookForm({ onAdded }) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')

  async function submit(e) {
    e.preventDefault()
    const res = await fetch('/api/books', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, author }) })
    if (res.ok) {
      setTitle('')
      setAuthor('')
      onAdded && onAdded()
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h3>Add Book</h3>
      <input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} required />
      <input placeholder="Author" value={author} onChange={e => setAuthor(e.target.value)} />
      <button type="submit">Add</button>
    </form>
  )
}
