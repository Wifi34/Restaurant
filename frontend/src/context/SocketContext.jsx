import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    // Connect socket if user is authenticated
    if (user) {
      const socketConn = io(BACKEND_URL, {
        withCredentials: true,
        transports: ['websocket', 'polling']
      });

      setSocket(socketConn);

      socketConn.on('connect', () => {
        console.log(`[Socket Client] Connected to server: ${socketConn.id}`);
        // Join appropriate role rooms
        socketConn.emit('join', user);
      });

      socketConn.on('disconnect', () => {
        console.log('[Socket Client] Disconnected from server');
      });

      return () => {
        socketConn.disconnect();
      };
    } else {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
    }
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);

