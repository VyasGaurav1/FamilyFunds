import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface CreateMovementInput {
  type: string;
  sourceProvider: string;
  businessReason: string;
  amount: number;
  currency?: string;
  category?: string;
  description?: string;
  sourceAccountId?: string;
  destinationAccountId?: string;
}

export function useCreateMovement() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMovementInput) => {
      const res = await api.post('/movements', data);
      return res.data;
    },
    onSuccess: () => {
      // Invalidate all account balances to trigger a refetch
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
    },
  });
}

export interface FamilyLedgerResponse {
  movements: any[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export function useFamilyLedger(filters?: { startDate?: string; endDate?: string; type?: string; page?: number; limit?: number }) {
  return useQuery<FamilyLedgerResponse>({
    queryKey: ['familyLedger', filters],
    queryFn: async (): Promise<FamilyLedgerResponse> => {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);
      if (filters?.type && filters.type !== 'ALL') params.append('type', filters.type);
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());
      
      const res = await api.get(`/movements/family-ledger?${params.toString()}`);
      return res.data;
    },
  });
}
