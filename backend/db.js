const fs = require('fs')
const path = require('path')

const dataDir = path.join(__dirname, 'data')
const dbFile = path.join(dataDir, 'db.json')

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })

let data = { books: [], appointments: [], borrowing: [], wishlists: [] }

function load() {
  try {
    if (fs.existsSync(dbFile)) {
      const raw = fs.readFileSync(dbFile, 'utf8')
      data = JSON.parse(raw)
    } else {
      save()
    }
  } catch (e) {
    console.error('Failed to load DB', e)
    data = { books: [], appointments: [] }
  }
}

function save() {
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2))
}

function nextId(list) {
  return list.length === 0 ? 1 : Math.max(...list.map(i => i.id)) + 1
}

// Books
function getAllBooks() { return data.books }
function getBookById(id) { return data.books.find(b => b.id === Number(id)) }
function addBook({ title, author = '', total_copies = 1 }) {
  const book = { id: nextId(data.books), title, author, total_copies: Number(total_copies), reserved_copies: 0 }
  data.books.push(book)
  save()
  return book
}
function updateBook(id, fields) {
  const book = getBookById(id)
  if (!book) return null
  Object.assign(book, fields)
  save()
  return book
}
function deleteBook(id) {
  const idx = data.books.findIndex(b => b.id === Number(id))
  if (idx >= 0) { data.books.splice(idx, 1); save(); }
}
function getAvailability(id) {
  const b = getBookById(id)
  if (!b) return null
  return Math.max(0, b.total_copies - (b.reserved_copies || 0))
}

// Appointments
function getAppointments() {
  return data.appointments.map(a => {
    const book = getBookById(a.book_id)
    return Object.assign({}, a, { book_title: book ? book.title : null })
  })
}

function addAppointment({ book_id, user_name = '', date = '', notes = '' }) {
  const book = getBookById(book_id)
  if (!book) throw new Error('Book not found')
  const available = Math.max(0, book.total_copies - (book.reserved_copies || 0))
  if (available <= 0) throw new Error('No copies available')
  book.reserved_copies = (book.reserved_copies || 0) + 1
  const appt = { id: nextId(data.appointments), book_id: Number(book_id), user_name, date, notes }
  data.appointments.push(appt)
  save()
  return appt
}

function deleteAppointment(id) {
  const idx = data.appointments.findIndex(a => a.id === Number(id))
  if (idx === -1) return false
  const appt = data.appointments[idx]
  data.appointments.splice(idx, 1)
  const book = getBookById(appt.book_id)
  if (book) book.reserved_copies = Math.max(0, (book.reserved_copies || 0) - 1)
  save()
  return true
}

// Borrowing
function getUserBorrowedBooks(userName) {
  return (data.borrowing || []).filter(b => b.user_name === userName).map(b => {
    const book = getBookById(b.book_id)
    return { ...b, book_title: book ? book.title : '', book_author: book ? book.author : '' }
  })
}

function borrowBook({ book_id, user_name, due_date }) {
  const book = getBookById(book_id)
  if (!book) throw new Error('Book not found')
  if (!data.borrowing) data.borrowing = []
  const borrow = { id: nextId(data.borrowing), book_id: Number(book_id), user_name, borrowed_date: new Date().toISOString(), due_date }
  data.borrowing.push(borrow)
  save()
  return borrow
}

function returnBook(id) {
  if (!data.borrowing) data.borrowing = []
  const idx = data.borrowing.findIndex(b => b.id === Number(id))
  if (idx === -1) return false
  data.borrowing.splice(idx, 1)
  save()
  return true
}

// Wishlist
function getUserWishlist(userName) {
  const wish = data.wishlists?.find(w => w.user_name === userName)
  if (!wish) return []
  return wish.book_ids.map(bid => getBookById(bid)).filter(b => b)
}

function addToWishlist(userName, book_id) {
  if (!data.wishlists) data.wishlists = []
  let wish = data.wishlists.find(w => w.user_name === userName)
  if (!wish) {
    wish = { user_name: userName, book_ids: [] }
    data.wishlists.push(wish)
  }
  if (!wish.book_ids.includes(Number(book_id))) {
    wish.book_ids.push(Number(book_id))
  }
  save()
  return wish
}

function removeFromWishlist(userName, book_id) {
  if (!data.wishlists) return false
  const wish = data.wishlists.find(w => w.user_name === userName)
  if (!wish) return false
  const idx = wish.book_ids.indexOf(Number(book_id))
  if (idx === -1) return false
  wish.book_ids.splice(idx, 1)
  save()
  return true
}

load()

module.exports = {
  getAllBooks,
  getBookById,
  addBook,
  updateBook,
  deleteBook,
  getAvailability,
  getAppointments,
  addAppointment,
  deleteAppointment,
  getUserBorrowedBooks,
  borrowBook,
  returnBook,
  getUserWishlist,
  addToWishlist,
  removeFromWishlist,
  _raw: () => data
}
