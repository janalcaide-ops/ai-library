import { useState } from 'react'

export default function AddBookModal({ isOpen, onClose, onBookAdded }) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    subject: 'General Fiction',
    gradeLevel: 'College',
    department: 'English',
    total_copies: 1,
    description: '',
    image: null
  })
  const [imagePreview, setImagePreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const departmentSubjects = {
    English: [ 'Literature', 'Writing', 'Grammar', 'Vocabulary', ],
    Science: ['Biology', 'Chemistry', 'Physics', 'Environmental Science', 'Astronomy'],
    Mathematics: [ 'Algebra', 'Geometry', 'Calculus', 'Statistics'],
    'Social Studies': ['History', 'Geography', 'Civics', 'Economics'],
    Arts: ['Art & Design ', 'Music', 'Performing Arts', 'Visual Arts'],
    'Physical Education': [ 'Health & Wellness', 'Sports', 'Fitness',],
    Technology: ['Computer Science', 'Computer Fundamentals', 'Programming', 'Web Development', 'Data Science', 'Networking', 'Cybersecurity', 'Database Systems'],
    Reference: ['Encyclopedias', 'Dictionaries', 'Thesis & Capstone Guides', 'Career Guidance', 'Research Handbooks', 'Licensure Exam Reviewers']
  }

  const gradeLevels = [
    'Elementary',
    'Highschool',
    'College'
  ]

  const departments = [
    'English',
    'Science',
    'Mathematics',
    'Social Studies',
    'Arts',
    'Physical Education',
    'Technology',
    'Reference'
  ]

  const getSubjectsForDepartment = (dept) => {
    return departmentSubjects[dept] || departmentSubjects['English']
  }

  const handleChange = (e) => {
    const { name, value, type } = e.target
    const newValue = type === 'number' ? parseInt(value) : value
    
    // If department changes, update subject to first subject of that department
    if (name === 'department') {
      const subjectsForDept = getSubjectsForDepartment(value)
      setFormData(prev => ({
        ...prev,
        [name]: newValue,
        subject: subjectsForDept[0]
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: newValue
      }))
    }
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Check file size (limit to 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Image must be less than 5MB')
        return
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file')
        return
      }

      const reader = new FileReader()
      reader.onload = (e) => {
        const base64String = e.target.result
        setImagePreview(base64String)
        setFormData(prev => ({
          ...prev,
          image: base64String
        }))
        setError('')
      }
      reader.readAsDataURL(file)
    }
  }

  const removeImage = () => {
    setImagePreview(null)
    setFormData(prev => ({
      ...prev,
      image: null
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (!formData.title.trim() || !formData.author.trim()) {
        setError('Title and Author are required')
        setLoading(false)
        return
      }

      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          author: formData.author,
          subject: formData.subject,
          gradeLevel: formData.gradeLevel,
          department: formData.department,
          total_copies: formData.total_copies,
          description: formData.description,
          image: formData.image || null
        })
      })
      
      console.log('Sent to backend:', {
        title: formData.title,
        author: formData.author,
        subject: formData.subject,
        gradeLevel: formData.gradeLevel,
        department: formData.department,
        total_copies: formData.total_copies,
        description: formData.description,
        image: formData.image ? 'Image included' : 'No image'
      })

      if (!res.ok) {
        throw new Error('Failed to add book')
      }

      const newBook = await res.json()
      setFormData({
        title: '',
        author: '',
        subject: 'English',
        gradeLevel: 'College',
        department: 'English',
        total_copies: 1,
        description: '',
        image: null
      })
      setImagePreview(null)
      onBookAdded(newBook)
    } catch (err) {
      setError(err.message || 'Error adding book')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content add-book-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add New School Book</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form add-book-form">
          {error && <div className="error-message">{error}</div>}

          <div className="add-book-grid">
            <div className="add-book-left">
              <div className="form-row">
                <div className="form-group">
                  <label>Book Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    className="form-input"
                  />
                </div>

                <div className="form-group">
                  <label>Author *</label>
                  <input
                    type="text"
                    name="author"
                    value={formData.author}
                    onChange={handleChange}
                    required
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Number of Copies *</label>
                  <input
                    type="number"
                    name="total_copies"
                    value={formData.total_copies}
                    onChange={handleChange}
                    min="1"
                    max="100"
                    required
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Department *</label>
                  <select
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    className="form-select"
                  >
                    {departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Subject *</label>
                  <select
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    className="form-select"
                  >
                    {getSubjectsForDepartment(formData.department).map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Grade Level *</label>
                  <select
                    name="gradeLevel"
                    value={formData.gradeLevel}
                    onChange={handleChange}
                    className="form-select"
                  >
                    {gradeLevels.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Brief description of the book..."
                  rows="4"
                  className="form-textarea"
                />
              </div>

              <div className="form-group">
                <label>Book Cover Image</label>
                <div className="image-upload-container">
                  <input
                    type="file"
                    id="book-image"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="image-input"
                  />
                  <label htmlFor="book-image" className="image-upload-label">
                    {imagePreview ? '📷 Change Image' : '📷 Click to Upload Image'}
                  </label>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={removeImage}
                      className="remove-image-btn"
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="modal-btn cancel"
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-btn save"
                  disabled={loading}
                >
                  {loading ? 'Adding Book...' : 'Add Book to Library'}
                </button>
              </div>
            </div>

            <aside className="add-book-preview" aria-hidden="true">
              <div className="preview-header">
                <h4>Live Preview</h4>
              </div>
              <div className="preview-cover">
                {imagePreview ? (
                  <img src={imagePreview} alt="Book cover" className="preview-image" />
                ) : (
                  <div className="cover-placeholder-large">{(formData.title && formData.title[0]) || 'B'}</div>
                )}
              </div>
              <div className="preview-info">
                <h3 className="preview-title">{formData.title || 'Book Title'}</h3>
                <p className="preview-author">{formData.author || 'Author'}</p>
                <p><strong>Department:</strong> {formData.department}</p>
                <p><strong>Subject:</strong> {formData.subject}</p>
                <p><strong>Grade Level:</strong> {formData.gradeLevel}</p>
                <p className="preview-copies"><strong>Copies:</strong> {formData.total_copies}</p>
                <div className="preview-desc">{formData.description ? formData.description : 'No description yet.'}</div>
              </div>
            </aside>
          </div>
        </form>

        <div className="modal-footer">
          Fields marked with * are required
        </div>
      </div>
    </div>
  )
}
