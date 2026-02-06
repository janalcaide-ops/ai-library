import { useEffect, useState } from 'react'

export default function BookList() {
  const [books, setBooks] = useState([])

  useEffect(() => {
    fetch('/api/books')
      .then(r => r.json())
      .then(setBooks)
  }, [])

  return (
    <div className="card">
      <h2>Books</h2>
      <ul>
        {books.map(b => (
          <li key={b.id}>
            <strong>{b.title}</strong> — {b.author} — available: {Math.max(0, b.total_copies - b.reserved_copies)}
          </li>
        ))}
      </ul>
    </div>
  )
}
