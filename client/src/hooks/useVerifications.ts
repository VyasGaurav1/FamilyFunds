import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export interface VerificationRequest {
  id: string;
  targetId: string;
  targetType: string;
  verificationType: string;
  status: 'PENDING' | 'VIEWED' | 'ACCEPTED' | 'REJECTED' | 'APPLIED';
  initiatorId: string;
  verifierId: string;
  payload: any;
  responsePayload: any;
  createdAt: string;
  updatedAt: string;
}

export const useVerifications = () => {
  return useQuery({
    queryKey: ['verifications'],
    queryFn: async () => {
      const response = await api.get<VerificationRequest[]>('/verifications');
      return response.data;
    }
  });
};

export const useCreateVerification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      targetId: string;
      targetType: string;
      verificationType: string;
      verifierId?: string;
      payload?: any;
    }) => {
      const response = await api.post<VerificationRequest>('/verifications', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verifications'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    }
  });
};

export const useResolveVerification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status, responsePayload }: { id: string, status: 'ACCEPTED' | 'REJECTED' | 'APPLIED', responsePayload?: any }) => {
      const response = await api.patch<VerificationRequest>(`/verifications/${id}/resolve`, {
        status,
        responsePayload
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['verifications'] });
      queryClient.invalidateQueries({ queryKey: ['familyLedger'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    }
  });
};
