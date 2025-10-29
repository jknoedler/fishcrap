import { useRef, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Shark } from './Shark';
import { Sardine } from './Sardine';
import { CoralReef } from './CoralReef';
import { PowerUp } from './PowerUp';
import { GameUI } from './GameUI';
import { Leaderboard } from './Leaderboard';
import { MapBoundaries } from './MapBoundaries';
import type { Vector2, ServerMessage, SkinType } from '@shared/game-types';

const MAP_SIZE = 1000; // Increased from 600 for larger gameplay area

interface InputControllerProps {
  onMove: (pos: Vector2, speed: number) => void;
}

// Handles both mouse and touch input for cross-platform support
function InputController({ onMove }: InputControllerProps) {
  const { camera, raycaster, pointer } = useThree();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  useFrame(() => {
    raycaster.setFromCamera(pointer, camera);
    const intersectPoint = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, intersectPoint);

    if (intersectPoint) {
      // Clamp to map boundaries (MAP_SIZE * 3 / 2 = 1500)
      const MAP_BOUNDARY = (MAP_SIZE * 3) / 2;
      const clampedX = Math.max(-MAP_BOUNDARY, Math.min(MAP_BOUNDARY, intersectPoint.x));
      const clampedZ = Math.max(-MAP_BOUNDARY, Math.min(MAP_BOUNDARY, intersectPoint.z));

      onMove({ x: clampedX, y: clampedZ }, 1.0);
    }
  });

  return null;
}

