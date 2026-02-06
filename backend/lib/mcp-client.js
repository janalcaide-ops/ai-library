const MCP_SERVER = process.env.MCP_SERVER || 'http://localhost:4060'
const fetch = global.fetch || require('node-fetch')

// Launch a session on the MCP server
async function launchSession() {
  try {
    const res = await fetch(`${MCP_SERVER}/mcp/launch`, { method: 'POST' })
    const data = await res.json()
    return data.id
  } catch (err) {
    console.error('Failed to launch MCP session:', err)
    return null
  }
}

// Close a session on the MCP server
async function closeSession(id) {
  try {
    await fetch(`${MCP_SERVER}/mcp/${id}/close`, { method: 'POST' })
  } catch (err) {
    console.error('Failed to close MCP session:', err)
  }
}

// Navigate to a URL and fetch its content
async function scrapeUrl(url, timeout = 30000) {
  const sessionId = await launchSession()
  if (!sessionId) return null
  try {
    const res = await fetch(`${MCP_SERVER}/mcp/${sessionId}/navigate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, timeout })
    })
    const data = await res.json()
    return data.content || null
  } catch (err) {
    console.error('Failed to scrape URL:', err)
    return null
  } finally {
    await closeSession(sessionId)
  }
}

// Evaluate JS on a page
async function evalOnPage(url, expression) {
  const sessionId = await launchSession()
  if (!sessionId) return null
  try {
    const navRes = await fetch(`${MCP_SERVER}/mcp/${sessionId}/navigate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    })
    if (!navRes.ok) throw new Error('Navigation failed')
    const evalRes = await fetch(`${MCP_SERVER}/mcp/${sessionId}/eval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expression })
    })
    const data = await evalRes.json()
    return data.result || null
  } catch (err) {
    console.error('Failed to eval on page:', err)
    return null
  } finally {
    await closeSession(sessionId)
  }
}

module.exports = {
  launchSession,
  closeSession,
  scrapeUrl,
  evalOnPage
}
