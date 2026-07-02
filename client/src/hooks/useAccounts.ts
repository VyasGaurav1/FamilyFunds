import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export interface Account {
  id: string;
  ownerId: string | null;
  classification: string;
  type: string;
  name: string;
  openingBalance: number;
  currency: string;
  status: string;
  derivedBalance: number;
}

export function useAccounts(ownerId?: string) {
  return useQuery({
    queryKey: ['accounts', ownerId],
    queryFn: async () => {
      if (!ownerId) return [];
      const res = await api.get<Account[]>(`/accounts/owner/${ownerId}`);
      return res.data;
    },
    enabled: !!ownerId,
  });
}

export function useTreasury() {
  return useQuery({
    queryKey: ['treasury'],
    queryFn: async () => {
      const res = await api.get<Account>('/accounts/treasury');
      return res.data;
    }
  });
}

export function useFamilyAccounts() {
  return useQuery({
    queryKey: ['familyAccounts'],
    queryFn: async () => {
      const res = await api.get<Account[]>('/accounts/family');
      return res.data;
    }
  });
}

export interface FamilyMember {
  id: string;
  name: string;
  email?: string;
  username?: string;
  role: 'parent' | 'child';
}

export function useFamilyMembers() {
  return useQuery({
    queryKey: ['familyMembers'],
    queryFn: async () => {
      const res = await api.get<{ success: boolean; data: { parent: FamilyMember, children: FamilyMember[] } }>('/users/family-members');
      return res.data.data;
    },
  });
}
