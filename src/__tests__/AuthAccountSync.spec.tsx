import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { useAuth } from '../hooks/useAuth';
import api from '../api/axios';
import type { UserProfile } from '../types/auth.types';

vi.mock('../api/axios', () => ({ default: { get: vi.fn() } }));

function Probe() {
  const { profile } = useAuth();
  return <p>{profile?.email || 'loading'}</p>;
}

describe('Account changes between browser tabs', () => {
  beforeEach(() => { localStorage.clear(); vi.clearAllMocks(); });
  it('ignores a late profile response from the previous account', async () => {
    localStorage.setItem('token', 'old-token');
    let resolveOld!: (value: { data: UserProfile }) => void;
    vi.mocked(api.get).mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(1));
    vi.mocked(api.get).mockResolvedValueOnce({ data: { id: 'new', email: 'new@example.com' } });
    await act(async () => {
      localStorage.setItem('token', 'new-token');
      localStorage.setItem('userId', 'new');
      window.dispatchEvent(new StorageEvent('storage', { key: 'token' }));
    });
    await screen.findByText('new@example.com');
    await act(async () => resolveOld({ data: { id: 'old', email: 'old@example.com' } }));
    expect(screen.getByText('new@example.com')).toBeInTheDocument();
    expect(localStorage.getItem('userId')).toBe('new');
  });
});
