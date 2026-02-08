const express = require('express')
const router = express.Router()
const db = require('../firebaseDb')

router.get('/', async (req, res) => {
  try {
    const books = await db.getAllBooks()
    res.json(books)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', async (req, res) => {
  try {
    console.log('📤 POST /api/books received body:', JSON.stringify(req.body, null, 2))
    
    const data = {
      title: req.body.title || '',
      author: req.body.author || '',
      total_copies: parseInt(req.body.total_copies) || 1,
      subject: req.body.subject || '',
      gradeLevel: req.body.gradeLevel || '',
      department: req.body.department || '',
      description: req.body.description || '',
      image: req.body.image || null
    }
    
    console.log('📦 Extracted data to save:', JSON.stringify(data, null, 2))
    
    const book = await db.addBook(data)
    
    console.log('✅ Book saved successfully:', JSON.stringify(book, null, 2))
    
    res.status(201).json(book)
  } catch (err) {
    console.error('❌ Error in POST /api/books:', err.message)
    res.status(500).json({ error: err.message })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const id = req.params.id
    const updated = await db.updateBook(id, req.body)
    if (!updated) return res.status(404).json({ error: 'Not found' })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Borrowing endpoints - MUST come before /:id routes to avoid param matching
router.get('/borrowed', async (req, res) => {
  try {
    const books = await db.getAllBorrowedBooks()
    res.json(books)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/user/:userName/borrowed', async (req, res) => {
  try {
    const books = await db.getUserBorrowedBooks(req.params.userName)
    res.json(books)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Generic ID routes come after specific routes
router.get('/:id/availability', async (req, res) => {
  try {
    const available = await db.getAvailability(req.params.id)
    if (available === null) return res.status(404).json({ error: 'Not found' })
    res.json({ available })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const book = await db.getBookById(req.params.id)
    if (!book) return res.status(404).json({ error: 'Book not found' })
    res.json(book)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await db.deleteBook(req.params.id)
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/:id/borrow', async (req, res) => {
  try {
    const { userName, due_date } = req.body
    const borrow = await db.borrowBook({ book_id: req.params.id, user_name: userName, due_date })
    res.status(201).json(borrow)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.delete('/:id/return/:borrowId', async (req, res) => {
  try {
    const ok = await db.returnBook(req.params.borrowId)
    res.status(ok ? 204 : 404).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Wishlist endpoints
router.get('/user/:userName/wishlist', async (req, res) => {
  try {
    const books = await db.getUserWishlist(req.params.userName)
    res.json(books)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/:id/wishlist/add', async (req, res) => {
  try {
    const { userName } = req.body
    const wish = await db.addToWishlist(userName, req.params.id)
    res.status(201).json(wish)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id/wishlist/remove', async (req, res) => {
  try {
    const { userName } = req.body
    const ok = await db.removeFromWishlist(userName, req.params.id)
    res.status(ok ? 204 : 404).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Return request endpoints
router.post('/return-request', async (req, res) => {
  try {
    const { borrow_id, book_id, user_name, condition, notes } = req.body
    const returnRequest = await db.createReturnRequest({
      borrow_id,
      book_id,
      user_name,
      condition,
      notes,
      status: 'pending',
      created_at: new Date().toISOString()
    })
    res.json(returnRequest)
  } catch (e) {
    console.error('Return request error:', e)
    res.status(500).json({ error: e.message })
  }
})

router.get('/return-request/pending', async (req, res) => {
  try {
    const requests = await db.getPendingReturnRequests()
    res.json(requests || [])
  } catch (e) {
    console.error('Get pending return requests error:', e)
    res.status(500).json({ error: e.message })
  }
})

router.get('/return-request/user/:userName', async (req, res) => {
  try {
    const requests = await db.getUserReturnRequests(req.params.userName)
    res.json(requests || [])
  } catch (e) {
    console.error('Get user return requests error:', e)
    res.status(500).json({ error: e.message })
  }
})

router.get('/notifications/user/:userName', async (req, res) => {
  try {
    const notifications = await db.getUserNotifications(req.params.userName)
    res.json(notifications)
  } catch (e) {
    console.error('Get notifications error:', e)
    res.status(500).json({ error: e.message })
  }
})

router.patch('/notifications/:id/read', async (req, res) => {
  try {
    await db.markNotificationAsRead(req.params.id)
    res.status(200).json({ ok: true })
  } catch (e) {
    console.error('Mark notification read error:', e)
    res.status(500).json({ error: e.message })
  }
})

router.patch('/return-request/:id/accept', async (req, res) => {
  try {
    const { librarian_notes } = req.body
    const returnRequest = await db.acceptReturnRequest(req.params.id, librarian_notes)
    if (!returnRequest) return res.status(404).json({ error: 'Return request not found' })
    res.json(returnRequest)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.patch('/return-request/:id/reject', async (req, res) => {
  try {
    const { librarian_notes } = req.body
    const returnRequest = await db.rejectReturnRequest(req.params.id, librarian_notes)
    if (!returnRequest) return res.status(404).json({ error: 'Return request not found' })
    res.json(returnRequest)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/user/:userName/archives', async (req, res) => {
  try {
    const archives = await db.getUserArchives(req.params.userName)
    res.json(archives || [])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
