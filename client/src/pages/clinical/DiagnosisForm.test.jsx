/**
 * TC-13 and related client checks for the diagnosis form.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DiagnosisForm, { validateDiagnosis, toDiagnosisBody } from './DiagnosisForm';
import { diagnosisApi } from '../../api';

jest.mock('../../api', () => ({ diagnosisApi: { save: jest.fn() } }));

const appointment = { _id: 'app1', patientId: { _id: 'pat1' } };

beforeEach(() => jest.clearAllMocks());

test('TC-13: shows an error and does not call the API when the diagnosis is empty', async () => {
  render(<DiagnosisForm appointment={appointment} onSaved={jest.fn()} />);

  await userEvent.type(screen.getByLabelText(/chief complaint/i), 'Fever');
  await userEvent.click(screen.getByRole('button', { name: /save/i }));

  expect(screen.getByText(/diagnosis is required/i)).toBeInTheDocument();
  expect(diagnosisApi.save).not.toHaveBeenCalled();
});

test('saves a valid diagnosis and reports it', async () => {
  diagnosisApi.save.mockResolvedValue({ _id: 'd1' });
  const onSaved = jest.fn();
  render(<DiagnosisForm appointment={appointment} onSaved={onSaved} />);

  await userEvent.type(screen.getByLabelText(/chief complaint/i), 'Sore throat');
  await userEvent.type(screen.getByLabelText(/^diagnosis \*/i), 'Acute pharyngitis');
  await userEvent.type(screen.getByLabelText(/temp/i), '38.2');
  await userEvent.click(screen.getByRole('button', { name: /save/i }));

  expect(diagnosisApi.save).toHaveBeenCalledWith(expect.objectContaining({
    patientId: 'pat1', appointmentId: 'app1', vitals: { temperatureC: 38.2 },
  }));
  expect(onSaved).toHaveBeenCalledWith({ _id: 'd1' });
});

test('shows the server message when saving fails', async () => {
  diagnosisApi.save.mockRejectedValue({ response: { data: { message: 'Check the patient in before recording a diagnosis' } } });
  render(<DiagnosisForm appointment={appointment} onSaved={jest.fn()} />);
  await userEvent.type(screen.getByLabelText(/chief complaint/i), 'x');
  await userEvent.type(screen.getByLabelText(/^diagnosis \*/i), 'y');
  await userEvent.click(screen.getByRole('button', { name: /save/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/check the patient in/i);
});

describe('validateDiagnosis', () => {
  const base = {
    chiefComplaint: 'Fever', diagnosisText: 'Viral fever', symptoms: '', findings: '', temperatureC: '', pulseBpm: '', weightKg: '', heightCm: '', bloodPressure: '', icd10Code: '',
  };

  test.each([['30', false], ['45', false], ['29.9', true], ['45.1', true], ['abc', true]])(
    'temperature %p has error = %p',
    (temperatureC, hasError) => {
      expect(Boolean(validateDiagnosis({ ...base, temperatureC }).temperatureC)).toBe(hasError);
    },
  );

  test('blood pressure format', () => {
    expect(validateDiagnosis({ ...base, bloodPressure: '120-80' }).bloodPressure).toBeDefined();
    expect(validateDiagnosis({ ...base, bloodPressure: '120/80' }).bloodPressure).toBeUndefined();
  });

  test('empty vitals are left out of the request', () => {
    expect(toDiagnosisBody(base, appointment).vitals).toEqual({});
  });
});
