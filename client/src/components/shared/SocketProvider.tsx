import React, { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { initSocket, getSocket } from '@/lib/socket';

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) {
      const socket = getSocket();
      if (socket) socket.disconnect();
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) return;

    const socket = initSocket(token);

    // Bind real-time financial events
    socket.on('MoneyMovementCreated', (event) => {
      console.log('[Socket] MoneyMovementCreated:', event);
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
    });

    socket.on('LedgerUpdated', (event) => {
      console.log('[Socket] LedgerUpdated:', event);
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['parentDashboard'] });
      queryClient.invalidateQueries({ queryKey: ['childDashboard'] });
    });

    socket.on('NotificationCreated', () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated, queryClient]);

  return <>{children}</>;
};
