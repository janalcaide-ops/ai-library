const express = require('express')
const router = express.Router()
const db = require('../firebaseDb')

router.get('/', async (req, res) => {
  try {
    const appointments = await db.getAppointments()
    res.json(appointments)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.post('/', async (req, res) => {
  try {
    const { book_id, user_name, date, notes } = req.body
    const appt = await db.addAppointment({ book_id, user_name, date, notes })
    res.status(201).json(appt)
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

router.get('/user/:userName', async (req, res) => {
  try {
    const all = await db.getAppointments()
    const userAppts = all.filter(a => a.user_name === req.params.userName)
    res.json(userAppts)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    // Query parameter to control whether to decrement reserved_copies
    // When true (default): decrements reserved_copies (appointment is rejected/cancelled)
    // When false: keeps reserved_copies same (appointment is being converted to borrow)
    const decrementReserved = req.query.decrementReserved !== 'false'
    const ok = await db.deleteAppointment(req.params.id, decrementReserved)
    if (!ok) return res.status(404).end()
    res.status(204).end()
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router