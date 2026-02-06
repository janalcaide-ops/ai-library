const admin = require('firebase-admin')
const path = require('path')
require('dotenv').config()

// Initialize Firebase Admin SDK
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || path.join(__dirname, 'firebase-service-account.json')

try {
  const serviceAccount = require(serviceAccountPath)
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: serviceAccount.project_id
  })
} catch (e) {
  console.error('Firebase initialization error:', e.message)
  console.error('Make sure firebase-service-account.json exists in the backend directory')
  process.exit(1)
}

const db = admin.firestore()
const auth = admin.auth()

module.exports = { db, auth, admin }
