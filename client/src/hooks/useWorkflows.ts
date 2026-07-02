import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';

export interface WorkflowComment {
  id: string;
  requestId: string;
  authorId: string;
  content: string;
  createdAt: string;
}

export interface WorkflowRequest {
  id: string;
  type: string;
  ownerId: string;
  assigneeId?: string;
  status: 'CREATED' | 'PENDING' | 'VIEWED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
  priority: string;
  expiresAt?: string;
  relatedEntities: any;
  createdAt: string;
  updatedAt: string;
  comments?: WorkflowComment[];
}

export const useWorkflows = () => {
  return useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const response = await api.get<WorkflowRequest[]>('/workflows');
      return response.data;
    }
  });
};

export const useCreateWorkflow = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      type: string;
      assigneeId?: string;
      priority?: string;
      title?: string;
      description?: string;
      relatedEntities?: any;
    }) => {
      const response = await api.post<WorkflowRequest>('/workflows', data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    }
  });
};

export const useCompleteWorkflow = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string, status: 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED' }) => {
      const response = await api.patch<WorkflowRequest>(`/workflows/${id}/complete`, {
        status
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      queryClient.invalidateQueries({ queryKey: ['activities'] });
    }
  });
};

export const useAddWorkflowComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, content }: { id: string, content: string }) => {
      const response = await api.post<WorkflowComment>(`/workflows/${id}/comments`, {
        content
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
    }
  });
};
