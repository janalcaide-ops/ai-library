import { useState } from 'react'

export default function DeleteBookModal({ isOpen, onClose, books, onBookDeleted }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedBook, setSelectedBook] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [filterDepartment, setFilterDepartment] = useState('All')
  const [filterSubject, setFilterSubject] = useState('All')
  const [filterGrade, setFilterGrade] = useState('All')

  const getUniqueDepartments = () => {
    if (!books || books.length === 0) return []
    const depts = new Set(books.map(b => b.department || 'Uncategorized').filter(Boolean))
    return Array.from(depts).sort()
  }

  const getUniqueSubjects = () => {
    if (!books || books.length === 0) return []
    const subjects = new Set(books.map(b => b.subject || 'General').filter(Boolean))
    return Array.from(subjects).sort()
  }

  const getUniqueGradeLevels = () => {
    if (!books || books.length === 0) return []
    const levels = new Set(books.map(b => b.gradeLevel || 'General').filter(Boolean))
    return Array.from(levels).sort()
  }

  const filteredBooks = books.filter(b => {
    const title = (b.title || '').toLowerCase()
    const author = (b.author || '').toLowerCase()
    const search = searchTerm.toLowerCase().trim()

    const matchesSearch = !search || title.includes(search) || author.includes(search)
    const matchesDept = filterDepartment === 'All' || (b.department || 'Uncategorized') === filterDepartment
    const matchesSubject = filterSubject === 'All' || (b.subject || 'General') === filterSubject
    const matchesGrade = filterGrade === 'All' || (b.gradeLevel || 'General') === filterGrade

    return matchesSearch && matchesDept && matchesSubject && matchesGrade
  })

  const handleSelectBook = (book) => {
    setSelectedBook(book)
    setConfirmDelete(false)
  }

  const handleDeleteBook = async () => {
    if (!selectedBook) return

    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/books/${selectedBook.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      })

      if (!res.ok) {
        throw new Error('Failed to delete book')
      }

      setSearchTerm('')
      setSelectedBook(null)
      setConfirmDelete(false)
      onBookDeleted(selectedBook.id)
    } catch (err) {
      setError(err.message || 'Error deleting book')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content delete-book-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🗑️ Delete Book from Library</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-form">
          {error && <div className="error-message">{error}</div>}

          {!selectedBook ? (
            <>
              <div className="form-group">
                <label>Search Books to Delete</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by title or author..."
                  className="form-input"
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Department</label>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="form-select"
                  >
                    <option value="All">All Departments</option>
                    {getUniqueDepartments().map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Subject</label>
                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="form-select"
                  >
                    <option value="All">All Subjects</option>
                    {getUniqueSubjects().map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Grade Level</label>
                  <select
                    value={filterGrade}
                    onChange={(e) => setFilterGrade(e.target.value)}
                    className="form-select"
                  >
                    <option value="All">All Grades</option>
                    {getUniqueGradeLevels().map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="books-view-container">
                <div className="books-display">
                  <div className="results-info">
                    <p>{filteredBooks.length} books found</p>
                  </div>

                  <div className="books-grid-delete">
                    {filteredBooks.length > 0 ? (
                      filteredBooks.map(book => (
                        <div 
                          key={book.id} 
                          className="book-card-delete" 
                          onClick={() => handleSelectBook(book)} 
                          style={{cursor: 'pointer'}}
                        >
                          <div className="book-cover-delete">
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
                          <div className="book-card-delete-info">
                            <h3 className="card-title">{book.title}</h3>
                            <p className="card-author">{book.author || 'Unknown'}</p>
                            <p className="card-subject"><strong>{book.subject || 'General'}</strong></p>
                            <div className="card-stats">
                              <span className="stat">Available: {Math.max(0, book.total_copies - (book.reserved_copies || 0))}</span>
                              <span className="stat">Total: {book.total_copies}</span>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="no-results">No books found</div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="selected-book-display">
                <div className="selected-book-image">
                  {selectedBook.image ? (
                    <img src={selectedBook.image} alt={selectedBook.title} />
                  ) : selectedBook.coverUrl ? (
                    <img src={selectedBook.coverUrl} alt={selectedBook.title} />
                  ) : (
                    <div className="cover-placeholder-large" style={{ background: `hsl(${Math.random()*360}, 70%, 50%)` }}>
                      {selectedBook.title.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="selected-book-info">
                  <h3>{selectedBook.title}</h3>
                  <p className="book-author">By {selectedBook.author}</p>
                  {selectedBook.isbn && <p>ISBN: {selectedBook.isbn}</p>}
                  <p className="book-copies">Total Copies: {selectedBook.total_copies}</p>
                  {selectedBook.description && <p className="book-description"><strong>Description:</strong> {selectedBook.description}</p>}
                </div>
              </div>

              {!confirmDelete ? (
                <div className="modal-actions">
                  <button
                    type="button"
                    className="modal-btn cancel"
                    onClick={() => setSelectedBook(null)}
                  >
                    Back to List
                  </button>
                  <button
                    type="button"
                    className="modal-btn delete-confirm"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Confirm Delete
                  </button>
                </div>
              ) : (
                <div className="confirmation-box">
                  <p className="warning-text">
                    ⚠️ Are you sure you want to delete "{selectedBook.title}"?
                  </p>
                  <p className="confirmation-text">
                    This action cannot be undone.
                  </p>
                  <div className="modal-actions">
                    <button
                      type="button"
                      className="modal-btn cancel"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="modal-btn delete-final"
                      disabled={loading}
                      onClick={handleDeleteBook}
                    >
                      {loading ? 'Deleting...' : 'Delete Permanently'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="modal-footer">
          Deleted books cannot be recovered
        </div>
      </div>
    </div>
  )
}
