const { db } = require('./firebaseConfig')

// ===== BOOKS =====
async function getAllBooks() {
  try {
    const snapshot = await db.collection('books').get()
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
  } catch (e) {
    console.error('getAllBooks error:', e)
    throw e
  }
}

async function getBookById(id) {
  try {
    const doc = await db.collection('books').doc(id).get()
    if (!doc.exists) return null
    return { id: doc.id, ...doc.data() }
  } catch (e) {
    console.error('getBookById error:', e)
    throw e
  }
}

async function addBook({ title, author = '', total_copies = 1 }) {
  try {
    const docRef = await db.collection('books').add({
      title,
      author,
      total_copies: Number(total_copies),
      reserved_copies: 0,
      createdAt: new Date().toISOString()
    })
    return { id: docRef.id, title, author, total_copies: Number(total_copies), reserved_copies: 0 }
  } catch (e) {
    console.error('addBook error:', e)
    throw e
  }
}

async function updateBook(id, fields) {
  try {
    await db.collection('books').doc(id).update(fields)
    return getBookById(id)
  } catch (e) {
    console.error('updateBook error:', e)
    throw e
  }
}

async function deleteBook(id) {
  try {
    await db.collection('books').doc(id).delete()
    return true
  } catch (e) {
    console.error('deleteBook error:', e)
    throw e
  }
}

async function getAvailability(id) {
  try {
    const book = await getBookById(id)
    if (!book) return null
    return Math.max(0, book.total_copies - (book.reserved_copies || 0))
  } catch (e) {
    console.error('getAvailability error:', e)
    throw e
  }
}

// ===== APPOINTMENTS =====
async function getAppointments() {
  try {
    const snapshot = await db.collection('appointments').get()
    const appointments = []
    
    for (const doc of snapshot.docs) {
      const appt = { id: doc.id, ...doc.data() }
      const book = await getBookById(appt.book_id)
      appt.book_title = book ? book.title : null
      appointments.push(appt)
    }
    
    return appointments
  } catch (e) {
    console.error('getAppointments error:', e)
    throw e
  }
}

async function addAppointment({ book_id, user_name = '', date = '', notes = '' }) {
  try {
    const book = await getBookById(book_id)
    if (!book) throw new Error('Book not found')
    
    const available = Math.max(0, book.total_copies - (book.reserved_copies || 0))
    if (available <= 0) throw new Error('No copies available')
    
    // Update book reserved copies
    await db.collection('books').doc(book_id).update({
      reserved_copies: (book.reserved_copies || 0) + 1
    })
    
    const docRef = await db.collection('appointments').add({
      book_id,
      user_name,
      date,
      notes,
      createdAt: new Date().toISOString()
    })
    
    return { id: docRef.id, book_id, user_name, date, notes }
  } catch (e) {
    console.error('addAppointment error:', e)
    throw e
  }
}

async function deleteAppointment(id) {
  try {
    const doc = await db.collection('appointments').doc(id).get()
    if (!doc.exists) return false
    
    const appt = doc.data()
    const book = await getBookById(appt.book_id)
    
    if (book) {
      await db.collection('books').doc(appt.book_id).update({
        reserved_copies: Math.max(0, (book.reserved_copies || 0) - 1)
      })
    }
    
    await db.collection('appointments').doc(id).delete()
    return true
  } catch (e) {
    console.error('deleteAppointment error:', e)
    throw e
  }
}

// ===== BORROWING =====
async function getUserBorrowedBooks(userName) {
  try {
    const snapshot = await db.collection('borrowing').where('user_name', '==', userName).get()
    const borrowed = []
    
    for (const doc of snapshot.docs) {
      const borrow = { id: doc.id, ...doc.data() }
      const book = await getBookById(borrow.book_id)
      borrow.book_title = book ? book.title : ''
      borrow.book_author = book ? book.author : ''
      borrowed.push(borrow)
    }
    
    return borrowed
  } catch (e) {
    console.error('getUserBorrowedBooks error:', e)
    throw e
  }
}

async function borrowBook({ book_id, user_name, due_date }) {
  try {
    const book = await getBookById(book_id)
    if (!book) throw new Error('Book not found')
    
    const docRef = await db.collection('borrowing').add({
      book_id,
      user_name,
      borrowed_date: new Date().toISOString(),
      due_date,
      createdAt: new Date().toISOString()
    })
    
    return { id: docRef.id, book_id, user_name, due_date }
  } catch (e) {
    console.error('borrowBook error:', e)
    throw e
  }
}

async function returnBook(id) {
  try {
    const doc = await db.collection('borrowing').doc(id).get()
    if (!doc.exists) return false
    
    await db.collection('borrowing').doc(id).delete()
    return true
  } catch (e) {
    console.error('returnBook error:', e)
    throw e
  }
}

// ===== WISHLIST =====
async function getUserWishlist(userName) {
  try {
    const doc = await db.collection('wishlists').doc(userName).get()
    if (!doc.exists) return []
    
    const wish = doc.data()
    const books = []
    
    for (const bid of (wish.book_ids || [])) {
      const book = await getBookById(bid)
      if (book) books.push(book)
    }
    
    return books
  } catch (e) {
    console.error('getUserWishlist error:', e)
    throw e
  }
}

async function addToWishlist(userName, book_id) {
  try {
    const docRef = db.collection('wishlists').doc(userName)
    const doc = await docRef.get()
    
    if (!doc.exists) {
      await docRef.set({
        user_name: userName,
        book_ids: [book_id],
        createdAt: new Date().toISOString()
      })
    } else {
      const wish = doc.data()
      if (!wish.book_ids.includes(book_id)) {
        await docRef.update({
          book_ids: [...(wish.book_ids || []), book_id]
        })
      }
    }
    
    return { user_name: userName, book_ids: [...(doc.data()?.book_ids || []), book_id] }
  } catch (e) {
    console.error('addToWishlist error:', e)
    throw e
  }
}

async function removeFromWishlist(userName, book_id) {
  try {
    const docRef = db.collection('wishlists').doc(userName)
    const doc = await docRef.get()
    
    if (!doc.exists) return false
    
    const wish = doc.data()
    const idx = wish.book_ids.indexOf(book_id)
    if (idx === -1) return false
    
    const updatedIds = wish.book_ids.filter(id => id !== book_id)
    await docRef.update({ book_ids: updatedIds })
    
    return true
  } catch (e) {
    console.error('removeFromWishlist error:', e)
    throw e
  }
}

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
  removeFromWishlist
}
