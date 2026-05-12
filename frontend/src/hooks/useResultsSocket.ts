import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';

/**
 * Joins a Socket.io room for an election; server emits `results:update` after each cast vote.
 */
export function useResultsSocket(
  electionId: string | null,
  onUpdate: () => void
) {
  useEffect(() => {
    if (!electionId) return;

    const socket: Socket = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    socket.emit('join-election', electionId);
    const handler = (payload: { electionId?: string }) => {
      if (payload?.electionId === electionId) onUpdate();
    };
    socket.on('results:update', handler);

    return () => {
      socket.off('results:update', handler);
      socket.disconnect();
    };
  }, [electionId, onUpdate]);
}
