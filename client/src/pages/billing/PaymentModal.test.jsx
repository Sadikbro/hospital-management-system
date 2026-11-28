/**
 * Payment validation tests (F-12): normal, boundary and invalid amounts.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PaymentModal, { validatePayment } from './PaymentModal';

describe('validatePayment', () => {
  test.each([
    ['500', 1000, ''],
    ['1000', 1000, ''],
    ['0.01', 1000, ''],
  ])('accepts %p against balance %p', (amount, balance, expected) => {
    expect(validatePayment(amount, balance)).toBe(expected);
  });

  test.each([['0', 1000], ['-5', 1000], ['', 1000], ['abc', 1000], ['1000.01', 1000]])(
    'rejects %p against balance %p',
    (amount, balance) => {
      expect(validatePayment(amount, balance)).not.toBe('');
    },
  );
});

test('does not submit more than the balance', async () => {
  const onSubmit = jest.fn();
  const bill = {
    billNo: 'B-00001', total: 1400, paid: 0, balance: 1400,
  };
  render(<PaymentModal bill={bill} onClose={jest.fn()} onSubmit={onSubmit} />);
  const amount = screen.getByLabelText(/amount/i);
  await userEvent.clear(amount);
  await userEvent.type(amount, '2000');
  await userEvent.click(screen.getByRole('button', { name: /record payment/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/cannot be more than the balance/i);
  expect(onSubmit).not.toHaveBeenCalled();
});

test('submits a partial payment with the chosen method', async () => {
  const onSubmit = jest.fn();
  render(<PaymentModal
    bill={{
      billNo: 'B-1', total: 1400, paid: 0, balance: 1400,
    }}
    onClose={jest.fn()}
    onSubmit={onSubmit}
  />);
  const amount = screen.getByLabelText(/amount/i);
  await userEvent.clear(amount);
  await userEvent.type(amount, '400');
  await userEvent.selectOptions(screen.getByLabelText(/method/i), 'MOBILE_BANKING');
  await userEvent.click(screen.getByRole('button', { name: /record payment/i }));
  expect(onSubmit).toHaveBeenCalledWith({ amount: 400, method: 'MOBILE_BANKING' });
});
