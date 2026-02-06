export default function BookCard({ book, onReserve, onWishlist }) {
  return (
    <div className="book-card">
      <div className="book-cover">
        {book.coverUrl ? (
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
        <p className="category">{book.category || 'General'}</p>
        <div className="book-meta">
          <span className="rating">★ {book.rating || '8.5'}/10</span>
          <span className={`availability ${book.available > 0 ? 'available' : 'unavailable'}`}>
            {book.available > 0 ? `${book.available} available` : 'Reserved'}
          </span>
        </div>
        <div className="book-actions">
          <button 
            onClick={() => onReserve(book.id)} 
            disabled={book.available <= 0} 
            className="btn-reserve"
          >
            {book.available > 0 ? 'Reserve' : 'Unavailable'}
          </button>
          {onWishlist && (
            <button onClick={() => onWishlist(book.id)} className="btn-secondary">
              Add to Wishlist
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
