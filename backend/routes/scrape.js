const express = require('express')
const router = express.Router()
const { scrapeUrl, evalOnPage } = require('../lib/mcp-client')

// Scrape a URL and return its HTML content
router.post('/', async (req, res) => {
  const { url } = req.body
  if (!url) return res.status(400).json({ error: 'URL required' })
  
  try {
    const content = await scrapeUrl(url, 30000)
    if (!content) return res.status(500).json({ error: 'Failed to scrape URL' })
    res.json({ url, contentLength: content.length, preview: content.slice(0, 500) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Scrape failed', detail: String(err) })
  }
})

// Evaluate JS on a page and return result
router.post('/eval', async (req, res) => {
  const { url, expression } = req.body
  if (!url || !expression) return res.status(400).json({ error: 'URL and expression required' })
  
  try {
    const result = await evalOnPage(url, expression)
    if (result === null) return res.status(500).json({ error: 'Failed to evaluate' })
    res.json({ url, result })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Eval failed', detail: String(err) })
  }
})

module.exports = router
