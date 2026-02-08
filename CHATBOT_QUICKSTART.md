# 🤖 AI Library Chatbot - Quick Start

## ⚡ 5-Minute Setup

### Step 1: Get an AI API Key (Choose One)

**Option A: OpenAI (Recommended)**
1. Go to https://platform.openai.com/api-keys
2. Sign in / Create account
3. Click "Create new secret key"
4. Copy the key (starts with `sk-`)

**Option B: Google Gemini (Free)**
1. Go to https://aistudio.google.com/app/apikey
2. Sign in with Google
3. Click "Create API Key"
4. Copy the key

### Step 2: Add API Key to Configuration

Open `backend/.env` and add:

```env
# For OpenAI:
OPENAI_API_KEY=sk-your-api-key-here

# OR for Google Gemini:
GOOGLE_API_KEY=your-api-key-here
```

### Step 3: Restart Backend Server

```bash
cd backend
npm run dev
```

### Step 4: Open App and Chat!

The chatbot appears automatically as a floating widget in the bottom-right corner. Click it to start chatting!

## 💬 What to Ask

The chatbot can answer:
- "What books are available?"
- "Is [Book Title] available?"
- "How do I reserve a book?"
- "What's the borrowing period?"
- "Show me book recommendations"
- "How many copies of [Title] do we have?"
- "What's my appointment status?"
- "How do I return books?"

## ✅ Test Without API Key

The chatbot WORKS without an API key! It uses smart fallback responses. Just start the backend and chat - you'll get helpful library-related responses even without AI.

## 🚨 Troubleshooting

**Chatbot not showing up?**
- Make sure backend server is running: `npm run dev` (from backend folder)
- Check if port 4000 is free

**Responses seem generic?**
- You're probably using the fallback mode (no API key)
- Add an API key from Step 1 above and restart the server

**API errors?**
- Double-check your API key has no extra spaces
- Make sure you copied the complete key
- Visit the API provider's website to verify key status

## 📂 Files You'll Edit

- `backend/.env` - Add your API key here

That's it! The chatbot is ready to use.

## 🎯 What's Powered by Your Library Database

The AI chatbot automatically:
- ✅ Reads your book catalog
- ✅ Checks real-time availability
- ✅ Looks up borrowing information
- ✅ Sees current reservations
- ✅ Reviews user wishlists

So when you ask "What's available?", it's actually looking at YOUR library's data!

## 📈 Costs

| Provider | Cost | Free Tier |
|----------|------|-----------|
| OpenAI | ~$0.10 per 1000 tokens | None, but very cheap |
| Google Gemini | Pay-as-you-go | 1,500 requests/day |
| No API | FREE | No limit! |

## 🔐 Security Tips

⚠️ **Never commit your API key to Git!**
- Keep `.env` in `.gitignore`
- Use `.env.example` as template
- Rotate keys periodically

## 🎓 Need Help?

See detailed documentation:
- **Full Setup Guide**: [AI_CHATBOT_SETUP.md](AI_CHATBOT_SETUP.md)
- **Implementation Details**: [CHATBOT_IMPLEMENTATION.md](CHATBOT_IMPLEMENTATION.md)

Enjoy your AI-powered library! 🎉
