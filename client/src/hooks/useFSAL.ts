import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export function useSources() {
  return useQuery({
    queryKey: ['fsal-sources'],
    queryFn: async () => {
      const res = await api.get('/fsal/sources');
      return res.data.data;
    },
    refetchInterval: 30000,
  });
}

export function usePendingImports() {
  return useQuery({
    queryKey: ['fsal-imports'],
    queryFn: async () => {
      const res = await api.get('/fsal/imports');
      return res.data.data;
    },
    refetchInterval: 15000,
  });
}
