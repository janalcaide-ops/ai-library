const express = require('express')
const router = express.Router()
const { auth, db, checkFirebaseInitialized } = require('../firebaseConfig')

// Sign up / Create account (Students only)
router.post('/signup', async (req, res) => {
  try {
    checkFirebaseInitialized()
    
    const { email, password, name } = req.body

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name required' })
    }

    // Create user in Firebase Auth
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name
    })

    // Store user profile in Firestore (force role as student)
    await db.collection('users').doc(userRecord.uid).set({
      email,
      name,
      role: 'student', // Always student for public signup
      createdAt: new Date().toISOString()
    })

    // Generate custom token for immediate login
    const token = await auth.createCustomToken(userRecord.uid)

    res.json({
      token,
      user: {
        uid: userRecord.uid,
        email,
        name,
        role: 'student'
      }
    })
  } catch (error) {
    console.error('Signup error:', error)
    
    if (error.status === 503) {
      return res.status(503).json({ error: error.message })
    }
    if (error.code === 'auth/email-already-exists') {
      return res.status(400).json({ error: 'Email already in use' })
    }
    if (error.code === 'auth/invalid-email') {
      return res.status(400).json({ error: 'Invalid email format' })
    }
    if (error.code === 'auth/weak-password') {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }
    
    res.status(500).json({ error: 'Failed to create account' })
  }
})

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    checkFirebaseInitialized()
    
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' })
    }

    // Get user by email
    const userRecord = await auth.getUserByEmail(email)
    
    // Verify password (Firebase Admin SDK doesn't verify passwords directly)
    // In production, use a client-side SDK or custom token approach
    // For now, generate a custom token
    const token = await auth.createCustomToken(userRecord.uid)

    // Get user profile from Firestore
    const userDoc = await db.collection('users').doc(userRecord.uid).get()
    const userData = userDoc.exists ? userDoc.data() : {}

    res.json({
      token,
      user: {
        uid: userRecord.uid,
        email: userRecord.email,
        name: userData.name || userRecord.displayName || email,
        role: userData.role || 'student'
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    
    if (error.status === 503) {
      return res.status(503).json({ error: error.message })
    }
    if (error.code === 'auth/user-not-found') {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    
    res.status(401).json({ error: 'Invalid email or password' })
  }
})

// Logout endpoint
router.post('/logout', (req, res) => {
  res.json({ ok: true })
})

// Get current user (validate token)
router.get('/me', async (req, res) => {
  try {
    checkFirebaseInitialized()
    
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) return res.status(401).json({ error: 'Not authenticated' })

    // Verify the token
    const decodedToken = await auth.verifyIdToken(token)
    const uid = decodedToken.uid

    // Get user profile from Firestore
    const userDoc = await db.collection('users').doc(uid).get()
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User profile not found' })
    }

    const userData = userDoc.data()
    res.json({
      uid,
      email: userData.email,
      name: userData.name,
      role: userData.role
    })
  } catch (error) {
    console.error('Auth me error:', error)
    
    if (error.status === 503) {
      return res.status(503).json({ error: error.message })
    }
    
    res.status(401).json({ error: 'Invalid or expired token' })
  }
})

module.exports = router
