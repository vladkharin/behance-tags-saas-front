import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthForm } from '../components/AuthForm';

const mockLogin = vi.fn();
const mockRegister = vi.fn();
const mockVerifyCode = vi.fn();
const mockResendCode = vi.fn();
const mockShowToast = vi.fn();
const mockNavigatePrivacy = vi.fn();
const mockNavigateTerms = vi.fn();
let mockLoading = false;

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    login: mockLogin,
    register: mockRegister,
    verifyCode: mockVerifyCode,
    resendCode: mockResendCode,
    isLoading: mockLoading,
  }),
}));

vi.mock('../context/ThemeContextInstance', () => ({
  useTheme: () => ({
    theme: 'dark',
    toggleTheme: vi.fn(),
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    showToast: mockShowToast,
  }),
}));

vi.mock('../utils/confetti', () => ({
  fireConfetti: vi.fn(),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'ru', changeLanguage: vi.fn() },
  }),
  Trans: ({ children }: { children: import("react").ReactNode }) => children,
}));

describe('AuthForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoading = false;
  });

  it('explains a slow request without unlocking submit or resending it', () => {
    vi.useFakeTimers();
    try {
      mockLoading = true;
      const { rerender } = render(<AuthForm onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
      expect(screen.getByRole('status')).toHaveTextContent('auth.loading');
      act(() => vi.advanceTimersByTime(8000));
      expect(screen.getByRole('status')).toHaveTextContent('Ждём ответа сервера');
      expect(screen.getByRole('status').closest('button')).toBeDisabled();
      expect(mockLogin).not.toHaveBeenCalled();
      mockLoading = false;
      rerender(<AuthForm onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
      expect(screen.queryByRole('status')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('renders login form by default', () => {
    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    expect(screen.getByPlaceholderText('example@domain.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'auth.loginBtn' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'auth.noAccount' })).toBeInTheDocument();
  });

  it('opens registration immediately when requested by the landing page', () => {
    render(
      <AuthForm
        initialMode="register"
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );
    expect(screen.getByRole('button', { name: 'auth.registerBtn' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeInTheDocument();
  });

  it('shows error if submitting empty email or password', () => {
    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    const submitBtn = screen.getByRole('button', { name: 'auth.loginBtn' });
    const form = submitBtn.closest('form')!;
    fireEvent.submit(form);

    expect(screen.getByText('auth.errorEmpty')).toBeInTheDocument();
  });

  it('submits login with entered email and password', async () => {
    mockLogin.mockResolvedValueOnce({});

    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Secret123!' },
    });

    const submitBtn = screen.getByRole('button', { name: 'auth.loginBtn' });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'Secret123!',
      });
    });
  });

  it('switches to register mode, clicks terms/privacy and validates policy agreement checkbox', () => {
    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    // Switch to Register mode
    fireEvent.click(screen.getByRole('button', { name: 'auth.noAccount' }));

    // Check that title changed
    expect(screen.getByText('auth.registerTitle')).toBeInTheDocument();

    // Click legal buttons
    fireEvent.click(screen.getByText('auth.agreementOffer'));
    expect(mockNavigateTerms).toHaveBeenCalled();

    fireEvent.click(screen.getByText('auth.agreementPrivacy'));
    expect(mockNavigatePrivacy).toHaveBeenCalled();

    // Enter credentials but don't check checkbox
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {
      target: { value: 'newuser@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Secret123!' },
    });

    // The submit button is disabled until agreement is checked
    const registerBtn = screen.getByRole('button', { name: 'auth.registerBtn' });
    expect(registerBtn).toBeDisabled();
  });

  it('navigates to OTP verification step when registration requires verification', async () => {
    mockRegister.mockResolvedValueOnce({ requiresVerification: true });

    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    // Switch to register
    fireEvent.click(screen.getByRole('button', { name: 'auth.noAccount' }));

    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {
      target: { value: 'newuser@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Secret123!' },
    });

    // Check agreement
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);

    fireEvent.click(screen.getByRole('button', { name: 'auth.registerBtn' }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalled();
      expect(mockShowToast).toHaveBeenCalledWith('auth.codeSentToast', 'info');
      // Should now render verification step
      expect(screen.getByText('auth.verifyTitle')).toBeInTheDocument();
    });
  });

  it('submits OTP code on verification step', async () => {
    mockRegister.mockResolvedValueOnce({ requiresVerification: true });
    mockVerifyCode.mockResolvedValueOnce({});

    render(
      <AuthForm
        onNavigatePrivacy={mockNavigatePrivacy}
        onNavigateTerms={mockNavigateTerms}
      />,
    );

    // Switch to register and trigger verification step
    fireEvent.click(screen.getByRole('button', { name: 'auth.noAccount' }));
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {
      target: { value: 'codeuser@example.com' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {
      target: { value: 'Secret123!' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'auth.registerBtn' }));

    await waitFor(() => {
      expect(screen.getByText('auth.verifyTitle')).toBeInTheDocument();
    });

    // Enter 6-digit code
    const codeInput = screen.getByPlaceholderText('••••••');
    fireEvent.change(codeInput, { target: { value: '123456' } });

    const verifyBtn = screen.getByRole('button', { name: 'auth.verifyBtn' });
    fireEvent.click(verifyBtn);

    await waitFor(() => {
      expect(mockVerifyCode).toHaveBeenCalledWith({
        email: 'codeuser@example.com',
        code: '123456',
      });
      expect(mockShowToast).toHaveBeenCalledWith('auth.verifySuccess', 'success');
    });
    expect(mockVerifyCode).toHaveBeenCalledTimes(1);
  });

  it('keeps form data and only retries a timed-out login on explicit submit', async () => {
    mockLogin.mockRejectedValueOnce({ code: 'ETIMEDOUT', message: 'timeout of 10000ms exceeded' }).mockResolvedValueOnce({});
    render(<AuthForm onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), { target: { value: 'user@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: 'auth.loginBtn' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Сервер не ответил вовремя');
    expect(mockLogin).toHaveBeenCalledTimes(1);
    expect(screen.getByPlaceholderText('••••••••')).toHaveValue('password');
    fireEvent.click(screen.getByRole('button', { name: 'Попробовать войти ещё раз' }));
    await waitFor(() => expect(mockLogin).toHaveBeenCalledTimes(2));
    expect(mockLogin).toHaveBeenLastCalledWith({ email: 'user@example.com', password: 'password' });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('lets the user enter an emailed code after ambiguous registration and sign in after a lost OTP response', async () => {
    mockRegister.mockRejectedValueOnce({ code: 'ERR_NETWORK' });
    mockVerifyCode.mockRejectedValueOnce({ response: { status: 502, data: { message: 'Bad Gateway' } } });
    render(<AuthForm initialMode="register" onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), { target: { value: 'user@example.com' } });
    fireEvent.change(screen.getByPlaceholderText('••••••••'), { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('checkbox'));
    const form = screen.getByRole('button', { name: 'auth.registerBtn' }).closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('проверьте почту');
    expect(mockRegister).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Ввести код из письма' }));
    expect(mockShowToast).not.toHaveBeenCalled();
    fireEvent.change(screen.getByPlaceholderText('••••••'), { target: { value: '123456' } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Возможно, код уже принят');
    fireEvent.click(screen.getByRole('button', { name: 'Перейти ко входу' }));
    expect(screen.getByRole('button', { name: 'auth.loginBtn' })).toBeEnabled();
    expect(screen.getByPlaceholderText('example@domain.com')).toHaveValue('user@example.com');
    expect(mockVerifyCode).toHaveBeenCalledTimes(1);
    expect(mockRegister).toHaveBeenCalledTimes(1);
    expect(mockResendCode).not.toHaveBeenCalled();
    expect(mockLogin).not.toHaveBeenCalled();
  });
  it('preserves leading and trailing spaces in passwords', async () => {
    mockLogin.mockResolvedValueOnce({});
    render(<AuthForm onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {target:{value:'owner@example.com'}});
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {target:{value:'  password  '}});
    fireEvent.submit(screen.getByRole('button',{name:'auth.loginBtn'}).closest('form')!);
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith({email:'owner@example.com',password:'  password  '}));
  });
  it('does not disguise an unrelated forbidden response as a sent verification code', async () => {
    mockLogin.mockRejectedValueOnce({response:{status:403,data:{message:'Access denied'}}});
    render(<AuthForm onNavigatePrivacy={mockNavigatePrivacy} onNavigateTerms={mockNavigateTerms} />);
    fireEvent.change(screen.getByPlaceholderText('example@domain.com'), {target:{value:'owner@example.com'}});
    fireEvent.change(screen.getByPlaceholderText('••••••••'), {target:{value:'password'}});
    fireEvent.submit(screen.getByRole('button',{name:'auth.loginBtn'}).closest('form')!);
    await waitFor(() => expect(screen.getByText('Access denied')).toBeInTheDocument());
    expect(mockShowToast).not.toHaveBeenCalledWith('auth.codeSentToast','info');
  });

});
