import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { ApiResponse, Child, CreateChildInput, ParentDashboardData, ChildDashboardData } from '@/types';

export function useChildren() {
  return useQuery({
    queryKey: ['children'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Child[]>>('/children');
      return res.data.data;
    },
  });
}

export function useChild(childId: string) {
  return useQuery({
    queryKey: ['children', childId],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Child>>(`/children/${childId}`);
      return res.data.data;
    },
    enabled: !!childId,
  });
}

export function useCreateChild() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateChildInput) => {
      const res = await api.post<ApiResponse<Child>>('/children', data);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
    },
  });
}

export function useUpdateChild() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string, data: { monthlyBudget?: number, isFrozen?: boolean } }) => {
      const res = await api.patch<ApiResponse<Child>>(`/children/${id}`, data);
      return res.data.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['children'] });
      queryClient.invalidateQueries({ queryKey: ['children', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
    },
  });
}

export function useCheckUsername(username: string) {
  return useQuery({
    queryKey: ['checkUsername', username],
    queryFn: async () => {
      const res = await api.get<ApiResponse<{ available: boolean }>>(`/children/check-username/${username}`);
      return res.data.data.available;
    },
    enabled: username.length >= 3,
    staleTime: 10000,
  });
}

export function useParentDashboard() {
  return useQuery({
    queryKey: ['parentDashboard'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ParentDashboardData>>('/dashboard/parent');
      return res.data.data;
    },
    refetchOnWindowFocus: true,
    staleTime: 30000,
  });
}

export function useChildDashboard() {
  return useQuery({
    queryKey: ['childDashboard'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<ChildDashboardData>>('/dashboard/child');
      return res.data.data;
    },
    refetchOnWindowFocus: true,
    staleTime: 30000,
  });
}

export function useChildGoals(childId: string) {
  return useQuery({
    queryKey: ['goals', childId],
    queryFn: async () => {
      const res = await api.get(`/goals/child/${childId}`);
      return res.data;
    },
    enabled: !!childId,
  });
}
