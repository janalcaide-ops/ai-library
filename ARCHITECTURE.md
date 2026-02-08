# AI Library Chatbot - System Architecture

## 🏗️ How Everything Works Together

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR LIBRARY APP                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Desktop & Mobile Pages                  │   │
│  │  (Dashboard, Search, Student Page, Admin, etc.)     │   │
│  └──────────────────────────────────────────────────────┘   │
│                          │                                   │
│                          ├──────────────────────┐             │
│                          │                      │             │
│                          ▼                      ▼             │
│  ┌────────────────────────────────────────────────────┐     │
│  │      ALWAYS-VISIBLE FLOATING CHATBOT WIDGET        │     │
│  │                 (Bottom Right)                     │     │
│  │                                                    │     │
│  │  ╔════════════════════════════════════════════╗   │     │
│  │  ║ 📚 Library Assistant                       ║   │     │
│  │  ║ AI-powered library helper          [−] [+] ║   │     │
│  │  ║ ────────────────────────────────────────  ║   │     │
│  │  ║ AI: Hello! How can I help?                 ║   │     │
│  │  ║                                            ║   │     │
│  │  ║ You: Is Python available?                 ║   │     │
│  │  ║ AI: Yes, we have 2 copies...             ║   │     │
│  │  ║ ────────────────────────────────────────  ║   │     │
│  │  ║ [What books are available?]               ║   │     │
│  │  ║ [How do I reserve?] [Return policy?]      ║   │     │
│  │  ║                                            ║   │     │
│  │  ║ [Ask me anything...         ] [Send]       ║   │     │
│  │  ╚════════════════════════════════════════════╝   │     │
│  │                                                    │     │
│  └────────────────────────────────────────────────────┘     │
│                          │                                   │
│                   POST /api/chat                            │
│                          │                                   │
└──────────────────────────┼───────────────────────────────────┘
                           │
                    ┌──────▼──────┐
                    │   Network   │
                    └──────┬──────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
┌───────▼────────┐  ┌──────▼──────┐  ┌──────▼──────┐
│  Express.js    │  │   Database  │  │  AI APIs    │
│  Backend API   │  │   (db.js)   │  │             │
└───────┬────────┘  └──────┬──────┘  └──────┬──────┘
        │                  │                 │
        │  ┌───────────────┴────────────┐   │
        │  │                            │   │
        │  ▼                            ▼   ▼
        │ ┌──────────────────────────┐ ┌────────────┐
        │ │   build context from:    │ │  OpenAI   │
        │ │  - Books               │─┤  Gemini   │
        │ │  - Appointments        │ │  (or both) │
        │ │  - Borrowing records   │ └────────────┘
        │ │  - Wishlists           │
        │ └──────────────────────────┘
        │
        │ ┌──────────────────────────┐
        │ │  Create System Prompt:   │
        │ │  "You are a library AI   │
        │ │   with access to X books │
        │ │   Y active reservations" │
        │ └──────────────────────────┘
        │
        │ RESPONSE CHAIN:
        │  ① Try OpenAI (if key exists)
        │  ② Try Gemini (if key exists)
        │  ③ Use Smart Fallback
        │
        └──────────────┐
                       │
                   JSON Response
                   "reply": "..."
                       │
                       ▼
                  Frontend Displays
                  Message in Chat
```

## 📊 Data Flow Diagram

```
User Types Message
        │
        ▼
[ChatbotNLP Component]
        │
        ├─── Parse input
        ├─── Validate message
        └─── Send to /api/chat
                │
                ▼
        [Chat Route Handler]
                │
        ┌───────┤
        │       └──────────────┐
        │                      │
   Database Access      AI Processing
        │                      │
        ▼                      ▼
  Get Books            System Prompt:
  Get Availability    + Database Context
  Get Appointments    + User Message
  Get Borrowing       + Temperature: 0.7
                      + Token Limit: 500
        │                      │
        └───────┬──────────────┘
                │
        ┌───────▼────────┐
        │ Try AI #1 ────►[OpenAI API]
        │ (OpenAI)       Response
        └────┬───────────
             │
             No Key / Error
             │
        ┌────▼───────────┐
        │ Try AI #2 ────►[Gemini API]
        │ (Gemini)       Response
        └────┬───────────
             │
             No Key / Error
             │
        ┌────▼──────────────────────┐
        │ Use Smart Fallback        │
        │ (Pattern Matching + DB)   │
        └────┬──────────────────────┘
             │
             Return Response
             │
             ▼
        [Frontend Chat]
        Display message
        With timestamp
