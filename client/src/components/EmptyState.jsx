/**
 * Placeholder shown when a list is empty.
 * @module components/EmptyState
 */

/**
 * @param {{children: React.ReactNode}} props - Message.
 * @returns {JSX.Element} Empty state.
 */
export default function EmptyState({ children }) {
  return <div className="empty">{children}</div>;
}
