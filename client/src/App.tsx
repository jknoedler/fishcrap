import { useState, useEffect } from 'react';
import { Game } from './components/game/Game';
import { Welcome } from './components/game/Welcome';
import { useWebSocket } from './hooks/useWebSocket';
import type { SkinType } from '@shared/game-types';

export default function App() {
  const webSocketState = useWebSocket();
  const { connected, joinGame, playerId, gameState, updatePosition, selectSkin, lastEvent, activateBoost } = webSocketState;

  // Pre-warm the server on app mount
  useEffect(() => {
    fetch('/api/health').catch(() => {});
  }, []);

  const handleJoin = (skin: SkinType, nickname: string) => {
    console.log('Join button clicked, skin:', skin, 'nickname:', nickname);
    joinGame(skin, nickname);
    console.log('Join message sent');
  };

  // Only show the game once we have a player ID
  if (!playerId) {
    return <Welcome onJoin={handleJoin} connected={connected} />;
  }

  console.log('Rendering Game with playerId:', playerId, 'gameState:', gameState);

  // Game component will handle its own loading state
  return <Game
    playerId={playerId}
    gameState={gameState}
    updatePosition={updatePosition}
    selectSkin={selectSkin}
    lastEvent={lastEvent}
    activateBoost={activateBoost}
  />;
}