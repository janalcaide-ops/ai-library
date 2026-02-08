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

async function addBook(data) {
  try {
    console.log('💾 addBook called with data:', JSON.stringify(data, null, 2))
    
    const bookData = {
      title: data.title || '',
      author: data.author || '',
      total_copies: Number(data.total_copies) || 1,
      reserved_copies: 0,
      subject: data.subject || '',
      gradeLevel: data.gradeLevel || '',
      department: data.department || '',
      description: data.description || '',
      image: data.image || null,
      createdAt: new Date().toISOString()
    }
    
    console.log('📝 About to save to Firebase:', JSON.stringify(bookData, null, 2))
    
    const docRef = await db.collection('books').add(bookData)
    
    const savedBook = { 
      id: docRef.id, 
      ...bookData
    }
    
    console.log('✨ Saved successfully to Firebase with ID:', docRef.id)
    console.log('📚 Returning book object:', JSON.stringify(savedBook, null, 2))
    
    return savedBook
  } catch (e) {
    console.error('❌ addBook error:', e.message)
    console.error('Stack:', e.stack)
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

// Check for conflicting reservations for the same book on the same date
async function checkReservationConflict(book_id, requestedDate) {
  try {
    const allAppointments = await getAppointments()
    const bookAppointments = allAppointments.filter(a => a.book_id === book_id)
    
    // Normalize requested date to YYYY-MM-DD string
    const requested = new Date(requestedDate)
    const requestedDateStr = requested.getFullYear() + '-' + 
                             String(requested.getMonth() + 1).padStart(2, '0') + '-' + 
                             String(requested.getDate()).padStart(2, '0')
    
    console.log('🔍 Checking conflict for date:', requestedDateStr, 'Book ID:', book_id)
    console.log('📋 Existing appointments:', bookAppointments.map(a => ({ date: a.date, user: a.user_name })))
    
    // Check if any existing appointment is on the exact same date
    for (const appt of bookAppointments) {
      const existing = new Date(appt.date)
      const existingDateStr = existing.getFullYear() + '-' + 
                              String(existing.getMonth() + 1).padStart(2, '0') + '-' + 
                              String(existing.getDate()).padStart(2, '0')
      
      console.log('📅 Comparing:', requestedDateStr, 'vs', existingDateStr)
      
      // Reject if exact same date
      if (requestedDateStr === existingDateStr) {
        console.log('❌ CONFLICT FOUND!')
        return {
          conflict: true,
          existingDate: appt.date,
          existingUser: appt.user_name
        }
      }
    }
    
    console.log('✅ No conflict found')
    return { conflict: false }
  } catch (e) {
    console.error('checkReservationConflict error:', e)
    throw e
  }
}

async function addAppointment({ book_id, user_name = '', date = '', notes = '' }) {
  try {
    console.log('📝 Creating appointment for book:', book_id, 'user:', user_name, 'date:', date)
    
    const book = await getBookById(book_id)
    console.log('📚 Retrieved book:', book)
    if (!book) throw new Error('Book not found')
    
    const reserved = book.reserved_copies || 0
    const available = Math.max(0, book.total_copies - reserved)
    console.log(`📊 Book: "${book.title}" - Total: ${book.total_copies}, Reserved: ${reserved}, Available: ${available}`)
    
    if (available <= 0) {
      console.log('❌ REJECTION: No copies available!')
      throw new Error(`No copies available for "${book.title}". All ${book.total_copies} copies are currently reserved.`)
    }
    
    // Check for conflicting reservations
    const conflictCheck = await checkReservationConflict(book_id, date)
    if (conflictCheck.conflict) {
      throw new Error(`This book is already reserved for ${new Date(conflictCheck.existingDate).toLocaleDateString()} by another user. Please choose a different pickup date.`)
    }
    
    // Update book reserved copies
    console.log('✅ Incrementing reserved copies from', reserved, 'to', reserved + 1)
    await db.collection('books').doc(book_id).update({
      reserved_copies: reserved + 1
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

async function deleteAppointment(id, decrementReserved = true) {
  try {
    const doc = await db.collection('appointments').doc(id).get()
    if (!doc.exists) return false
    
    const appt = doc.data()
    const book = await getBookById(appt.book_id)
    
    // Only decrement reserved_copies when appointment is deleted for rejection
    // When converting to borrow, the book is still reserved/unavailable, so DON'T decrement
    if (decrementReserved && book) {
      console.log(`📉 Decrementing reserved_copies for book ${book.title}: ${book.reserved_copies} → ${Math.max(0, (book.reserved_copies || 0) - 1)}`)
      await db.collection('books').doc(appt.book_id).update({
        reserved_copies: Math.max(0, (book.reserved_copies || 0) - 1)
      })
    } else if (!decrementReserved && book) {
      console.log(`📌 NOT decrementing reserved_copies for book ${book.title} (staying at ${book.reserved_copies})`)
    }
    
    await db.collection('appointments').doc(id).delete()
    return true
  } catch (e) {
    console.error('deleteAppointment error:', e)
    throw e
  }
}

async function declineAppointment(id, reason = '') {
  try {
    console.log(`🔍 declineAppointment called with id="${id}" (type: ${typeof id}), reason="${reason}"`)
    
    const doc = await db.collection('appointments').doc(id).get()
    console.log(`📋 Document exists: ${doc.exists}`)
    
    if (!doc.exists) {
      console.error(`❌ Appointment not found with id: "${id}"`)
      console.error(`   ID type: ${typeof id}`)
      console.error(`   ID length: ${String(id).length}`)
      
      // Try to list all appointments to debug
      const allDocs = await db.collection('appointments').get()
      console.log(`   Total appointments in database: ${allDocs.size}`)
      allDocs.forEach(doc => {
        console.log(`   - Found appointment with id: "${doc.id}" (type: ${typeof doc.id})`)
      })
      
      return null
    }
    
    const appt = doc.data()
    console.log(`✅ Found appointment:`, appt)
    
    const book = await getBookById(appt.book_id)
    const bookTitle = book?.title || 'Book'
    console.log(`📚 Book title: ${bookTitle}`)
    
    // Update book reserved copies
    if (book) {
      await db.collection('books').doc(appt.book_id).update({
        reserved_copies: Math.max(0, (book.reserved_copies || 0) - 1)
      })
    }
    
    // Create notification for declined appointment
    await db.collection('notifications').add({
      user_name: appt.user_name,
      type: 'appointment_declined',
      book_title: bookTitle,
      message: `Your reservation request for "${bookTitle}" has been declined.`,
      reason: reason || '',
      created_at: new Date().toISOString(),
      read: false
    })
    
    // Delete the appointment
    await db.collection('appointments').doc(id).delete()
    console.log(`🗑️ Appointment deleted`)
    
    return { id, ...appt }
  } catch (e) {
    console.error('❌ declineAppointment error:', e)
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

async function getAllBorrowedBooks() {
  try {
    const snapshot = await db.collection('borrowing').get()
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
    console.error('getAllBorrowedBooks error:', e)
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
    
    const borrow = doc.data()
    const book = await getBookById(borrow.book_id)
    
    // Decrement reserved_copies when book is returned
    if (book) {
      console.log(`📦 Returning book "${book.title}" - reserved_copies: ${book.reserved_copies} → ${Math.max(0, (book.reserved_copies || 0) - 1)}`)
      await db.collection('books').doc(borrow.book_id).update({
        reserved_copies: Math.max(0, (book.reserved_copies || 0) - 1)
      })
    }
    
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

// ===== RETURN REQUESTS =====
async function createReturnRequest({ borrow_id, book_id, user_name, condition, notes, status, created_at }) {
  try {
    const docRef = await db.collection('return_requests').add({
      borrow_id,
      book_id,
      user_name,
      condition,
      notes,
      status,
      created_at,
      updated_at: new Date().toISOString()
    })
    
    return { id: docRef.id, borrow_id, book_id, user_name, condition, notes, status, created_at }
  } catch (e) {
    console.error('createReturnRequest error:', e)
    throw e
  }
}

async function getPendingReturnRequests() {
  try {
    const snapshot = await db.collection('return_requests')
      .where('status', '==', 'pending')
      .get()
    
    const requests = []
    snapshot.forEach(doc => {
      requests.push({ id: doc.id, ...doc.data() })
    })
    
    return requests
  } catch (e) {
    console.error('getPendingReturnRequests error:', e)
    throw e
  }
}

async function getUserReturnRequests(userName) {
  try {
    const snapshot = await db.collection('return_requests')
      .where('user_name', '==', userName)
      .where('status', '==', 'pending')
      .get()
    
    const requests = []
    snapshot.forEach(doc => {
      requests.push({ id: doc.id, ...doc.data() })
    })
    
    return requests
  } catch (e) {
    console.error('getUserReturnRequests error:', e)
    throw e
  }
}

async function acceptReturnRequest(returnRequestId, librarian_notes) {
  try {
    const docRef = db.collection('return_requests').doc(returnRequestId)
    const doc = await docRef.get()
    
    if (!doc.exists) return null
    
    const returnRequest = doc.data()
    
    // Delete the borrow record (mark as returned)
    const borrowDeleted = await returnBook(returnRequest.borrow_id)
    
    // Update return request status
    await docRef.update({
      status: 'approved',
      librarian_notes,
      updated_at: new Date().toISOString()
    })
    
    // Archive the return request
    await db.collection('archives').add({
      borrow_id: returnRequest.borrow_id,
      book_id: returnRequest.book_id,
      user_name: returnRequest.user_name,
      condition: returnRequest.condition,
      notes: returnRequest.notes,
      librarian_notes,
      status: 'approved',
      created_at: returnRequest.created_at,
      approved_at: new Date().toISOString()
    })
    
    return { id: returnRequestId, ...returnRequest, status: 'approved', librarian_notes }
  } catch (e) {
    console.error('acceptReturnRequest error:', e)
    throw e
  }
}

async function rejectReturnRequest(returnRequestId, librarian_notes) {
  try {
    const docRef = db.collection('return_requests').doc(returnRequestId)
    const doc = await docRef.get()
    
    if (!doc.exists) return null
    
    const returnRequest = doc.data()
    
    // Update return request status
    await docRef.update({
      status: 'rejected',
      librarian_notes,
      updated_at: new Date().toISOString()
    })

    // Create notification for declined return
    await db.collection('notifications').add({
      user_name: returnRequest.user_name,
      type: 'return_declined',
      book_title: returnRequest.book_title || 'Book',
      message: `Your return request for "${returnRequest.book_title || 'Book'}" was declined. ${librarian_notes || 'Please contact the librarian for more details.'}`,
      created_at: new Date().toISOString(),
      read: false
    })
    
    return { id: returnRequestId, ...returnRequest, status: 'rejected', librarian_notes }
  } catch (e) {
    console.error('rejectReturnRequest error:', e)
    throw e
  }
}

async function getUserNotifications(userName) {
  try {
    const snapshot = await db.collection('notifications')
      .where('user_name', '==', userName)
      .where('read', '==', false)
      .get()
    
    const notifications = []
    snapshot.forEach(doc => {
      notifications.push({ id: doc.id, ...doc.data() })
    })
    
    return notifications
  } catch (e) {
    console.error('getUserNotifications error:', e)
    throw e
  }
}

async function markNotificationAsRead(notificationId) {
  try {
    await db.collection('notifications').doc(notificationId).update({
      read: true,
      read_at: new Date().toISOString()
    })
    return true
  } catch (e) {
    console.error('markNotificationAsRead error:', e)
    throw e
  }
}

async function getUserArchives(userName) {
  try {
    const snapshot = await db.collection('archives')
      .where('user_name', '==', userName)
      .where('status', '==', 'approved')
      .get()
    
    const archives = []
    for (const doc of snapshot.docs) {
      const arch = { id: doc.id, ...doc.data() }
      const book = await getBookById(arch.book_id)
      arch.book_title = book ? book.title : ''
      arch.author = book ? book.author : ''
      archives.push(arch)
    }
    
    return archives
  } catch (e) {
    console.error('getUserArchives error:', e)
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
  checkReservationConflict,
  getUserBorrowedBooks,
  getAllBorrowedBooks,
  borrowBook,
  returnBook,
  getUserWishlist,
  addToWishlist,
  removeFromWishlist,
  createReturnRequest,
  getPendingReturnRequests,
  getUserReturnRequests,
  acceptReturnRequest,
  rejectReturnRequest,
  getUserArchives,
  getUserNotifications,
  markNotificationAsRead
}
