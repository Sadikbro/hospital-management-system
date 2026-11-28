/**
 * Message box for success and error feedback (Nielsen: visibility of system status).
 * @module components/Alert
 */

/**
 * @param {{type: 'error'|'success'|'info', children: React.ReactNode, onClose: Function}} props
 *   - Alert type and text.
 * @returns {JSX.Element|null} Alert, or nothing when there is no text.
 */
export default function Alert({ type = 'info', children, onClose }) {
  if (!children) {
    return null;
  }
  return (
    <div className={`alert alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {onClose && (
        <button type="button" className="alert-close" onClick={onClose} aria-label="Dismiss">x</button>
      )}
    </div>
  );
}
