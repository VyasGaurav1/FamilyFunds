import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface UserPreferences {
  uiPreferences: {
    theme?: string;
    language?: string;
    currency?: string;
    [key: string]: any;
  };
  notificationSettings: {
    push?: boolean;
    email?: boolean;
    sms?: boolean;
    quietHours?: boolean;
    [key: string]: any;
  };
  accessibility: {
    reducedMotion?: boolean;
    highContrast?: boolean;
    [key: string]: any;
  };
}

export function usePreferences() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['userPreferences'],
    queryFn: async () => {
      const res = await api.get('/users/preferences');
      return res.data.data as UserPreferences;
    },
  });

  const mutation = useMutation({
    mutationFn: async (newPrefs: Partial<UserPreferences>) => {
      const res = await api.put('/users/preferences', newPrefs);
      return res.data.data;
    },
    onMutate: async (newPrefs) => {
      await queryClient.cancelQueries({ queryKey: ['userPreferences'] });
      const previous = queryClient.getQueryData(['userPreferences']);
      queryClient.setQueryData(['userPreferences'], (old: any) => ({
        ...old,
        ...newPrefs,
      }));
      return { previous };
    },
    onError: (_err, _newPrefs, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['userPreferences'], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['userPreferences'] });
    },
  });

  return {
    preferences: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    updatePreferences: mutation.mutate,
    isUpdating: mutation.isPending
  };
}
