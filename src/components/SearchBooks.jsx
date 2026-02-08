import { useState, useEffect } from 'react'
import BookCard from './BookCard'
import ReservationModal from './ReservationModal'
import WishlistConfirmModal from './WishlistConfirmModal'
import WishlistSuccessModal from './WishlistSuccessModal'

export default function SearchBooks() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recent')
  const [filtered, setFiltered] = useState([])
  const [showReservationModal, setShowReservationModal] = useState(false)
  const [selectedBook, setSelectedBook] = useState(null)
  const [showWishlistConfirmModal, setShowWishlistConfirmModal] = useState(false)
  const [showWishlistSuccessModal, setShowWishlistSuccessModal] = useState(false)
  const [wishlistBook, setWishlistBook] = useState(null)

  // Get unique departments from books
  const getUniqueDepartments = () => {
    if (!books || books.length === 0) return []
    const depts = new Set(books.map(b => b.department || 'Uncategorized').filter(Boolean))
    return Array.from(depts).sort()
  }

  useEffect(() => {
    // Load books from backend
    fetchBooks()
  }, [])

  const fetchBooks = () => {
    fetch('/api/books')
      .then(r => r.json())
      .then(data => {
        setBooks(data)
        setFiltered(data)
        // If another view requested a book reservation, open it now
        try {
          const openId = localStorage.getItem('openReserveFor')
          if (openId) {
            const bookToOpen = data.find(b => String(b.id) === String(openId))
            if (bookToOpen) {
              setSelectedBook(bookToOpen)
              setShowReservationModal(true)
            }
            localStorage.removeItem('openReserveFor')
          }
        } catch (e) {
          console.error('Error handling openReserveFor flag', e)
        }
      })
      .catch(err => console.error('Error loading books:', err))
  }

  useEffect(() => {
    let result = books.filter(b => 
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase())
    )

    if (filter !== 'all') {
      result = result.filter(b => (b.department || 'Uncategorized') === filter)
    }

    if (sortBy === 'recent') {
      result.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    } else if (sortBy === 'title') {
      result.sort((a, b) => a.title.localeCompare(b.title))
    }

    setFiltered(result)
  }, [search, filter, sortBy, books])

  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const handleWishlist = (bookId) => {
    if (!user.name) {
      alert('Please login to add to wishlist')
      return
    }
    
    const book = books.find(b => b.id === bookId)
    if (!book) return
    
    setWishlistBook(book)
    setShowWishlistConfirmModal(true)
  }

  const handleWishlistConfirmed = () => {
    setShowWishlistConfirmModal(false)
    setShowWishlistSuccessModal(true)
  }

  const handleReserve = async (bookId) => {
    const book = books.find(b => b.id === bookId)
    if (!book) return
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (!user.name) {
      alert('Please login to reserve a book')
      return
    }
    
    try {
      // Refresh this book's data to get current availability before opening modal
      const response = await fetch(`/api/books/${bookId}`)
      if (response.ok) {
        const freshBook = await response.json()
        setSelectedBook(freshBook)
      } else {
        setSelectedBook(book)
      }
    } catch (err) {
      console.error('Error fetching book details:', err)
      setSelectedBook(book)
    }
    
    setShowReservationModal(true)
  }

  const handleReservationCreated = (reservation) => {
    // Refresh books so availability/reserved counts update
    fetchBooks()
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
          <option value="all">All Departments</option>
          {getUniqueDepartments().map(dept => (
            <option key={dept} value={dept}>{dept}</option>
          ))}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="filter-select">
          <option value="recent">Recently Added</option>
          <option value="title">Title (A-Z)</option>
        </select>
      </div>

      <div className="books-grid">
        {filtered.length > 0 ? (
          filtered.map(book => (
            <BookCard 
              key={book.id} 
              book={book} 
              onWishlist={handleWishlist}
              onReserve={handleReserve}
            />
          ))
        ) : (
          <p className="no-results">No books found. Try a different search!</p>
        )}
      </div>

      <ReservationModal
        isOpen={showReservationModal}
        onClose={() => { setShowReservationModal(false); setSelectedBook(null) }}
        book={selectedBook}
        userName={user.name}
        onReservationCreated={handleReservationCreated}
      />

      <WishlistConfirmModal
        isOpen={showWishlistConfirmModal}
        onClose={() => { setShowWishlistConfirmModal(false); setWishlistBook(null) }}
        book={wishlistBook}
        userName={user.name}
        onConfirm={handleWishlistConfirmed}
      />

      <WishlistSuccessModal
        isOpen={showWishlistSuccessModal}
        onClose={() => { setShowWishlistSuccessModal(false); setWishlistBook(null) }}
        bookTitle={wishlistBook?.title}
      />
    </div>
  )
}
