/**
 * Tests for billing.service (F-12).
 */
jest.mock('../src/models/Bill', () => ({ findById: jest.fn(), create: jest.fn(), countDocuments: jest.fn() }));
jest.mock('../src/models/Payment', () => ({ create: jest.fn(), countDocuments: jest.fn().mockResolvedValue(0) }));
jest.mock('../src/models/Patient', () => ({ findById: jest.fn() }));
jest.mock('../src/models/Appointment', () => ({ find: jest.fn(), updateMany: jest.fn() }));
jest.mock('../src/models/LabTestRequest', () => ({ find: jest.fn(), updateMany: jest.fn() }));

const Bill = require('../src/models/Bill');
const Payment = require('../src/models/Payment');
const {
  calculateTotals, statusFor, recordPayment, applyDiscount,
} = require('../src/services/billing.service');
const { ValidationError, InvalidStatusError, NotFoundError } = require('../src/utils/errors');

const cashier = { id: 'c1', role: 'billing' };

describe('calculateTotals', () => {
  const items = [{ amount: 1000 }, { amount: 400 }];

  test('adds the lines', () => {
    expect(calculateTotals(items)).toEqual({ subtotal: 1400, discount: 0, total: 1400 });
  });

  test('accepts a discount equal to the subtotal', () => {
    expect(calculateTotals(items, 1400).total).toBe(0);
  });

  test.each([-1, 1400.01])('rejects discount %p', (discount) => {
    expect(() => calculateTotals(items, discount)).toThrow(ValidationError);
  });

  test('rounds to 2 decimals', () => {
    expect(calculateTotals([{ amount: 0.1 }, { amount: 0.2 }]).total).toBe(0.3);
  });
});

describe('statusFor', () => {
  test.each([
    [1000, 0, 'UNPAID'],
    [1000, 1, 'PARTIALLY_PAID'],
    [1000, 999.99, 'PARTIALLY_PAID'],
    [1000, 1000, 'PAID'],
    [0, 0, 'PAID'],
  ])('total %p paid %p -> %s', (total, paid, status) => {
    expect(statusFor(total, paid)).toBe(status);
  });
});

describe('recordPayment', () => {
  let bill;
  beforeEach(() => {
    jest.clearAllMocks();
    bill = {
      _id: 'b1', patientId: 'p1', total: 1400, paid: 0, status: 'UNPAID', save: jest.fn(),
    };
    Bill.findById.mockResolvedValue(bill);
    Payment.create.mockImplementation(async (data) => ({ _id: 'pay1', ...data }));
  });

  test('a partial payment makes the bill PARTIALLY_PAID', async () => {
    const { payment } = await recordPayment('b1', { amount: 400, method: 'CASH' }, cashier);
    expect(bill.status).toBe('PARTIALLY_PAID');
    expect(bill.paid).toBe(400);
    expect(payment.receiptNo).toBe('R-00001');
  });

  test('paying the exact balance makes the bill PAID', async () => {
    await recordPayment('b1', { amount: 1400, method: 'CARD' }, cashier);
    expect(bill.status).toBe('PAID');
  });

  test('rejects more than the balance', async () => {
    await expect(recordPayment('b1', { amount: 1400.01, method: 'CASH' }, cashier)).rejects.toThrow(ValidationError);
    expect(Payment.create).not.toHaveBeenCalled();
  });

  test('rejects a zero amount', async () => {
    await expect(recordPayment('b1', { amount: 0, method: 'CASH' }, cashier)).rejects.toThrow(ValidationError);
  });

  test('rejects payment on a paid bill', async () => {
    bill.status = 'PAID';
    await expect(recordPayment('b1', { amount: 10, method: 'CASH' }, cashier)).rejects.toThrow(InvalidStatusError);
  });

  test('throws NotFoundError for an unknown bill', async () => {
    Bill.findById.mockResolvedValue(null);
    await expect(recordPayment('zz', { amount: 10, method: 'CASH' }, cashier)).rejects.toThrow(NotFoundError);
  });
});

describe('applyDiscount', () => {
  test('recalculates the total before payment', async () => {
    const bill = {
      items: [{ amount: 1000 }], paid: 0, total: 1000, save: jest.fn(),
    };
    Bill.findById.mockResolvedValue(bill);
    await applyDiscount('b1', 100, cashier);
    expect(bill.total).toBe(900);
  });

  test('is refused after a payment', async () => {
    Bill.findById.mockResolvedValue({ items: [{ amount: 1000 }], paid: 10, save: jest.fn() });
    await expect(applyDiscount('b1', 100, cashier)).rejects.toThrow(InvalidStatusError);
  });
});
