import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import { create } from 'zustand';

interface OpsState {
  isDeveloperMode: boolean;
  setDeveloperMode: (value: boolean) => void;
}

export const useOpsStore = create<OpsState>((set) => {
  const isDevStored = localStorage.getItem('developer_mode') === 'true';
  const activatedAt = localStorage.getItem('developer_mode_activated_at');
  
  // 24-hour TTL check
  let isDeveloperMode = isDevStored;
  if (isDeveloperMode && activatedAt) {
    const elapsed = Date.now() - parseInt(activatedAt, 10);
    if (elapsed > 24 * 60 * 60 * 1000) {
      isDeveloperMode = false;
      localStorage.setItem('developer_mode', 'false');
      localStorage.removeItem('developer_mode_activated_at');
    }
  }

  return {
    isDeveloperMode,
    setDeveloperMode: (value: boolean) => {
      localStorage.setItem('developer_mode', value.toString());
      if (value) {
        localStorage.setItem('developer_mode_activated_at', Date.now().toString());
      } else {
        localStorage.removeItem('developer_mode_activated_at');
      }
      set({ isDeveloperMode: value });
    },
  };
});

interface OpsConfig {
  flags: Record<string, { status: string, dependencies: string[] }>;
  config: Record<string, string>;
}

export function useOps() {
  const { isDeveloperMode, setDeveloperMode } = useOpsStore();

  const { data, isLoading } = useQuery<OpsConfig>({
    queryKey: ['ops-config'],
    queryFn: async () => {
      const res = await api.get('/ops/config');
      return res.data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 2,
  });

  const getFlag = (key: string) => {
    return data?.flags?.[key]?.status || 'DISABLED';
  };

  const getFlagDependencies = (key: string) => {
    return data?.flags?.[key]?.dependencies || [];
  };

  const isFeatureEnabled = (key: string) => {
    const flag = getFlag(key);
    return flag === 'ENABLED' || flag === 'BETA';
  };

  const getConfig = (key: string) => {
    return data?.config?.[key] || null;
  };

  const maintenanceLevel = getConfig('maintenance_level') || 'NONE'; // 'NONE', 'FULL', 'READ_ONLY', 'FINANCIAL_FREEZE'
  const isMaintenanceMode = maintenanceLevel === 'FULL';
  const maintenanceMessage = getConfig('maintenance_message') || 'We are currently performing scheduled maintenance. Please check back later.';

  return {
    isDeveloperMode,
    setDeveloperMode,
    flags: data?.flags || {},
    config: data?.config || {},
    getFlag,
    getFlagDependencies,
    isFeatureEnabled,
    getConfig,
    maintenanceLevel,
    isMaintenanceMode,
    maintenanceMessage,
    isLoading
  };
}
