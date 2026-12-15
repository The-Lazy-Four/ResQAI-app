import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getBaseUrl } from './api';

type Handlers = {
  new_sos?: (data: any) => void;
  new_alert?: (data: any) => void;
  incident_update?: (data: any) => void;
};

/**
 * Joins the backend's per-system Socket.IO room (`join_system`) and
 * subscribes to live SOS / alert events, mirroring public/js/resqSocket.js.
 */
export function useSystemSocket(systemId: string | undefined, handlers: Handlers) {
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!systemId) return;
    const socket: Socket = io(getBaseUrl(), {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000,
    });
    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_system', { system_id: systemId });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));
    socket.on('new_sos', (d) => handlersRef.current.new_sos?.(d));
    socket.on('new_alert', (d) => handlersRef.current.new_alert?.(d));
    socket.on('incident_update', (d) => handlersRef.current.incident_update?.(d));
    return () => {
      socket.emit('leave_system', { system_id: systemId });
      socket.disconnect();
    };
  }, [systemId]);

  return connected;
}
