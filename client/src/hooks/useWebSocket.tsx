import { useEffect, useRef, useState, useCallback } from 'react';
import type { ServerMessage, ClientMessage, SkinType, Vector2 } from '@shared/game-types';

export function useWebSocket() {
  const ws = useRef<WebSocket | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [gameState, setGameState] = useState<any>(null);
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<ServerMessage | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttemptsRef = useRef(0);
  const MAX_RECONNECT_ATTEMPTS = 5;
  const RECONNECT_DELAY = 2000;

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log('WebSocket connected');
      setConnected(true);
      reconnectAttemptsRef.current = 0; // Reset reconnect attempts on successful connection
      // If we were previously trying to join, attempt to join again now that we're connected
      // This is a fallback in case the initial join failed due to connection issues
      // However, the primary join logic is handled by the joinGame function.
    };

    ws.current.onmessage = (event) => {
      const message: ServerMessage = JSON.parse(event.data);
      console.log('📨 MESSAGE:', message.type, message.type === 'init' ? `ID: ${message.playerId}` : '');

      switch (message.type) {
        case 'init':
          console.log('✅✅✅ INIT RECEIVED - Player ID:', message.playerId);
          console.log('Sharks in game:', message.gameState?.sharks?.length);
          setPlayerId(message.playerId);
          setGameState(message.gameState);
          break;
        case 'update':
          setGameState(message.gameState);
          break;
        case 'sardine-collected':
          console.log('🐟 Sardine collected event!', message);
          // Immediately remove sardine from local state
          setGameState((prevState: any) => {
            if (!prevState) return prevState;
            return {
              ...prevState,
              sardines: prevState.sardines.filter((s: any) => s.id !== message.sardineId)
            };
          });
          setLastEvent(message);
          break;
        case 'powerup-collected':
        case 'shark-consumed':
          setLastEvent(message);
          break;
        case 'player-joined':
        case 'player-left':
        case 'sardines-dropped':
          // These will be handled by the update message
          break;
      }
    };

    ws.current.onclose = () => {
      console.log('WebSocket disconnected');
      setConnected(false);
      setPlayerId(null);
      setGameState(null);
      console.log('WebSocket closed. Attempting to reconnect...');
      attemptReconnect();
    };

    ws.current.onerror = (error) => {
      console.error('WebSocket error:', error);
      // The onclose handler will take care of attempting to reconnect
    };

    const attemptReconnect = () => {
      if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
        console.error('Max reconnect attempts reached. Giving up.');
        return;
      }

      reconnectTimeoutRef.current = setTimeout(() => {
        console.log(`Attempting to reconnect... Attempt ${reconnectAttemptsRef.current + 1}`);
        // Re-initialize WebSocket connection
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;
        ws.current = new WebSocket(wsUrl);

        // Re-attach event handlers
        ws.current.onopen = () => {
          console.log('WebSocket reconnected');
          setConnected(true);
          reconnectAttemptsRef.current = 0; // Reset on successful reconnect
          // Attempt to join game again if it was previously attempted
          // This logic is implicitly handled by the component that uses this hook,
          // which will likely call joinGame again if playerId is null.
        };

        ws.current.onmessage = (event) => {
          console.log('📨 RAW MESSAGE RECEIVED (reconnect):', event.data.substring(0, 200));
          const message: ServerMessage = JSON.parse(event.data);
          console.log('📨 PARSED MESSAGE TYPE (reconnect):', message.type);

          switch (message.type) {
            case 'init':
              console.log('✅ INIT MESSAGE - Setting player ID (reconnect):', message.playerId);
              setPlayerId(message.playerId);
              setGameState(message.gameState);
              console.log('Re-initialized with player ID:', message.playerId);
              break;
            case 'update':
              setGameState(message.gameState);
              break;
            case 'sardine-collected':
              setGameState((prevState: any) => {
                if (!prevState) return prevState;
                return {
                  ...prevState,
                  sardines: prevState.sardines.filter((s: any) => s.id !== message.sardineId)
                };
              });
              setLastEvent(message);
              break;
            case 'powerup-collected':
            case 'shark-consumed':
              setLastEvent(message);
              break;
            case 'player-joined':
            case 'player-left':
            case 'sardines-dropped':
              break;
          }
        };

        ws.current.onclose = () => {
          console.log('WebSocket disconnected during reconnect attempt');
          setConnected(false);
          setPlayerId(null);
          setGameState(null);
          reconnectAttemptsRef.current++;
          attemptReconnect(); // Try to reconnect again
        };

        ws.current.onerror = (error) => {
          console.error('WebSocket error during reconnect:', error);
          // onclose will be called next, which will trigger another reconnect attempt
        };
      }, RECONNECT_DELAY);
    };


    return () => {
      // Cleanup function to close the WebSocket connection when the component unmounts
      ws.current?.close();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []); // Empty dependency array ensures this effect runs only once on mount

  const joinGame = useCallback((skin: SkinType, nickname: string) => {
    console.log('joinGame called with skin:', skin, 'nickname:', nickname);

    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      console.log('Sending join message to server');
      ws.current.send(JSON.stringify({
        type: 'join',
        skin,
        nickname
      }));
      console.log('Join message sent');
    } else {
      console.error('WebSocket not ready! State:', ws.current?.readyState);
    }
  }, []); // Dependency array includes ws.current indirectly via closure, but useCallback itself doesn't need it explicitly here as it's stable.

  const updatePosition = useCallback((position: Vector2) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const message: ClientMessage = { type: 'move', targetPosition: position };
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  const selectSkin = useCallback((skin: SkinType) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const message: ClientMessage = { type: 'select-skin', skin };
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  const activateBoost = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      const message: ClientMessage = { type: 'boost' };
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  return {
    playerId,
    gameState,
    connected,
    lastEvent,
    joinGame,
    updatePosition,
    selectSkin,
    activateBoost
  };
}