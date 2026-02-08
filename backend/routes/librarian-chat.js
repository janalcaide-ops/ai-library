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

// Process librarian commands
async function processLibrarianCommand(message) {
  const lower = message.toLowerCase()
  
  // Check if user is asking to add a book
  const addMatch = message.match(/add\s+(?:a\s+)?(?:book|title)?:?\s*["']?([^"';,]+)["']?.*?(?:by|author)?:?\s*["']?([^"';,]+)["']?/i)
  if (addMatch) {
    const title = addMatch[1].trim()
    const author = addMatch[2].trim()
    const copiesMatch = message.match(/(\d+)\s*(?:cop(?:y|ies)|copies)/i)
    const copies = copiesMatch ? parseInt(copiesMatch[1]) : 1
    
    try {
      const newBook = await firebaseDb.addBook({ title, author, total_copies: copies })
      return {
        reply: `✅ Successfully added "${title}" by ${author} (${copies} copies) to the library!`,
        action: 'book_added',
        book: newBook
      }
    } catch (err) {
      console.error('Error adding book:', err)
      return { 
        reply: `❌ Error adding book: ${err.message}`,
        action: 'book_add_failed'
      }
    }
  }
  
  // Check if user is asking to delete a book
  const deleteMatch = message.match(/(?:delete|remove)\s+(?:the\s+)?(?:book|title)?:?\s*["']?([^"';,]+)["']?/i)
  if (deleteMatch) {
    const bookTitle = deleteMatch[1].trim()
    
    try {
      const books = await firebaseDb.getAllBooks()
      const book = books.find(b => b.title.toLowerCase() === bookTitle.toLowerCase())
      
      if (!book) {
        return { 
          reply: `❌ Book "${bookTitle}" not found in the library.`,
          action: 'book_not_found'
        }
      }
      
      await firebaseDb.deleteBook(book.id)
      return { 
        reply: `✅ Successfully deleted "${bookTitle}" from the library!`,
        action: 'book_deleted',
        bookId: book.id
      }
    } catch (err) {
      console.error('Error deleting book:', err)
      return { 
        reply: `❌ Error deleting book: ${err.message}`,
        action: 'book_delete_failed'
      }
    }
  }
  
  return null
}

// Librarian chat endpoint
router.post('/', async (req, res) => {
  const { message, userName } = req.body
  
  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message is required' })
  }
  
  try {
    // First, check for direct librarian commands
    const commandResult = await processLibrarianCommand(message)
    if (commandResult) {
      return res.json(commandResult)
    }
    
    // Otherwise, use AI to generate response
    const systemPrompt = await getLibrarianSystemPrompt()
    
    // Try OpenAI first
    const openaiReply = await askOpenAI(message, systemPrompt)
    if (openaiReply) {
      return res.json({ reply: openaiReply, action: 'ai_response' })
    }
    
    // Try Gemini second
    const geminiReply = await askGemini(message, systemPrompt)
    if (geminiReply) {
      return res.json({ reply: geminiReply, action: 'ai_response' })
    }
    
    // Fallback
    return res.json({ 
      reply: 'I can help you add/delete books, process returns, or view statistics. What would you like to do?',
      action: 'fallback_response'
    })
  } catch (err) {
    console.error('Librarian Chat Error:', err)
    res.status(500).json({ 
      error: 'Chat service temporarily unavailable',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    })
  }
})

module.exports = router
