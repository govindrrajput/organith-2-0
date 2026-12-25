import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '../store/useAppStore';

export function useNetworkStatus() {
  const queryClient = useQueryClient();
  const setNetworkState = useAppStore((s) => s.setNetworkState);

  useEffect(() => {
    const handleOnline = () => {
      setNetworkState('reconnecting');
      queryClient.invalidateQueries();
      setTimeout(() => setNetworkState('online'), 1200);
    };
    const handleOffline = () => setNetworkState('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [queryClient, setNetworkState]);
}
