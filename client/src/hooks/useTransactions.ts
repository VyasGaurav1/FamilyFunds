import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { ApiResponse, CreateTransactionInput, PaginatedResponse, Transaction, TransactionFilters } from '@/types';

export function useTransactions(childId: string, filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: ['transactions', childId, filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.search) params.set('search', filters.search);
      if (filters.category) params.set('category', filters.category);
      if (filters.type) params.set('type', filters.type);
      if (filters.startDate) params.set('startDate', filters.startDate);
      if (filters.endDate) params.set('endDate', filters.endDate);
      if (filters.page) params.set('page', String(filters.page));
      if (filters.limit) params.set('limit', String(filters.limit));

      const res = await api.get<ApiResponse<PaginatedResponse<Transaction>>>(
        `/transactions/${childId}?${params.toString()}`
      );
      return res.data.data;
    },
    enabled: !!childId,
  });
}

export function useTransactionStats(childId: string) {
  return useQuery({
    queryKey: ['transactions', childId, 'stats'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<any>>(`/transactions/${childId}/stats`);
      return res.data.data;
    },
    enabled: !!childId,
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateTransactionInput) => {
      const res = await api.post<ApiResponse<Transaction>>('/transactions', data);
      return res.data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['transactions', variables.childId] });
      queryClient.invalidateQueries({ queryKey: ['children'] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
    },
  });
}
