# Firebase Setup - Quick Start

## Problem
The backend is returning a **500 error** on login because `firebase-service-account.json` is missing.

## Solution
Follow these steps to fix it:

### 1. Get Firebase Credentials
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select your project → **Project Settings** (gear icon)
3. Go to **Service Accounts** tab
4. Click **Generate New Private Key**
5. A JSON file will automatically download

### 2. Add the File to Backend
1. Copy the downloaded JSON file
2. Paste it in this directory: `backend/`
3. **Rename it to exactly: `firebase-service-account.json`**

### 3. Restart the Backend
```bash
# Stop the current server (Ctrl+C)
# Then restart it:
npm start
# or
npm run dev
```

You should see: `✅ Firebase initialized successfully`

### 4. Test Login
Now try logging in again. The 500 error should be fixed!

---

## File Structure
```
backend/
├── firebase-service-account.json  ← Add your file here
├── server.js
└── routes/
    └── auth.js
```

## Security ⚠️
- **NEVER** commit `firebase-service-account.json` to Git
- It's already in `.gitignore` - do not remove it
- Keep this file secret - it's like a password for your database

## Still Having Issues?
Check the backend terminal for error messages. They will tell you exactly what's wrong.
