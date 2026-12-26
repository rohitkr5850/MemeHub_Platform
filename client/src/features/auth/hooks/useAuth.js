import { useContext } from 'react';

import { AuthContext } from '@/features/auth/contexts/AuthContext';

export const useAuth = () => {
  return useContext(AuthContext);
};
