# Firebase Cloud Database Setup Guide for Librabot

This guide will help you migrate from the local JSON file database to Firebase Firestore.

## Prerequisites

- A Google account
- Your Librabot project running locally

## Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"** or **"Create a project"**
3. Enter project name: `librabot`
4. Accept the terms and click **Continue**
5. Disable Google Analytics (optional but recommended for this demo)
6. Click **Create project** and wait for initialization

## Step 2: Set Up Firestore Database

1. In Firebase Console, navigate to **Build > Firestore Database**
2. Click **Create database**
3. Select **Start in production mode**
4. Choose a region closest to you (e.g., `us-central1`)
5. Click **Enable**

## Step 3: Create Service Account & Download Credentials

1. Click the **gear icon** (Settings) → **Project settings**
2. Go to **Service Accounts** tab
3. Click **Generate New Private Key**
4. A JSON file will download to your computer
5. **IMPORTANT**: Keep this file secure and never commit it to version control

## Step 4: Add Service Account to Backend

1. Copy the downloaded JSON file to your backend directory:
   ```
   Backend Folder: ai-library-frontend/backend/
   ```
2. Rename it to: **`firebase-service-account.json`**
3. File path should be: `ai-library-frontend/backend/firebase-service-account.json`

## Step 5: Update Environment Variables

The `.env` file has been created in your backend folder with the correct configuration:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json
PORT=4000
```

## Step 6: Add Firestore Security Rules

1. In Firebase Console, go to **Firestore Database > Rules**
2. Replace the default rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to read their own data
    match /users/{uid} {
      allow read, write: if request.auth.uid == uid;
    }
    
    // Allow anyone to read books
    match /books/{document=**} {
      allow read: if true;
      allow create, update, delete: if request.auth != null;
    }
    
    // Allow authenticated users to manage their appointments and borrowings
    match /appointments/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    match /borrowing/{document=**} {
      allow read, write: if request.auth != null;
    }
    
    // Allow users to manage their own wishlists
    match /wishlists/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

Click **Publish** to apply these rules.

## Step 7: Test the Connection

1. Kill the current backend server (Ctrl+C)
2. Restart the backend:
   ```
   cd backend
   npm start
   ```
3. Check the terminal - it should show:
   ```
   Backend listening on http://localhost:4000
   ```

## Step 8: Set Up Authentication (Optional but Recommended)

1. In Firebase Console, go to **Build > Authentication**
2. Click **Get Started**
3. Enable **Email/Password** provider:
   - Click **Email/Password**
   - Toggle **Enable**
   - Click **Save**

## Available Endpoints

Your app now has these authenticated endpoints:

### Authentication
- `POST /api/auth/signup` - Create new user account
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user profile

### Books (CRUD)
- `GET /api/books` - Get all books
- `POST /api/books` - Add new book
- `PUT /api/books/:id` - Update book
- `DELETE /api/books/:id` - Delete book
- `GET /api/books/:id/availability` - Check availability

### Borrowing & Returns
- `GET /api/books/user/:userName/borrowed` - Get user's borrowed books
- `POST /api/books/:id/borrow` - Borrow a book
- `DELETE /api/books/:id/return/:borrowId` - Return a book

### Wishlist
- `GET /api/books/user/:userName/wishlist` - Get user's wishlist
- `POST /api/books/:id/wishlist/add` - Add book to wishlist
- `DELETE /api/books/:id/wishlist/remove` - Remove book from wishlist

### Appointments
- `GET /api/appointments` - Get all appointments
- `POST /api/appointments` - Create appointment
- `GET /api/appointments/user/:userName` - Get user's appointments
- `DELETE /api/appointments/:id` - Cancel appointment

## Firestore Collections Structure

Your Firestore database will have these collections:

```
firestore/
├── users/
│   └── {uid}
│       ├── email: string
│       ├── name: string
│       ├── role: string
│       └── createdAt: timestamp
├── books/
│   └── {bookId}
│       ├── title: string
│       ├── author: string
│       ├── total_copies: number
│       ├── reserved_copies: number
│       └── createdAt: timestamp
├── appointments/
│   └── {appointmentId}
│       ├── book_id: string
│       ├── user_name: string
│       ├── date: string
│       ├── notes: string
│       └── createdAt: timestamp
├── borrowing/
│   └── {borrowingId}
│       ├── book_id: string
│       ├── user_name: string
│       ├── borrowed_date: string
│       ├── due_date: string
│       └── createdAt: timestamp
└── wishlists/
    └── {userName}
        ├── user_name: string
        ├── book_ids: array
        └── createdAt: timestamp
```

## Troubleshooting

### Error: "Firebase initialization error"
- Ensure `firebase-service-account.json` exists in the backend folder
- Check the file path in `.env` is correct

### Error: "Failed to authenticate"
- Verify the service account JSON file is valid
- Make sure you're using the correct Firebase project

### Connection refused errors
- Ensure the backend is running: `npm start` in the backend folder
- Check that no other service is using port 4000

## Security Reminders

1. **Never commit `firebase-service-account.json`** to version control
2. Add it to `.gitignore`:
   ```
   firebase-service-account.json
   .env
   ```
3. Keep the service account key secure
4. Review Firestore Security Rules regularly

## Next Steps

1. Update your frontend to use the new authentication endpoints
2. Test user creation and login
3. Test book CRUD operations
4. Monitor Firestore usage in Firebase Console

Your Librabot is now ready to scale with cloud infrastructure!
