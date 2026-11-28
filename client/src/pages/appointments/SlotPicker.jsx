/**
 * Date picker plus free slot buttons for one doctor (UC-04).
 * @module pages/appointments/SlotPicker
 */
import { doctorApi } from '../../api';
import useLoad from '../../utils/useLoad';
import Alert from '../../components/Alert';
import { formatDate, todayISO } from '../../utils/format';

/**
 * @param {{doctorId: string, date: string, onDateChange: Function, value: string,
 *   onChange: Function}} props - Selected doctor, date and slot.
 * @returns {JSX.Element} Slot picker.
 */
export default function SlotPicker({
  doctorId, date, onDateChange, value, onChange,
}) {
  const { data, error, loading } = useLoad(() => doctorApi.slots(doctorId, date), [doctorId, date]);

  return (
    <div className="slot-picker">
      <div className="field inline">
        <label htmlFor="slot-date">Date</label>
        <input id="slot-date" type="date" min={todayISO()} value={date} onChange={(e) => { onDateChange(e.target.value); onChange(''); }} />
      </div>
      <Alert type="error">{error}</Alert>
      {loading && <p className="muted">Checking free slots...</p>}
      {data && data.slots.length === 0 && (
        <div className="alert alert-info">
          <span>
            No slots available on
            {' '}
            {formatDate(`${date}T12:00:00`)}
            .
            {data.nextAvailableDate && ' Next available date: '}
          </span>
          {data.nextAvailableDate && (
            <button type="button" className="btn btn-small" onClick={() => onDateChange(data.nextAvailableDate)}>
              {formatDate(`${data.nextAvailableDate}T12:00:00`)}
            </button>
          )}
        </div>
      )}
      {data && data.slots.length > 0 && (
        <div className="slots" role="group" aria-label="Free slots">
          {data.slots.map((s) => (
            <button key={s} type="button" className={`slot ${value === s ? 'selected' : ''}`} aria-pressed={value === s} onClick={() => onChange(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
