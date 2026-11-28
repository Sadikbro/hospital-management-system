/**
 * Table-driven tests for the diagnosis Joi schema (TC-04, TC-05, TC-06).
 */
const { diagnosisSchema } = require('../src/validators/diagnosis.validator');

const base = {
  patientId: 'a'.repeat(24),
  appointmentId: 'b'.repeat(24),
  chiefComplaint: 'Fever',
  diagnosisText: 'Viral fever',
};

describe('diagnosisSchema vital signs', () => {
  // TC-04 boundary, TC-05 invalid
  test.each([
    [30.0, true], [45.0, true], [37.0, true], [29.9, false], [45.1, false],
  ])('temperature %p accepted = %p', (temperatureC, ok) => {
    const { error } = diagnosisSchema.validate({ ...base, vitals: { temperatureC } });
    expect(error === undefined).toBe(ok);
  });

  test.each([
    [20, true], [250, true], [19, false], [251, false], [72.5, false],
  ])('pulse %p accepted = %p', (pulseBpm, ok) => {
    const { error } = diagnosisSchema.validate({ ...base, vitals: { pulseBpm } });
    expect(error === undefined).toBe(ok);
  });

  test.each([
    ['120/80', true], ['90/60', true], ['120-80', false], ['high', false],
  ])('blood pressure %p accepted = %p', (bloodPressure, ok) => {
    const { error } = diagnosisSchema.validate({ ...base, vitals: { bloodPressure } });
    expect(error === undefined).toBe(ok);
  });
});

describe('diagnosisSchema required fields', () => {
  test('accepts a valid diagnosis', () => {
    expect(diagnosisSchema.validate(base).error).toBeUndefined();
  });

  // TC-06 invalid
  test('rejects a blank chief complaint', () => {
    expect(diagnosisSchema.validate({ ...base, chiefComplaint: '   ' }).error).toBeDefined();
  });

  test('rejects a missing diagnosis', () => {
    const { diagnosisText, ...rest } = base;
    expect(diagnosisSchema.validate(rest).error).toBeDefined();
  });

  test('rejects a malformed patient ID', () => {
    expect(diagnosisSchema.validate({ ...base, patientId: '123' }).error).toBeDefined();
  });

  test.each([['J02.9', true], ['E11', true], ['j02', false], ['123', false]])(
    'ICD-10 code %p accepted = %p',
    (icd10Code, ok) => {
      expect(diagnosisSchema.validate({ ...base, icd10Code }).error === undefined).toBe(ok);
    },
  );
});