function CameraController({ targetPosition, playerSize }: { targetPosition: Vector2 | null; playerSize: number }) {
  const { camera } = useThree();
  const [userZoom, setUserZoom] = useState(1.0); // User-controlled zoom multiplier
  const lastTouchDistance = useRef<number | null>(null);

  useEffect(() => {
    // Mouse wheel zoom handler
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setUserZoom(prev => {
        const delta = e.deltaY * -0.001;
        const newZoom = prev + delta;
        return Math.max(0.5, Math.min(2.0, newZoom)); // Clamp between 0.5x and 2.0x
      });
    };

    // Touch gesture handlers for pinch-to-zoom
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const distance = Math.hypot(
          touch2.clientX - touch1.clientX,
          touch2.clientY - touch1.clientY
        );

        if (lastTouchDistance.current !== null) {
          const delta = distance - lastTouchDistance.current;
          setUserZoom(prev => {
            const zoomDelta = delta * 0.01;
            const newZoom = prev + zoomDelta;
            return Math.max(0.5, Math.min(2.0, newZoom));
          });
        }

        lastTouchDistance.current = distance;
      }
    };

    const handleTouchEnd = () => {
      lastTouchDistance.current = null;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  useFrame(() => {
    if (targetPosition) {
      camera.position.x += (targetPosition.x - camera.position.x) * 0.05;
      camera.position.z += (targetPosition.y - camera.position.z) * 0.05;

      // Smooth zoom based on player size (zoom out as player grows) + user zoom
      const baseZoom = 6; // Lower base zoom to show more of the ocean
      const sizeZoom = baseZoom / (1 + playerSize * 0.12);
      const targetZoom = sizeZoom * userZoom; // Apply user zoom multiplier
      const currentZoom = (camera as any).zoom || baseZoom;
      (camera as any).zoom = currentZoom + (targetZoom - currentZoom) * 0.05;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}

interface GameSceneProps {
  playerId: string | null;
  gameState: any;
  updatePosition: (position: Vector2) => void;
  lastEvent: ServerMessage | null;
  activateBoost: () => void;
  setFps: (fps: number) => void;
}

function GameScene({ playerId, gameState, updatePosition, lastEvent, activateBoost, setFps }: GameSceneProps) {
  const [mousePosition, setMousePosition] = useState<Vector2 | null>(null);
  const [mouseSpeed, setMouseSpeed] = useState<number>(1);
  const [isBoosting, setIsBoosting] = useState(false);
  const [playerVisualPosition, setPlayerVisualPosition] = useState<Vector2 | null>(null);
  const eatSoundRef = useRef<HTMLAudioElement | null>(null);
  const powerUpSoundRef = useRef<HTMLAudioElement | null>(null);
  const combatSoundRef = useRef<HTMLAudioElement | null>(null);
  const frameCount = useRef(0);
  const lastFpsUpdate = useRef(Date.now());

  console.log('GameScene render - playerId:', playerId, 'sharks:', gameState?.sharks?.length);

  const playerShark = gameState?.sharks?.find((s: any) => s.id === playerId);

  // If no player shark found, return null to avoid rendering errors
  if (!playerShark) {
    console.log('No player shark found for ID:', playerId);
    return null;
  }

  useEffect(() => {
    eatSoundRef.current = new Audio('/sounds/success.mp3');
    powerUpSoundRef.current = new Audio('/sounds/success.mp3');
    combatSoundRef.current = new Audio('/sounds/hit.mp3');
    eatSoundRef.current.volume = 0.2;
    powerUpSoundRef.current.volume = 0.4;
    combatSoundRef.current.volume = 0.3;
  }, []);

  // Handle spacebar for speed boost
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isBoosting && playerShark && playerShark.sardineCount > 0) {
        e.preventDefault();
        setIsBoosting(true);
        activateBoost(); // Tell server to burn sardines

        // Boost lasts 2 seconds
        setTimeout(() => {
          setIsBoosting(false);
        }, 2000);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBoosting, playerShark, activateBoost]);

  useEffect(() => {
    if (lastEvent) {
      if (lastEvent.type === 'sardine-collected' && lastEvent.sharkId === playerId) {
        eatSoundRef.current?.play().catch(() => {});
      } else if (lastEvent.type === 'powerup-collected' && lastEvent.sharkId === playerId) {
        powerUpSoundRef.current?.play().catch(() => {});
      } else if (lastEvent.type === 'shark-consumed') {
        combatSoundRef.current?.play().catch(() => {});
      }
    }
  }, [lastEvent, playerId]);

  // FPS tracking component - just measures FPS, doesn't throttle
  function FpsTracker() {
    useFrame(() => {
      frameCount.current++;
      const now = Date.now();
      const elapsed = now - lastFpsUpdate.current;

      if (elapsed >= 1000) {
        setFps(Math.round((frameCount.current * 1000) / elapsed));
        frameCount.current = 0;
        lastFpsUpdate.current = now;
      }
    });
    return null;
  }

  return (
    <>
      <FpsTracker />
      {/* Ocean lighting - softer and more atmospheric */}
      <ambientLight intensity={0.7} color="#6eb5d4" />
      <directionalLight position={[50, 80, 25]} intensity={1.2} color="#ffffff" castShadow />
      <directionalLight position={[-50, 40, -25]} intensity={0.4} color="#4db8e8" />
      <hemisphereLight args={['#87ceeb', '#004d7a', 0.6]} />

      {/* Sandy ocean floor with texture - ULTRA LOW POLY (2 triangles total) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]} receiveShadow>
        <planeGeometry args={[MAP_SIZE * 3, MAP_SIZE * 3, 1, 1]} />
        <meshStandardMaterial 
          color="#d4a574"
          metalness={0.1}
          roughness={0.9}
        />
      </mesh>

      {/* Deeper ocean floor (darker layer) - ULTRA LOW POLY (2 triangles total) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
        <planeGeometry args={[MAP_SIZE * 4, MAP_SIZE * 4, 1, 1]} />
        <meshStandardMaterial 
          color="#1e3a5f"
          metalness={0.2}
          roughness={0.8}
        />
      </mesh>

      {/* Water volume effect (tinted atmosphere) - ULTRA LOW POLY (2 triangles total) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2, 0]}>
        <planeGeometry args={[MAP_SIZE * 3, MAP_SIZE * 3, 1, 1]} />
        <meshStandardMaterial 
          color="#0ea5e9"
          transparent
          opacity={0.2}
          metalness={0.9}
          roughness={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Map boundaries */}
      <MapBoundaries size={MAP_SIZE * 3} />

      {/* Sardines - only render uncollected sardines near the player */}
      {gameState?.sardines?.filter((sardine: any) => {
        // DON'T render collected sardines!
        if (sardine.collected) return false;

        if (!playerVisualPosition && !playerShark) return false;
        // Use visual position if available, otherwise use server position
        const playerPos = playerVisualPosition || playerShark.position;
        const dx = sardine.position.x - playerPos.x;
        const dy = sardine.position.y - playerPos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        // Only render sardines within visible range - reduced to 100 for performance
        return distance < 100;
      }).map((sardine: any) => (
        <Sardine key={sardine.id} sardine={sardine} />
      ))}

      {/* Power-ups */}
      {gameState?.powerUps?.map((powerUp: any) => (
        <PowerUp key={powerUp.id} powerUp={powerUp} />
      ))}

      {/* Sharks */}
      {gameState?.sharks?.map((shark: any) => (
        <Shark 
          key={shark.id} 
          shark={shark} 
          isPlayer={shark.id === playerId}
          mousePosition={shark.id === playerId ? mousePosition : null}
          onPositionUpdate={shark.id === playerId ? updatePosition : undefined}
          onVisualPositionUpdate={shark.id === playerId ? setPlayerVisualPosition : undefined}
        />
      ))}

      <InputController onMove={(pos, speed) => {
        setMousePosition(pos);
        setMouseSpeed(speed);
      }} />
      <CameraController 
        targetPosition={playerVisualPosition || playerShark?.position || null} 
        playerSize={playerShark?.size || 1}
      />
    </>
  );
}

interface GameProps {
  playerId: string | null;
  gameState: any;
  updatePosition: (position: Vector2) => void;
  selectSkin: (skin: SkinType) => void;
  lastEvent: ServerMessage | null;
  activateBoost: () => void;
}

export function Game({ playerId, gameState, updatePosition, selectSkin, lastEvent, activateBoost }: GameProps) {
  const playerShark = gameState?.sharks?.find((s: any) => s.id === playerId);
  const [isBoosting, setIsBoosting] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false); // Assuming this state exists elsewhere and controls game over
  const [ws, setWs] = useState<WebSocket | null>(null); // Assuming this state exists elsewhere
  const [gameStateForRestart, setGameState] = useState<any>(null); // Assuming this state exists elsewhere
  const [playerIdForRestart, setPlayerId] = useState<string | null>(null); // Assuming this state exists elsewhere
  const [fps, setFps] = useState<number>(60); // Moved fps state to Game component

  const handleBoost = () => {
    if (playerShark && playerShark.sardineCount > 0 && !isBoosting) {
      setIsBoosting(true);
      activateBoost();
      setTimeout(() => setIsBoosting(false), 2000);
    }
  };

  const restartGame = useCallback(() => {
    console.log('Restarting game...');
    // Reload the entire page for a fresh start
    window.location.reload();
  }, []);

  console.log('Game render - playerId:', playerId, 'gameState:', gameState, 'playerShark:', playerShark);

  // Show loading until we have both game state AND our player shark
  if (!gameState || !playerShark) {
    return (
      <div style={{ 
        width: '100vw', 
        height: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'linear-gradient(to bottom, #0e7490, #0c4a6e)',
        color: 'white',
        fontSize: '24px'
      }}>
        {!gameState ? 'Connecting to ocean...' : 'Spawning your shark...'}
      </div>
    );
  }

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Canvas
        orthographic
        camera={{
          position: [0, 80, 0],
          zoom: 6,
          near: 0.1,
          far: 2000
        }}
        gl={{ preserveDrawingBuffer: true }}
        frameloop="always"
        dpr={1}
        style={{ touchAction: 'none' }}
      >
        <color attach="background" args={['#082f49']} />
        {playerId && <GameScene playerId={playerId} gameState={gameState} updatePosition={updatePosition} lastEvent={lastEvent} activateBoost={activateBoost} setFps={setFps} />}
      </Canvas>

      <GameUI playerShark={playerShark} onBoost={handleBoost} isBoosting={isBoosting} fps={fps} />
      <Leaderboard sharks={gameState?.sharks || []} playerId={playerId} />
    </div>
  );
}