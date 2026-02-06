const express = require('express')
const { chromium } = require('playwright')
require('dotenv').config()

const app = express()
app.use(express.json({ limit: '5mb' }))

const PORT = process.env.PORT || 4060

// In-memory sessions store
const sessions = {}

app.get('/mcp/health', (req, res) => res.json({ ok: true }))

// Launch a new browser session
app.post('/mcp/launch', async (req, res) => {
  try {
    const browser = await chromium.launch({ headless: true })
    const context = await browser.newContext()
    const page = await context.newPage()
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`
    sessions[id] = { browser, context, page }
    res.json({ id })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'failed to launch' })
  }
})

// Navigate a session to a URL and return HTML content
app.post('/mcp/:id/navigate', async (req, res) => {
  const id = req.params.id
  const s = sessions[id]
  if (!s) return res.status(404).json({ error: 'session not found' })
  const { url, waitUntil = 'load', timeout = 30000 } = req.body
  try {
    await s.page.goto(url, { waitUntil, timeout })
    const content = await s.page.content()
    res.json({ content })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'navigation failed', detail: String(err) })
  }
})

// Evaluate JS in page context and return result
app.post('/mcp/:id/eval', async (req, res) => {
  const id = req.params.id
  const s = sessions[id]
  if (!s) return res.status(404).json({ error: 'session not found' })
  const { expression } = req.body
  try {
    const result = await s.page.evaluate(expression)
    res.json({ result })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'evaluation failed', detail: String(err) })
  }
})

// Take a screenshot and return as base64
app.post('/mcp/:id/screenshot', async (req, res) => {
  const id = req.params.id
  const s = sessions[id]
  if (!s) return res.status(404).json({ error: 'session not found' })
  try {
    const buffer = await s.page.screenshot({ fullPage: true })
    res.type('image/png')
    res.send(buffer)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'screenshot failed', detail: String(err) })
  }
})

// Close a session
app.post('/mcp/:id/close', async (req, res) => {
  const id = req.params.id
  const s = sessions[id]
  if (!s) return res.status(404).json({ error: 'session not found' })
  try {
    await s.browser.close()
    delete sessions[id]
    res.json({ closed: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'close failed' })
  }
})

app.listen(PORT, () => {
  console.log(`MCP server (Playwright) listening on http://localhost:${PORT}`)
})
