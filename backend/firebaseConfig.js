const admin = require('firebase-admin')
const path = require('path')
const fs = require('fs')
require('dotenv').config()

let db = null
let auth = null
let isFirebaseInitialized = false

// Initialize Firebase Admin SDK
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || path.join(__dirname, 'firebase-service-account.json')

try {
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath)
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id
    })
    db = admin.firestore()
    auth = admin.auth()
    isFirebaseInitialized = true
    console.log('✅ Firebase initialized successfully')
  } else {
    console.error('❌ Firebase service account file not found at:', serviceAccountPath)
    console.error('📋 Follow these steps to fix this:')
    console.error('   1. Go to Firebase Console: https://console.firebase.google.com')
    console.error('   2. Select your project → Project Settings → Service Accounts')
    console.error('   3. Click "Generate New Private Key"')
    console.error('   4. Save the JSON file as: backend/firebase-service-account.json')
    console.error('   5. Restart the backend server')
  }
} catch (e) {
  console.error('❌ Firebase initialization error:', e.message)
  console.error('📋 Ensure firebase-service-account.json is valid and contains all required fields')
}

// Helper function to check Firebase status
function checkFirebaseInitialized() {
  if (!isFirebaseInitialized) {
    const error = new Error('Firebase not initialized. Missing firebase-service-account.json')
    error.status = 503
    throw error
  }
}

module.exports = { 
  db, 
  auth, 
  admin, 
  isFirebaseInitialized,
  checkFirebaseInitialized
}
