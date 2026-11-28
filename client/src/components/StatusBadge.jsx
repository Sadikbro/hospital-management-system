/**
 * Coloured pill for a status value.
 * @module components/StatusBadge
 */
import { statusLabel } from '../utils/format';

const TONES = {
  CONFIRMED: 'info',
  REQUESTED: 'neutral',
  CHECKED_IN: 'warn',
  COMPLETED: 'ok',
  CANCELLED: 'muted',
  NO_SHOW: 'danger',
  SAMPLE_COLLECTED: 'info',
  IN_PROGRESS: 'warn',
  ACTIVE: 'ok',
  UNPAID: 'danger',
  PARTIALLY_PAID: 'warn',
  PAID: 'ok',
  GENERATED: 'neutral',
  URGENT: 'danger',
  ROUTINE: 'neutral',
};

/**
 * @param {{status: string}} props - Status constant such as "CHECKED_IN".
 * @returns {JSX.Element} Badge.
 */
export default function StatusBadge({ status }) {
  return <span className={`badge badge-${TONES[status] || 'neutral'}`}>{statusLabel(status)}</span>;
}
