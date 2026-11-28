/**
 * Simple dialog used for forms such as reschedule and payment.
 * @module components/Modal
 */

/**
 * @param {{title: string, onClose: Function, children: React.ReactNode}} props - Dialog content.
 * @returns {JSX.Element} Modal.
 */
export default function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">x</button>
        </div>
        {children}
      </div>
    </div>
  );
}
