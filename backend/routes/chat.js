const express = require('express')
const router = express.Router()
const fetch = global.fetch || require('node-fetch')
const { scrapeUrl } = require('../lib/mcp-client')

// Fallback: generate smart responses for common library queries
function generateSmartResponse(message) {
  const lower = message.toLowerCase()
  if (lower.includes('book')) return 'I can help you search our library catalog. Try asking for books by author, title, or topic.'
  if (lower.includes('avail')) return 'You can check book availability using the Availability section. If a book is unavailable, you can schedule an appointment.'
  if (lower.includes('appoint')) return 'You can schedule book appointments on the right panel. Select a book, your name, and preferred date.'
  if (lower.includes('how')) return 'You can manage books and appointments here. The system will show availability and help you reserve titles.'
  return `You asked: "${message.slice(0, 40)}..." You can ask about books, availability, appointments, or search the catalog.`
}

// Use OpenAI if available, otherwise smart fallback
async function askAI(finalMessage) {
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey) {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: finalMessage }],
        max_tokens: 400
      })
    })
    const data = await resp.json()
    return data?.choices?.[0]?.message?.content || JSON.stringify(data)
  }

  // Fallback: smart response generator
  return generateSmartResponse(finalMessage)
}

router.post('/', async (req, res) => {
  const { message, url } = req.body
  
  try {
    // Optionally scrape a URL and include its content in the prompt
    let context = ''
    if (url) {
      console.log(`Scraping ${url}...`)
      const pageContent = await scrapeUrl(url)
      if (pageContent) {
        // Extract text from HTML (simple strip-tags approach)
        const text = pageContent.replace(/<[^>]*>/g, ' ').slice(0, 2000)
        context = `\n\nContext from ${url}:\n${text}`
      }
    }

    const finalMessage = message + context
    const reply = await askAI(finalMessage)
    res.json({ reply })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'AI request failed', detail: String(err) })
  }
})

module.exports = router
