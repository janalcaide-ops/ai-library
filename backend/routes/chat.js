const express = require('express')
const router = express.Router()
const firebaseDb = require('../firebaseDb')
const { GoogleGenerativeAI } = require('@google/generative-ai')

// Import database to get library context
async function buildLibraryContext() {
  try {
    const books = await firebaseDb.getAllBooks()
    const appointments = await firebaseDb.getAppointments()
    const borrowing = [] // Firebase doesn't have direct borrowing collection, handled via appointments
  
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

// System prompt for library assistant
async function getSystemPrompt() {
  const libraryContext = await buildLibraryContext()
  return `You are an intelligent library assistant AI for a modern digital library system. You have access to real library data.

${libraryContext}

Your responsibilities:
1. Help users find books by title, author, or topic
2. Provide information about book availability and copies
3. Guide users through the borrowing and reservation process
4. Answer questions about library policies and procedures
5. Help manage appointments and book returns
6. Provide personalized reading recommendations

Be friendly, helpful, and concise. If you don't know specific information about a book, suggest how the user can find it. Always encourage users to use the library system features.`
}

// Use OpenAI if available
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

// Use Google Gemini if available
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

// Fallback: generate smart responses for common library queries
async function generateSmartResponse(message) {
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
      return `I found "${book.title}" by ${book.author}. We have ${available} copies available out of ${book.total_copies} total. Would you like to borrow or reserve this book?`
    }
    
    if (lower.includes('book') || lower.includes('search')) {
      return `We have ${books.length} books in our library. You can search by title, author, or topic. What kind of book are you looking for?`
    }
    if (lower.includes('available') || lower.includes('avail')) {
      return 'You can check book availability in the search section. If a book is unavailable, you can schedule an appointment to be notified when it\'s available.'
    }
    if (lower.includes('reserve') || lower.includes('appointment')) {
      return 'You can reserve books through the Reservations section. Select a book, enter your information, and choose your preferred pickup date.'
    }
    if (lower.includes('borrow') || lower.includes('checkout')) {
      return 'To borrow a book, use the Borrowing section to check it out. The system will remind you of your due date.'
    }
    if (lower.includes('return') || lower.includes('due') || lower.includes('overdue')) {
      return 'You can return books in the Returns section. Make sure to return books by their due date to avoid overdue charges.'
    }
    if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
      return 'Hello! I\'m your library assistant. I can help you find books, check availability, make reservations, or answer questions about our library system. What can I help you with?'
    }
    
    return `I can help you with: searching for books, checking availability, making reservations, borrowing books, or managing returns. What would you like to know?`
  } catch (err) {
    console.error('Error in generateSmartResponse:', err)
    return `I can help you with: searching for books, checking availability, making reservations, borrowing books, or managing returns. What would you like to know?`
  }
}

// Main chat handler
async function askAI(message) {
  const systemPrompt = await getSystemPrompt()
  
  // Try OpenAI first
  const openaiReply = await askOpenAI(message, systemPrompt)
  if (openaiReply) return openaiReply
  
  // Try Gemini second
  const geminiReply = await askGemini(message, systemPrompt)
  if (geminiReply) return geminiReply
  
  // Fallback to local smart response
  console.log('Falling back to local smart response (no AI API configured)')
  return await generateSmartResponse(message)
}

router.post('/', async (req, res) => {
  const { message } = req.body
  
  if (!message || message.trim() === '') {
    return res.status(400).json({ error: 'Message is required' })
  }
  
  try {
    // Check if user is asking to add a book
    const addMatch = message.match(/add\s+(?:a\s+)?(?:book|title)?:?\s*["']?([^"';,]+)["']?.*?(?:by|author)?:?\s*["']?([^"';,]+)["']?/i)
    if (addMatch) {
      const title = addMatch[1].trim()
      const author = addMatch[2].trim()
      const copiesMatch = message.match(/(\d+)\s*(?:cop(?:y|ies)|copies)/i)
      const copies = copiesMatch ? parseInt(copiesMatch[1]) : 1
      
      try {
        const newBook = await firebaseDb.addBook({ title, author, total_copies: copies })
        return res.json({ 
          reply: `✅ Successfully added "${title}" by ${author} (${copies} copies) to the library!`,
          action: 'book_added',
          book: newBook
        })
      } catch (err) {
        console.error('Error adding book:', err)
        return res.json({ 
          reply: `❌ Error adding book: ${err.message}`,
          action: 'book_add_failed'
        })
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
          return res.json({ 
            reply: `❌ Book "${bookTitle}" not found in the library.`,
            action: 'book_not_found'
          })
        }
        
        await firebaseDb.deleteBook(book.id)
        return res.json({ 
          reply: `✅ Successfully deleted "${bookTitle}" from the library!`,
          action: 'book_deleted',
          bookId: book.id
        })
      } catch (err) {
        console.error('Error deleting book:', err)
        return res.json({ 
          reply: `❌ Error deleting book: ${err.message}`,
          action: 'book_delete_failed'
        })
      }
    }
    
    // Otherwise, proceed with normal AI chat
    const reply = await askAI(message)
    res.json({ reply })
  } catch (err) {
    console.error('Chat Error:', err)
    res.status(500).json({ 
      error: 'Chat service temporarily unavailable',
      detail: process.env.NODE_ENV === 'development' ? err.message : undefined
    })
  }
})

module.exports = router
