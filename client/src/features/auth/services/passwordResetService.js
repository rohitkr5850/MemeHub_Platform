import api from '@/shared/lib/api';

export const requestPasswordReset = async (email) => {
  // Render may need time to wake up, and SMTP delivery takes longer than the default API timeout.
  const response = await api.post('/auth/forgot-password', { email }, { timeout: 60_000 });
  return response.data;
};

export const resetPassword = async (token, password) => {
  const response = await api.post('/auth/reset-password', { token, password });
  return response.data;
};
