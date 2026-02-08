export default function BookCard({ book, onReserve, onWishlist }) {
  const available = Math.max(0, book.total_copies - (book.reserved_copies || 0))

  return (
    <div className="book-card">
      <div className="book-cover">
        {book.image ? (
          <img src={book.image} alt={book.title} />
        ) : book.coverUrl ? (
          <img src={book.coverUrl} alt={book.title} />
        ) : (
          <div className="cover-placeholder" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
            {book.title.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>
      <div className="book-info">
        <h3>{book.title}</h3>
        <p className="author">{book.author}</p>
        <p className="category">{book.department || book.category || 'Uncategorized'}</p>
        <div className="book-actions">
          <button 
            onClick={() => onReserve && onReserve(book.id)}
            className="btn-reserve"
            disabled={available === 0}
            aria-disabled={available === 0}
            title={available === 0 ? 'No copies available' : 'Reserve this book'}
          >
            {available === 0 ? 'Unavailable' : 'Reserve'}
          </button>
          {onWishlist && (
            <button onClick={() => onWishlist(book.id)} className="btn-wishlist">
              ❤ Wishlist
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
