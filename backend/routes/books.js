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
    const { title, author, total_copies = 1 } = req.body
    const book = await db.addBook({ title, author, total_copies })
    res.status(201).json(book)
  } catch (err) {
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

router.delete('/:id', async (req, res) => {
  try {
    await db.deleteBook(req.params.id)
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/:id/availability', async (req, res) => {
  try {
    const available = await db.getAvailability(req.params.id)
    if (available === null) return res.status(404).json({ error: 'Not found' })
    res.json({ available })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Borrowing endpoints
router.get('/user/:userName/borrowed', async (req, res) => {
  try {
    const books = await db.getUserBorrowedBooks(req.params.userName)
    res.json(books)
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

module.exports = router
