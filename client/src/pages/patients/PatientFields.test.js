/**
 * Patient form validation tests (F-02).
 */
import { validatePatient, toPatientBody, EMPTY_PATIENT } from './PatientFields';

const valid = {
  ...EMPTY_PATIENT, name: 'Rahim', dateOfBirth: '1990-01-01', gender: 'Male', phone: '01711000001',
};

test('valid form has no errors', () => {
  expect(validatePatient(valid)).toEqual({});
});

test.each([['0171100000', false], ['01711000001234', false], ['017110000', true], ['phone12345', true]])(
  'phone %p has error = %p',
  (phone, hasError) => {
    expect(Boolean(validatePatient({ ...valid, phone }).phone)).toBe(hasError);
  },
);

test('future birth date is rejected', () => {
  expect(validatePatient({ ...valid, dateOfBirth: '2999-01-01' }).dateOfBirth).toMatch(/future/);
});

test('allergies are split and trimmed', () => {
  expect(toPatientBody({ ...valid, allergies: ' Penicillin, , Sulfa ' }).allergies).toEqual(['Penicillin', 'Sulfa']);
});
