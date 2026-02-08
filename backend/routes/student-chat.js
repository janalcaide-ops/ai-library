const express = require('express')
const router = express.Router()
const firebaseDb = require('../firebaseDb')
const { GoogleGenerativeAI } = require('@google/generative-ai')

// Build library context for system prompt
async function buildLibraryContext() {
  try {
    const books = await firebaseDb.getAllBooks()
    const appointments = await firebaseDb.getAppointments()
    
    let context = 'LIBRARY DATABASE CONTEXT:\n'
    context += `Total Books in Library: ${books.length}\n`
    
    if (books.length > 0) {
      context += 'Available Books:\n'
      for (const book of books.slice(0, 10)) {
        const available = await firebaseDb.getAvailability(book.id)
        context += `- "${book.title}" by ${book.author} (${available}/${book.total_copies} available)\n`
      }
      if (books.length > 10) context += `... and ${books.length - 10} more books\n`
    }
    
    if (appointments.length > 0) {
      context += `\nUpcoming Appointments: ${appointments.length}\n`
    }
    
    return context
  } catch (e) {
    console.error('Error building library context:', e)
    return 'LIBRARY DATABASE CONTEXT:\nLibrary data temporarily unavailable.\n'
  }
}

// Get system prompt for student chatbot
async function getStudentSystemPrompt() {
  const libraryContext = await buildLibraryContext()
  return `You are a helpful Library Assistant designed to help STUDENTS use the library system. You have access to the real library database.

${libraryContext}

Your role is to:
1. Help students find books and check availability
2. Guide them through the reservation and borrowing process
3. Answer questions about how to use the library system
4. Provide book recommendations
5. Explain library policies and procedures
6. Be friendly and encouraging

When a student asks to reserve a book, first confirm the book title and author clearly. For example:
- If they say "reserve me a book about history", ask which specific book
- If they say "reserve The Great Gatsby", confirm: "You want to reserve The Great Gatsby by F. Scott Fitzgerald, correct?"

IMPORTANT: You CANNOT actually execute reservations yourself. When a student wants to reserve a book, you should:
1. Acknowledge their request
2. Explain the steps to reserve through the system, OR
3. Provide the book title/author to confirm and tell them to use the reservation system

Be helpful, patient, and encouraging. Make the library feel welcoming!`
}

// Get system prompt for librarian chatbot
async function getLibrarianSystemPrompt() {
  const libraryContext = await buildLibraryContext()
  return `You are a helpful Library Management Assistant designed to help LIBRARIANS manage the library efficiently. You have access to the real library database.

${libraryContext}

Your role is to:
1. Help manage books (add, delete, update)
2. Process student returns and reservations
3. Provide library statistics and reports
4. Answer questions about library operations
5. Help with inventory management

For book management:
- To add a book: Ask for title, author, and number of copies
- To delete a book: Confirm the exact book title before deleting
- Provide statistics when requested

Be professional and efficient. You are supporting library operations!`
}

// AI API calls
async function askGemini(message, systemPrompt) {
  const geminiKey = process.env.GOOGLE_API_KEY
  if (!geminiKey) return null
  
  try {
    const genAI = new GoogleGenerativeAI(geminiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
    
    const result = await model.generateContent({
      contents: [{
        role: 'user',
        parts: [{ 
          text: systemPrompt + '\n\nUser Question: ' + message 
        }]
      }]
    })
    
    return result.response.text() || null
  } catch (err) {
    console.error('Gemini Error:', err.message)
    return null
  }
}

async function askOpenAI(message, systemPrompt) {
  const openaiKey = process.env.OPENAI_API_KEY
  if (!openaiKey) return null
  
  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: 500,
        temperature: 0.7
      })
    })
    const data = await resp.json()
    if (data.error) {
      console.error('OpenAI Error:', data.error)
      return null
    }
    return data?.choices?.[0]?.message?.content || null
  } catch (err) {
    console.error('OpenAI Request Error:', err.message)
    return null
  }
}

// Generate smart fallback response for students
async function generateStudentSmartResponse(message) {
  try {
    const lower = message.toLowerCase()
    const books = await firebaseDb.getAllBooks()
    
    // Check if they're asking about a specific book
    const bookMatches = books.filter(b => 
      lower.includes(b.title.toLowerCase()) || lower.includes(b.author.toLowerCase())
    )
    
    if (bookMatches.length > 0) {
      const book = bookMatches[0]
      const available = await firebaseDb.getAvailability(book.id)
      return `I found "${book.title}" by ${book.author}. We have ${available} copies available out of ${book.total_copies} total. You can reserve this book using the Reservations section in your dashboard.`
    }
    
    // Check specific questions first (more important)
    if (lower.includes('return') || lower.includes('back') || lower.includes('due')) {
      return 'To return a book: Go to your Student Dashboard, click on a borrowed book, and select "Request Return". You can also return books at the library desk.'
    }
    if (lower.includes('reserve')) {
      return 'To reserve a book: 1) Search for the book in the catalog 2) Click on it 3) Select Reserve 4) Choose your pickup date. Need help with a specific book?'
    }
    if (lower.includes('wishlist')) {
      return 'You can add books to your wishlist! Click the heart icon on any book in the catalog. When a book becomes available, you\'ll get a notification.'
    }
    
    // Then check general/broad questions
    if (lower.includes('how to') || lower.includes('help')) {
      return 'I can help you with: finding books, reserving them, checking availability, returning books, or managing your wishlist. What would you like help with?'
    }
    if (lower.includes('available') || lower.includes('search') || lower.includes('book')) {
      return 'You can browse books in the catalog, check their availability, and reserve them using the Reservations section. Would you like help with any specific task?'
    }
    
    return `I can help you find books, learn how to use the system, or answer questions about reservations and returns. What would you like to know?`
  } catch (err) {
    console.error('Error in generateStudentSmartResponse:', err)
    return `I can help you find books, learn how to use the system, or answer questions about reservations and returns. What would you like to know?`
  }
}

// Student chat endpoint
router.post('/', async (req, res) => {
  const { message, userName } = req.body
  console.log('📚 Student Chat Request:', message)
  
  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message is required' })
  }
  
  try {
    const systemPrompt = await getStudentSystemPrompt()
    
    // Try OpenAI first
    const openaiReply = await askOpenAI(message, systemPrompt)
    if (openaiReply) {
      console.log('✅ OpenAI response received')
      return res.json({ reply: openaiReply, action: 'ai_response' })
    }
    
    // Try Gemini second
    const geminiReply = await askGemini(message, systemPrompt)
    if (geminiReply) {
      console.log('✅ Gemini response received')
      return res.json({ reply: geminiReply, action: 'ai_response' })
    }
    
    // Fallback to smart response
    console.log('⚙️ Falling back to smart student response')
    const smartReply = await generateStudentSmartResponse(message)
    console.log('✅ Smart response:', smartReply)
    return res.json({ reply: smartReply, action: 'fallback_response' })
  } catch (err) {
    console.error('❌ Student Chat Error:', err)
    res.status(500).json({ 
      error: 'Chat service temporarily unavailable',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    })
  }
})

module.exports = router
