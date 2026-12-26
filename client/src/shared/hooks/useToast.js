import { useContext } from 'react';

import { ToastContext } from '@/shared/contexts/ToastContext';

export const useToast = () => {
  return useContext(ToastContext);
};
