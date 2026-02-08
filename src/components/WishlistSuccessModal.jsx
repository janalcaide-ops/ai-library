export default function WishlistSuccessModal({ isOpen, onClose, bookTitle }) {
  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content wishlist-success-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-body wishlist-success-body">
          <div className="success-icon">✨</div>
          <h2 className="success-title">Added to Wishlist!</h2>
          <p className="success-message">
            "{bookTitle}" has been added to your wishlist. <br/>
            We'll notify you as soon as it becomes available.
          </p>
        </div>

        <div className="modal-footer">
          <button 
            type="button"
            onClick={onClose}
            className="modal-btn save"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  )
}
