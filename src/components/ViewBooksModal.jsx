import { useEffect, useState } from 'react'

export default function ViewBooksModal({ isOpen, onClose, books }) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('All')
  const [selectedGradeLevel, setSelectedGradeLevel] = useState('All')
  const [selectedSubject, setSelectedSubject] = useState('All')
  const [filteredBooks, setFilteredBooks] = useState([])
  const [openDropdown, setOpenDropdown] = useState(null) // Only one dropdown open at a time
  const [selectedBook, setSelectedBook] = useState(null)

  const toggleDropdown = (filterName) => {
    setOpenDropdown(openDropdown === filterName ? null : filterName)
  }

  const handleSelectBook = (book) => {
    setSelectedBook(book)
  }

  const closePreview = () => setSelectedBook(null)

  // Get unique values from ACTUAL books data only
  const getUniqueDepartments = () => {
    if (!books || books.length === 0) return []
    const depts = new Set(books.map(b => b.department || 'Uncategorized').filter(Boolean))
    return Array.from(depts).sort()
  }

  const getUniqueGradeLevels = () => {
    if (!books || books.length === 0) return []
    const levels = new Set(books.map(b => b.gradeLevel || 'General').filter(Boolean))
    return Array.from(levels).sort()
  }

  const getUniqueSubjects = () => {
    if (!books || books.length === 0) return []
    if (selectedDepartment === 'All') {
      // Show all subject values from all books
      const subjects = new Set(books.map(b => b.subject || 'General').filter(Boolean))
      return Array.from(subjects).sort()
    }
    // Show only subjects from books with selected department
    const filteredByDept = books.filter(b => (b.department || 'Uncategorized') === selectedDepartment)
    const subjects = new Set(filteredByDept.map(b => b.subject || 'General').filter(Boolean))
    return Array.from(subjects).sort()
  }

  useEffect(() => {
    if (!isOpen) return
    
    const searchLower = searchTerm.toLowerCase().trim()
    
    const filtered = books.filter(book => {
      const bookTitle = (book.title || '').toLowerCase()
      const bookAuthor = (book.author || '').toLowerCase()
      const bookSubject = (book.subject || 'General')
      const bookDepartment = (book.department || 'Uncategorized')
      const bookGradeLevel = (book.gradeLevel || 'General')
      const bookDescription = (book.description || '').toLowerCase()
      
      // Search matches if search term found in any field
      const matchesSearch = !searchLower || 
        bookTitle.includes(searchLower) ||
        bookAuthor.includes(searchLower) ||
        bookSubject.toLowerCase().includes(searchLower) ||
        bookDepartment.toLowerCase().includes(searchLower) ||
        bookGradeLevel.toLowerCase().includes(searchLower) ||
        bookDescription.includes(searchLower)
      
      // Filter matches - exact comparison with actual book data
      const matchesDepartment = selectedDepartment === 'All' || bookDepartment === selectedDepartment
      const matchesGradeLevel = selectedGradeLevel === 'All' || bookGradeLevel === selectedGradeLevel
      const matchesSubject = selectedSubject === 'All' || bookSubject === selectedSubject
      
      return matchesSearch && matchesDepartment && matchesGradeLevel && matchesSubject
    })
    setFilteredBooks(filtered)
  }, [searchTerm, selectedDepartment, selectedGradeLevel, selectedSubject, books])

  const handleClearFilters = () => {
    setSearchTerm('')
    setSelectedDepartment('All')
    setSelectedGradeLevel('All')
    setSelectedSubject('All')
  }

  if (!isOpen) return null

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content modal-content-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>All Books</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>

        <div className="search-bar-container">
          <input
            type="text"
            placeholder="Search books, authors, subjects, departments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="books-view-container">
          {/* Filter Sidebar */}
          <div className="filter-sidebar">
            <div className="filter-header">
              <h3>🔍 Filters</h3>
              <div style={{fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem'}}>
                Books: {books?.length || 0} | Depts: {getUniqueDepartments().length}
              </div>
              {(selectedDepartment !== 'All' || selectedGradeLevel !== 'All' || selectedSubject !== 'All') && (
                <button onClick={handleClearFilters} className="clear-filters-btn">Clear</button>
              )}
            </div>

            {/* Department Filter */}
            <div className="filter-section">
              <button 
                className="filter-section-title"
                onClick={() => toggleDropdown('department')}
              >
                <span>Department</span>
                <span className="expand-icon">{openDropdown === 'department' ? '▼' : '▶'}</span>
              </button>
              {openDropdown === 'department' && (
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="radio"
                      name="department"
                      value="All"
                      checked={selectedDepartment === 'All'}
                      onChange={(e) => {
                        setSelectedDepartment(e.target.value)
                        setSelectedSubject('All')
                      }}
                    />
                    <span>All Departments</span>
                  </label>
                  {getUniqueDepartments().map(dept => (
                    <label key={dept} className="filter-option">
                      <input
                        type="radio"
                        name="department"
                        value={dept}
                        checked={selectedDepartment === dept}
                        onChange={(e) => {
                          setSelectedDepartment(e.target.value)
                          setSelectedSubject('All')
                        }}
                      />
                      <span>{dept}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Subject Filter */}
            <div className="filter-section">
              <button 
                className="filter-section-title"
                onClick={() => toggleDropdown('subject')}
              >
                <span>Subject</span>
                <span className="expand-icon">{openDropdown === 'subject' ? '▼' : '▶'}</span>
              </button>
              {openDropdown === 'subject' && (
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="radio"
                      name="subject"
                      value="All"
                      checked={selectedSubject === 'All'}
                      onChange={(e) => setSelectedSubject(e.target.value)}
                    />
                    <span>All Subjects</span>
                  </label>
                  {getUniqueSubjects().map(subj => (
                    <label key={subj} className="filter-option">
                      <input
                        type="radio"
                        name="subject"
                        value={subj}
                        checked={selectedSubject === subj}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                      />
                      <span>{subj}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Grade Level Filter */}
            <div className="filter-section">
              <button 
                className="filter-section-title"
                onClick={() => toggleDropdown('gradeLevel')}
              >
                <span>Grade Level</span>
                <span className="expand-icon">{openDropdown === 'gradeLevel' ? '▼' : '▶'}</span>
              </button>
              {openDropdown === 'gradeLevel' && (
                <div className="filter-options">
                  <label className="filter-option">
                    <input
                      type="radio"
                      name="gradeLevel"
                      value="All"
                      checked={selectedGradeLevel === 'All'}
                      onChange={(e) => setSelectedGradeLevel(e.target.value)}
                    />
                    <span>All Levels</span>
                  </label>
                  {getUniqueGradeLevels().map(level => (
                    <label key={level} className="filter-option">
                      <input
                        type="radio"
                        name="gradeLevel"
                        value={level}
                        checked={selectedGradeLevel === level}
                        onChange={(e) => setSelectedGradeLevel(e.target.value)}
                      />
                      <span>{level}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Books Display */}
          <div className="books-display">
            <div className="results-info">
              <p>{filteredBooks.length} books found</p>
            </div>

            <div className="books-grid">
              {filteredBooks.length > 0 ? (
                filteredBooks.map(book => (
                  <div key={book.id} className="book-card" onClick={() => handleSelectBook(book)} role="button" tabIndex={0}>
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
                      <p className="author">{book.author || 'Unknown'}</p>
                      <p className="category">{book.department || 'Uncategorized'}</p>
                      <div className="book-meta">
                        <span className={`availability ${Math.max(0, book.total_copies - (book.reserved_copies || 0)) > 0 ? 'available' : 'unavailable'}`}>
                          {Math.max(0, book.total_copies - (book.reserved_copies || 0)) > 0 ? `${Math.max(0, book.total_copies - (book.reserved_copies || 0))} available` : 'Reserved'}
                        </span>
                      </div>
                      {book.subject && <p className="subject-info"><strong>Subject:</strong> {book.subject}</p>}
                      {book.gradeLevel && <p className="grade-info"><strong>Grade:</strong> {book.gradeLevel}</p>}
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-results">
                  <p>No books found matching your filters</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="modal-btn">Close</button>
        </div>
      </div>
    </div>

      {/* Separate Book Preview Modal */}
      {selectedBook && (
      <div className="modal-overlay" onClick={closePreview}>
        <div className="modal-content book-preview-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Book Details</h2>
            <button className="modal-close" onClick={closePreview}>×</button>
          </div>

          <div className="book-preview-body">
            <div className="book-preview-image">
              {selectedBook.image ? (
                <img src={selectedBook.image} alt={selectedBook.title} />
              ) : selectedBook.coverUrl ? (
                <img src={selectedBook.coverUrl} alt={selectedBook.title} />
              ) : (
                <div className="cover-placeholder-large">{selectedBook.title.slice(0,2).toUpperCase()}</div>
              )}
            </div>

            <div className="book-preview-info">
              <h3 className="preview-title">{selectedBook.title}</h3>
              <p className="preview-author">{selectedBook.author}</p>
              
              <div className="preview-details">
                {selectedBook.subject && (
                  <div className="detail-row">
                    <strong>Subject:</strong>
                    <span>{selectedBook.subject}</span>
                  </div>
                )}
                {selectedBook.department && (
                  <div className="detail-row">
                    <strong>Department:</strong>
                    <span>{selectedBook.department}</span>
                  </div>
                )}
                {selectedBook.gradeLevel && (
                  <div className="detail-row">
                    <strong>Grade Level:</strong>
                    <span>{selectedBook.gradeLevel}</span>
                  </div>
                )}
                {selectedBook.total_copies && (
                  <div className="detail-row">
                    <strong>Total Copies:</strong>
                    <span>{selectedBook.total_copies}</span>
                  </div>
                )}
                {selectedBook.reserved_copies !== undefined && (
                  <div className="detail-row">
                    <strong>Available:</strong>
                    <span className="availability-badge">{Math.max(0, selectedBook.total_copies - (selectedBook.reserved_copies || 0))}</span>
                  </div>
                )}
              </div>

              {selectedBook.description && (
                <div className="preview-description">
                  <h4>Description</h4>
                  <p>{selectedBook.description}</p>
                </div>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button onClick={closePreview} className="modal-btn">Close</button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
