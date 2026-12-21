import { isAxiosError } from 'axios';

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  const message: unknown = error.response?.data?.message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.every(item => typeof item === 'string')) return message.join('. ');
  return fallback;
}

export function isProjectAccountConflict(error: unknown): boolean {
  return isAxiosError<{ code?: string }>(error) &&
    error.response?.status === 409 &&
    error.response.data?.code === 'PROJECT_IN_ANOTHER_ACCOUNT';
}
