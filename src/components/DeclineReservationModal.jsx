import { useState } from 'react'

export default function DeclineReservationModal({ isOpen, onClose, appointment, onConfirm }) {
  const [declineReason, setDeclineReason] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleConfirm = async () => {
    if (!appointment) {
      console.error('No appointment object', appointment)
      return
    }
    
    console.log('DeclineReservationModal - Confirming decline for:', { 
      id: appointment.id, 
      title: appointment.book_title,
      user: appointment.user_name 
    })
    
    setIsLoading(true)
    try {
      await onConfirm(appointment.id, declineReason)
      setDeclineReason('')
      onClose()
    } catch (err) {
      alert('Error: ' + err.message)
      setIsLoading(false)
    }
  }

  if (!isOpen || !appointment) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content decline-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Decline Reservation</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <div className="modal-body">
          <p className="decline-subtitle">
            Declining reservation for <strong>{appointment.book_title}</strong> by <strong>{appointment.user_name}</strong>
          </p>
          
          <div className="form-group">
            <label htmlFor="declineReason">Reason for Decline (optional)</label>
            <textarea
              id="declineReason"
              className="form-input decline-textarea"
              placeholder="Explain why you're declining this reservation. This will be sent to the student..."
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              rows="4"
            />
            <small className="form-hint">The student will receive your message in their notifications.</small>
          </div>
        </div>

        <div className="modal-footer">
          <button 
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="modal-btn cancel"
          >
            Keep Reservation
          </button>
          <button 
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="modal-btn delete"
          >
            {isLoading ? 'Declining...' : 'Decline'}
          </button>
        </div>
      </div>
    </div>
  )
}
