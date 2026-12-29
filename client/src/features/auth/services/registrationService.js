import api from '@/shared/lib/api';

export const checkRegistrationAvailability = async (fields, signal) => {
  const response = await api.post('/auth/exist', fields, { signal });
  return response.data;
};
