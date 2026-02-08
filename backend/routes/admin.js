const express = require('express')
const router = express.Router()
const { auth, db } = require('../firebaseConfig')

// Middleware to verify admin (you can enhance this with real JWT verification)
const verifyAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ error: 'Not authenticated' })
    
    // In production, you would verify the token and check admin role
    // For now, we'll allow all authenticated requests
    next()
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' })
  }
}

// Get all users
router.get('/users', verifyAdmin, async (req, res) => {
  try {
    const snapshot = await db.collection('users').get()
    const users = snapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data()
    }))
    res.json(users)
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ error: 'Failed to fetch users' })
  }
})

// Get users by role
router.get('/users/:role', verifyAdmin, async (req, res) => {
  try {
    const { role } = req.params
    const snapshot = await db.collection('users').where('role', '==', role).get()
    const users = snapshot.docs.map(doc => ({
      uid: doc.id,
      ...doc.data()
    }))
    res.json(users)
  } catch (error) {
    console.error('Get users by role error:', error)
    res.status(500).json({ error: 'Failed to fetch users' })
  }
})

// Update user role
router.put('/users/:uid/role', verifyAdmin, async (req, res) => {
  try {
    const { uid } = req.params
    const { role } = req.body

    if (!['student', 'librarian', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' })
    }

    await db.collection('users').doc(uid).update({ role })
    const updatedDoc = await db.collection('users').doc(uid).get()

    res.json({
      message: 'User role updated',
      user: {
        uid,
        ...updatedDoc.data()
      }
    })
  } catch (error) {
    console.error('Update user role error:', error)
    res.status(500).json({ error: 'Failed to update user' })
  }
})

// Delete user
router.delete('/users/:uid', verifyAdmin, async (req, res) => {
  try {
    const { uid } = req.params

    // Delete from Firebase Auth
    await auth.deleteUser(uid)

    // Delete from Firestore
    await db.collection('users').doc(uid).delete()

    res.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Delete user error:', error)
    res.status(500).json({ error: 'Failed to delete user' })
  }
})

// Update user profile
router.put('/users/:uid', verifyAdmin, async (req, res) => {
  try {
    const { uid } = req.params
    const { name, email, role } = req.body

    const updateData = {}
    if (name) updateData.name = name
    if (email) updateData.email = email
    if (role) updateData.role = role

    await db.collection('users').doc(uid).update(updateData)
    const updatedDoc = await db.collection('users').doc(uid).get()

    res.json({
      message: 'User updated',
      user: {
        uid,
        ...updatedDoc.data()
      }
    })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({ error: 'Failed to update user' })
  }
})

// Get system statistics
router.get('/stats', verifyAdmin, async (req, res) => {
  try {
    const [usersSnap, booksSnap, apptSnap, borrowSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('books').get(),
      db.collection('appointments').get(),
      db.collection('borrowing').get()
    ])

    const stats = {
      totalUsers: usersSnap.size,
      activeUsers: usersSnap.docs.filter(d => d.data().role === 'student').length,
      totalLibrarians: usersSnap.docs.filter(d => d.data().role === 'librarian').length,
      totalAdmins: usersSnap.docs.filter(d => d.data().role === 'admin').length,
      totalBooks: booksSnap.size,
      borrowedBooks: borrowSnap.size,
      totalAppointments: apptSnap.size,
      pendingAppointments: apptSnap.docs.filter(d => !d.data().completed).size
    }

    res.json(stats)
  } catch (error) {
    console.error('Get stats error:', error)
    res.status(500).json({ error: 'Failed to fetch statistics' })
  }
})

// Create librarian account
router.post('/create-librarian', verifyAdmin, async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' })
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name
    })

    // Store user profile in Firestore with librarian role
    await db.collection('users').doc(userRecord.uid).set({
      name,
      email,
      role: 'librarian',
      createdAt: new Date(),
      createdBy: 'admin'
    })

    res.json({
      message: 'Librarian account created successfully',
      user: {
        uid: userRecord.uid,
        name,
        email,
        role: 'librarian'
      }
    })
  } catch (error) {
    console.error('Create librarian error:', error)
    
    if (error.code === 'auth/email-already-exists') {
      return res.status(400).json({ error: 'Email already exists' })
    }
    
    res.status(500).json({ error: 'Failed to create librarian account' })
  }
})

module.exports = router

