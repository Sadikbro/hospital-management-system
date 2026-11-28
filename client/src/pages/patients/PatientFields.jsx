/**
 * Shared patient form fields for registration and profile editing (F-02).
 * @module pages/patients/PatientFields
 */

export const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const EMPTY_PATIENT = {
  name: '',
  dateOfBirth: '',
  gender: '',
  phone: '',
  email: '',
  address: '',
  bloodGroup: '',
  allergies: '',
  emergencyName: '',
  emergencyPhone: '',
};

/**
 * Client-side checks that mirror the server rules (Rule 7).
 * @param {object} form - Form values.
 * @returns {Object<string, string>} Field errors.
 */
export function validatePatient(form) {
  const errors = {};
  if (form.name.trim().length < 2) {
    errors.name = 'Name is required';
  }
  if (!form.dateOfBirth) {
    errors.dateOfBirth = 'Date of birth is required';
  } else if (new Date(form.dateOfBirth) > new Date()) {
    errors.dateOfBirth = 'Date of birth cannot be in the future';
  }
  if (!form.gender) {
    errors.gender = 'Choose a gender';
  }
  if (!/^\+?[0-9]{10,14}$/.test(form.phone.trim())) {
    errors.phone = 'Phone must have 10 to 14 digits';
  }
  if (form.emergencyPhone && !/^\+?[0-9]{10,14}$/.test(form.emergencyPhone.trim())) {
    errors.emergencyPhone = 'Phone must have 10 to 14 digits';
  }
  return errors;
}

/**
 * Converts form values to the API shape.
 * @param {object} form - Form values.
 * @returns {object} Request body.
 */
export function toPatientBody(form) {
  return {
    name: form.name.trim(),
    dateOfBirth: form.dateOfBirth,
    gender: form.gender,
    phone: form.phone.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    bloodGroup: form.bloodGroup,
    allergies: form.allergies.split(',').map((a) => a.trim()).filter(Boolean),
    emergencyContact: { name: form.emergencyName.trim(), phone: form.emergencyPhone.trim() },
  };
}

/**
 * Converts an API patient to form values.
 * @param {object} p - Patient.
 * @returns {object} Form values.
 */
export function fromPatient(p) {
  return {
    name: p.name,
    dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
    gender: p.gender,
    phone: p.phone,
    email: p.email || '',
    address: p.address || '',
    bloodGroup: p.bloodGroup || '',
    allergies: (p.allergies || []).join(', '),
    emergencyName: p.emergencyContact ? p.emergencyContact.name : '',
    emergencyPhone: p.emergencyContact ? p.emergencyContact.phone : '',
  };
}

/**
 * One labelled input with its error.
 * @param {object} props - id, label, error, and input props.
 * @returns {JSX.Element} Field.
 */
function Field({
  id, label, error, children,
}) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

/**
 * The patient form fields.
 * @param {{form: object, errors: object, onChange: Function, contactOnly: boolean}} props
 *   - Values, errors, change handler, and whether only contact fields are editable.
 * @returns {JSX.Element} Fields.
 */
export default function PatientFields({
  form, errors, onChange, contactOnly = false,
}) {
  const input = (name, type = 'text', disabled = false) => (
    <input id={name} name={name} type={type} value={form[name]} onChange={onChange} disabled={disabled} />
  );
  return (
    <div className="grid-2">
      <Field id="name" label="Full name *" error={errors.name}>{input('name', 'text', contactOnly)}</Field>
      <Field id="dateOfBirth" label="Date of birth *" error={errors.dateOfBirth}>{input('dateOfBirth', 'date', contactOnly)}</Field>
      <Field id="gender" label="Gender *" error={errors.gender}>
        <select id="gender" name="gender" value={form.gender} onChange={onChange} disabled={contactOnly}>
          <option value="">Choose...</option>
          <option>Male</option>
          <option>Female</option>
          <option>Other</option>
        </select>
      </Field>
      <Field id="phone" label="Phone *" error={errors.phone}>{input('phone', 'tel')}</Field>
      <Field id="email" label="Email">{input('email', 'email')}</Field>
      <Field id="bloodGroup" label="Blood group">
        <select id="bloodGroup" name="bloodGroup" value={form.bloodGroup} onChange={onChange} disabled={contactOnly}>
          {BLOOD_GROUPS.map((g) => <option key={g || 'none'} value={g}>{g || 'Unknown'}</option>)}
        </select>
      </Field>
      <Field id="address" label="Address">{input('address')}</Field>
      <Field id="allergies" label="Allergies (comma separated)">{input('allergies', 'text', contactOnly)}</Field>
      <Field id="emergencyName" label="Emergency contact name">{input('emergencyName')}</Field>
      <Field id="emergencyPhone" label="Emergency contact phone" error={errors.emergencyPhone}>{input('emergencyPhone', 'tel')}</Field>
    </div>
  );
}
