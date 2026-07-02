import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export function useActivities(childId?: string, limit: number = 10) {
  return useQuery({
    queryKey: ['activities', childId, limit],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (childId) params.append('childId', childId);
      params.append('limit', limit.toString());
      const res = await api.get(`/activities?${params.toString()}`);
      return res.data.data;
    },
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await api.get('/notifications');
      return res.data.data;
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/notifications/${id}/read`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post('/notifications/read-all');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useFamilyAnalytics() {
  return useQuery({
    queryKey: ['familyAnalytics'],
    queryFn: async () => {
      const res = await api.get('/analytics/family');
      return res.data.data;
    },
  });
}

export function useFinancialInbox() {
  return useQuery({
    queryKey: ['financialInbox'],
    queryFn: async () => {
      const res = await api.get('/inbox');
      return res.data.data;
    },
    refetchInterval: 15000,
  });
}

export function useResolveInboxItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, resolution, overrideData }: { id: string, resolution: string, overrideData?: any }) => {
      const res = await api.post(`/inbox/${id}/resolve`, { resolution, overrideData });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['financialInbox'] });
    }
  });
}

export function useAutomationMetrics() {
  return useQuery({
    queryKey: ['automationMetrics'],
    queryFn: async () => {
      const res = await api.get('/intelligence/metrics');
      return res.data.data;
    },
    refetchInterval: 30000,
  });
}

export function useReports() {
  return useQuery({
    queryKey: ['reports'],
    queryFn: async () => {
      const res = await api.get('/reports');
      return res.data.data;
    },
    refetchInterval: 5000,
  });
}

export function useGenerateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, format }: { type: string, format: string }) => {
      const res = await api.post('/reports/generate', { type, format });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    }
  });
}
