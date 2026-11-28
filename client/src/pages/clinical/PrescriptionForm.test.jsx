/**
 * Prescription form tests (F-09).
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PrescriptionForm, { validateItems } from './PrescriptionForm';
import { prescriptionApi } from '../../api';

jest.mock('../../api', () => ({
  prescriptionApi: { create: jest.fn(), medicines: jest.fn().mockResolvedValue([]) },
}));

const line = (fields) => ({
  medicineName: 'Paracetamol', dose: '1 tablet', frequency: 'daily', durationDays: 5, ...fields,
});

describe('validateItems', () => {
  test('needs at least one line', () => {
    expect(validateItems([])).toMatch(/at least one/i);
  });
  test.each([[1, ''], [365, ''], [0, 'x'], [366, 'x']])('duration %p', (durationDays, bad) => {
    expect(Boolean(validateItems([line({ durationDays })]))).toBe(Boolean(bad));
  });
  test('names the bad line', () => {
    expect(validateItems([line(), line({ medicineName: '' })])).toMatch(/Line 2/);
  });
});

test('shows the allergy warning returned by the server', async () => {
  prescriptionApi.create.mockRejectedValue({ response: { status: 409, data: { message: 'Allergy warning: Penicillin' } } });
  render(<PrescriptionForm diagnosisId="d1" allergies={['Penicillin']} onSaved={jest.fn()} />);
  await userEvent.type(screen.getByLabelText('Medicine 1'), 'Penicillin V');
  await userEvent.click(screen.getByRole('button', { name: /save prescription/i }));
  expect(await screen.findByText(/allergy warning/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/override reason/i)).toBeInTheDocument();
});
