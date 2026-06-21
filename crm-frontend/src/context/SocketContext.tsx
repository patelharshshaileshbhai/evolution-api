import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useConfig } from './ConfigContext';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({ socket: null, isConnected: false });

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { baseUrl, apiKey, instanceName } = useConfig();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!baseUrl || !apiKey || !instanceName) return;

    // Connect to the specific instance namespace
    const socketUrl = `${baseUrl}/${instanceName}`;

    console.log(`Connecting to socket: ${socketUrl}`);

    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling'],
      query: {
        apikey: apiKey,
      },
    });

    newSocket.on('connect', () => {
      console.log(`Socket connected to ${instanceName}`);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log(`Socket disconnected from ${instanceName}`);
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect(); // Use disconnect() directly
    };
  }, [baseUrl, apiKey, instanceName]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
