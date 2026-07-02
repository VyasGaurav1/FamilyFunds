import { io, Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';

let socket: Socket | null = null;

export const initSocket = (token: string) => {
  if (socket) {
    socket.disconnect();
  }

  let socketUrl: string;

  if (import.meta.env.DEV) {
    // Local development
    socketUrl = 'http://localhost:3000';
  } else if (Capacitor.isNativePlatform()) {
    // Android/iOS production
    socketUrl = (
      import.meta.env.VITE_API_URL ||
      'https://funds.govindvyas.com/api'
    ).replace('/api', '');
  } else {
    // Web production (same domain)
    socketUrl = window.location.origin;
  }

  socket = io(socketUrl, {
    auth: {
      token,
    },
    transports: ['websocket', 'polling'],
  });

  socket.on('connect', () => {
    console.log('[Socket] Connected');
  });

  socket.on('disconnect', () => {
    console.log('[Socket] Disconnected');
  });

  return socket;
};

export const getSocket = () => socket;