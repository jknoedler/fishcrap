import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { PowerUp as PowerUpType } from '@shared/game-types';

const targetFrameTime = 1000 / 30; // 30 FPS throttle

interface PowerUpProps {
  powerUp: PowerUpType;
}

const POWERUP_COLORS: Record<string, string> = {
  magnet: '#fbbf24',
  speed: '#3b82f6',
  shield: '#10b981',
  size: '#a855f7'
};

export function PowerUp({ powerUp }: PowerUpProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const color = POWERUP_COLORS[powerUp.type] || '#fbbf24';

  const powerUpModel = useMemo(() => {
    const group = new THREE.Group();
    const scale = 5; // Make powerups much bigger and more visible
    
    switch (powerUp.type) {
      case 'magnet': {
        // U-shaped magnet
        const material = new THREE.MeshStandardMaterial({ 
          color: '#fbbf24',
          metalness: 0.9,
          roughness: 0.1
        });
        
        // Left bar
        const leftBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.15 * scale, 0.8 * scale, 0.15 * scale),
          material
        );
        leftBar.position.set(-0.35 * scale, 0, 0);
        group.add(leftBar);
        
        // Right bar
        const rightBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.15 * scale, 0.8 * scale, 0.15 * scale),
          material
        );
        rightBar.position.set(0.35 * scale, 0, 0);
        group.add(rightBar);
        
        // Bottom connecting bar
        const bottomBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.7 * scale, 0.15 * scale, 0.15 * scale),
          material
        );
        bottomBar.position.set(0, -0.4 * scale, 0);
        group.add(bottomBar);
        break;
      }
      case 'speed': {
        // Lightning bolt/arrow shape
        const material = new THREE.MeshStandardMaterial({ 
          color: '#3b82f6',
          emissive: '#3b82f6',
          emissiveIntensity: 0.5
        });
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.3 * scale, 1.2 * scale, 4),
          material
        );
        group.add(cone);
        break;
      }
      case 'shield': {
        // Shield shape
        const material = new THREE.MeshStandardMaterial({ 
          color: '#10b981',
          emissive: '#10b981',
          emissiveIntensity: 0.4,
          metalness: 0.7,
          roughness: 0.3
        });
        const shield = new THREE.Mesh(
          new THREE.SphereGeometry(0.6 * scale, 16, 16),
          material
        );
        shield.scale.set(1, 1.2, 0.3);
        group.add(shield);
        break;
      }
      case 'size': {
        // Star/explosion shape for size boost
        const material = new THREE.MeshStandardMaterial({ 
          color: '#a855f7',
          emissive: '#a855f7',
          emissiveIntensity: 0.6
        });
        const star = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.6 * scale),
          material
        );
        group.add(star);
        break;
      }
    }
    
    return group;
  }, [powerUp.type]);

  const lastFrameTime = useRef(0);

  useFrame((state) => {
    // Throttle to 30 FPS
    const now = Date.now();
    if (now - lastFrameTime.current < targetFrameTime) {
      return;
    }
    lastFrameTime.current = now;

    if (meshRef.current) {
      // Floating animation
      meshRef.current.position.y = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.3;
      // Rotation
      meshRef.current.rotation.y = state.clock.elapsedTime * 2;
    }
  });

  return (
    <group position={[powerUp.position.x, 0, powerUp.position.y]}>
      <primitive 
        ref={meshRef}
        object={powerUpModel}
      />
      
      {/* Glow effect */}
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[1.5, 16, 16]} />
        <meshBasicMaterial 
          color={color} 
          transparent 
          opacity={0.1}
        />
      </mesh>
    </group>
  );
}
