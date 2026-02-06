import { useState, useEffect } from 'react'
import BookCard from './BookCard'

export default function SearchBooks() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('popular')
  const [filtered, setFiltered] = useState([])

  useEffect(() => {
    // Load books from backend
    fetch('/api/books')
      .then(r => r.json())
      .then(data => {
        // Enrich with demo data
        const enriched = data.map((b, i) => ({
          ...b,
          category: ['Fiction', 'Science', 'Technology', 'History', 'Self-Help'][i % 5],
          rating: (7 + Math.random() * 2).toFixed(1),
          available: Math.max(0, b.total_copies - (b.reserved_copies || 0))
        }))
        setBooks(enriched)
        setFiltered(enriched)
      })
  }, [])

  useEffect(() => {
    let result = books.filter(b => 
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase())
    )

    if (filter !== 'all') {
      result = result.filter(b => b.category === filter)
    }

    if (sortBy === 'available') {
      result.sort((a, b) => b.available - a.available)
    } else if (sortBy === 'popular') {
      result.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating))
    }

    setFiltered(result)
  }, [search, filter, sortBy, books])

  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const handleReserve = (bookId) => {
    if (!user.name) {
      alert('Please login to reserve books')
      return
    }
    const daysFromNow = 30
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + daysFromNow)
    
    fetch(`/api/books/${bookId}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: user.name, due_date: dueDate.toISOString().split('T')[0] })
    })
      .then(r => r.json())
      .then(data => alert(`Book reserved! Due on ${dueDate.toLocaleDateString()}`))
      .catch(err => alert('Error reserving book: ' + err.message))
  }

  const handleWishlist = (bookId) => {
    if (!user.name) {
      alert('Please login to add to wishlist')
      return
    }
    
    fetch(`/api/books/${bookId}/wishlist/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userName: user.name })
    })
      .then(r => r.json())
      .then(data => alert('Added to your wishlist!'))
      .catch(err => alert('Error adding to wishlist: ' + err.message))
  }

  return (
    <div className="search-section">
      <div className="search-header">
        <h1>Browse Our Catalog</h1>
        <p>Discover {books.length} books with smart search</p>
      </div>

      <div className="search-controls">
        <input 
          type="text" 
          placeholder="Search by title, author..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select">
          <option value="all">All Categories</option>
          <option value="Fiction">Fiction</option>
          <option value="Science">Science</option>
          <option value="Technology">Technology</option>
          <option value="History">History</option>
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="filter-select">
          <option value="popular">Most Popular</option>
          <option value="available">Most Available</option>
          <option value="recent">Recently Added</option>
        </select>
      </div>

      <div className="books-grid">
        {filtered.length > 0 ? (
          filtered.map(book => (
            <BookCard 
              key={book.id} 
              book={book} 
              onReserve={handleReserve}
              onWishlist={handleWishlist}
            />
          ))
        ) : (
          <p className="no-results">No books found. Try a different search!</p>
        )}
      </div>
    </div>
  )
}
