/**
 * Login page tests (F-01).
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';
import { useAuth } from '../../context/AuthContext';

jest.mock('../../context/AuthContext', () => ({ useAuth: jest.fn() }));

const FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true };
const renderPage = () => render(
  <MemoryRouter future={FUTURE}>
    <LoginPage />
  </MemoryRouter>,
);

test('asks for both fields before calling the server', async () => {
  const login = jest.fn();
  useAuth.mockReturnValue({ user: null, login });
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
  expect(screen.getByRole('alert')).toHaveTextContent(/enter your username and password/i);
  expect(login).not.toHaveBeenCalled();
});

test('shows the server error for wrong credentials', async () => {
  const login = jest.fn().mockRejectedValue({ response: { data: { message: 'Invalid username or password' } } });
  useAuth.mockReturnValue({ user: null, login });
  renderPage();
  await userEvent.type(screen.getByLabelText(/username/i), 'doctor');
  await userEvent.type(screen.getByLabelText(/password/i), 'wrong');
  await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password');
});

test('calls login with the trimmed username', async () => {
  const login = jest.fn().mockResolvedValue({});
  useAuth.mockReturnValue({ user: null, login });
  renderPage();
  await userEvent.type(screen.getByLabelText(/username/i), '  doctor ');
  await userEvent.type(screen.getByLabelText(/password/i), 'password123');
  await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
  expect(login).toHaveBeenCalledWith('doctor', 'password123');
});