```

## 🔄 Component Interaction

```
App.jsx
  │
  ├─► Navigation (pages)
  │
  ├─► Main Content (user's page)
  │
  ├─► ChatbotNLP        ◄──── ALWAYS VISIBLE
  │      │
  │      ├─ State: messages, loading, isOpen
  │      │
  │      ├─ Functions:
  │      │   ├─ send() - sends to /api/chat
  │      │   └─ UI - renders floating widget
  │      │
  │      └─ Hooks:
  │          ├─ useState - message and state management
  │          ├─ useRef - auto-scroll
  │          └─ useEffect - scroll on new message
  │
  ├─ Footer
  │
  └─ Notifications
```

## 🎯 Key Integration Points

### 1. **Frontend Integration**
```jsx
// App.jsx - ChatbotNLP runs on every page
return (
  <div className="app">
    <Navigation />
    <main>{renderPage()}</main>
    <ChatbotNLP /> {/* ← You have access to this anytime */}
    <Footer />
  </div>
)
```

### 2. **Backend Integration**
```javascript
// backend/routes/chat.js
const db = require('../db') // Access library data

async function buildLibraryContext() {
  const books = db.getAllBooks()        // Get catalog
  const appointments = db.getAppointments() // Get reservations
  const borrowing = db._raw().borrowing // Get borrowed books
  return context // Pass to AI
}
```

### 3. **AI Provider Integration**
```javascript
// Try each AI provider in order
await askOpenAI(message, systemPrompt)  // Try #1
await askGemini(message, systemPrompt)  // Try #2
generateSmartResponse(message)          // Fallback
```

## 📈 Response Quality

```
Quality Tier    Processor         Response Time   API Cost
─────────────────────────────────────────────────────────
Excellent       OpenAI GPT-4o     1-3 seconds     $0.10/1k tokens
Good            Google Gemini     1-3 seconds     Lower cost
Basic           Smart Fallback    < 100ms         FREE
```

## 🔐 Security Model

```
User's API Key
      │
      ├─► Stored in backend/.env (NOT in code)
      │
      └─► Never sent to frontend
          ├─ Only backend communicates with AI APIs
          ├─ Frontend sends plain text only
          └─ No key exposure to users/logs
```

## 🚀 Deployment Checklist

- [ ] Add OPENAI_API_KEY or GOOGLE_API_KEY to production .env
- [ ] Restart backend server after adding key
- [ ] Test chatbot on a few pages
- [ ] Monitor API usage and costs
- [ ] Set up billing alerts
- [ ] Enable error logging
- [ ] Test fallback mode (without API key)
- [ ] Verify database connection
- [ ] Check rate limits

## 📊 System Resources

```
Component            Memory    CPU    Network
─────────────────────────────────────────────
ChatbotNLP (React)   ~2-5MB    Low    Per request
Backend Router       <1MB      Low    Sequential
Database Query       <1MB      Low    ~20ms
OpenAI API Call      ~1MB      Med    1-3s
Gemini API Call      ~1MB      Med    1-3s
─────────────────────────────────────────────
Total Session        ~10MB     Low    ~2-5KB/msg
```

## 🎓 Extension Points

Future enhancements can be added at:

1. **Frontend**: Enhanced UI, voice input, animations
2. **Backend**: Caching, rate limiting, logging
3. **AI**: Custom fine-tuning, specialized prompts
4. **Database**: More data points for context
5. **Analytics**: Track usage patterns and feedback

---

**Next Step**: Choose your AI provider and add the API key to `backend/.env`! 🚀
