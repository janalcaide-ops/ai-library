const express = require('express')
const cors = require('cors')
const path = require('path')
require('dotenv').config()

const app = express()
const PORT = process.env.PORT || 4000

app.use(cors())
app.use(express.json())

// API routes
app.use('/api/auth', require('./routes/auth'))
app.use('/api/books', require('./routes/books'))
app.use('/api/appointments', require('./routes/appointments'))
app.use('/api/chat', require('./routes/chat'))
app.use('/api/student-chat', require('./routes/student-chat'))
app.use('/api/librarian-chat', require('./routes/librarian-chat'))
app.use('/api/scrape', require('./routes/scrape'))
app.use('/api/admin', require('./routes/admin'))

// simple health
app.get('/ping', (req, res) => res.json({ ok: true }))

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`)
})
