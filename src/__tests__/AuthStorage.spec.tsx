import { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../api/auth.service';
import api from '../api/axios';
import { clearPendingProject, readPendingProject, savePendingProject } from '../services/pendingProject';

vi.mock('../api/axios', () => ({ default: { get: vi.fn() } }));
vi.mock('../api/auth.service', () => ({ authService: { login: vi.fn(), verifyCode: vi.fn(), logout: vi.fn() } }));

const realStorage = localStorage;

function Probe() {
  const { isAuthenticated, user, isAdmin, login, verifyCode, logout } = useAuth();
  const [error, setError] = useState('');
  const attempt = (kind: 'login' | 'otp') => {
    const pending = kind === 'login' ? login({ email: 'fixture@example.com', password: 'fixture' }) : verifyCode({ email: 'fixture@example.com', code: '000000' });
    void pending.catch(error => setError(String(error.message)));
  };
  return <>
    <p>{isAuthenticated ? 'authenticated' : 'guest'}</p><p>{user || 'no-user'}</p><p>{isAdmin ? 'admin' : 'regular'}</p>
    <button onClick={() => attempt('login')}>login</button><button onClick={() => attempt('otp')}>otp</button><button onClick={logout}>logout</button><p role="alert">{error}</p>
  </>;
}

beforeEach(() => {
  vi.unstubAllGlobals(); localStorage.clear(); sessionStorage.clear(); clearPendingProject(); vi.clearAllMocks();
  vi.mocked(authService.login).mockResolvedValue({ user: 'fixture-user', access_token: 'fixture-token' });
  vi.mocked(authService.verifyCode).mockResolvedValue({ user: 'fixture-user', access_token: 'fixture-token' });
  vi.mocked(api.get).mockResolvedValue({ data: { id: 'fixture-user', isAdmin: false } });
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Authentication when browser storage is unavailable', () => {
  it('renders a guest and makes no profile request when credentials cannot be read', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new DOMException('Unavailable', 'SecurityError'); } });
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByText('guest')).toBeInTheDocument();
    expect(screen.getByText('regular')).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it.each(['login', 'otp'] as const)('does not grant access or claim a guest draft when %s cannot persist a token', async kind => {
    savePendingProject('https://www.behance.net/gallery/123456789/Fixture');
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => realStorage.getItem(key),
      removeItem: (key: string) => realStorage.removeItem(key),
      setItem: (key: string, value: string) => {
        if (key === 'token') throw new DOMException('Full', 'QuotaExceededError');
        realStorage.setItem(key, value);
      },
    });
    render(<AuthProvider><Probe /></AuthProvider>);
    await act(async () => fireEvent.click(screen.getByRole('button', { name: kind })));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Браузер не смог сохранить сессию'));
    expect(screen.getByText('guest')).toBeInTheDocument();
    expect(screen.getByText('no-user')).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('userId')).toBeNull();
    expect(readPendingProject()?.accountId).toBeNull();
    expect(api.get).not.toHaveBeenCalled();
  });
});
