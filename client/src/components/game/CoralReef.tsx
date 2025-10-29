import { useRef } from 'react';
import * as THREE from 'three';
import type { CoralReef as CoralReefType } from '@shared/game-types';

interface CoralReefProps {
  reef: CoralReefType;
}

export function CoralReef({ reef }: CoralReefProps) {
  const groupRef = useRef<THREE.Group>(null);
  
  // Pre-calculate random coral positions and properties
  const coralFormations = Array.from({ length: 20 }).map((_, i) => ({
    angle: (i / 20) * Math.PI * 2 + Math.random() * 0.3,
    distance: reef.radius * (0.3 + Math.random() * 0.5),
    height: 1 + Math.random() * 2.5,
    radius: 0.3 + Math.random() * 0.4,
    color: i % 3 === 0 ? '#ff6b9d' : i % 3 === 1 ? '#ffa500' : '#9b59b6',
  }));

  return (
    <group ref={groupRef} position={[reef.position.x, -0.8, reef.position.y]}>
      {/* Safe zone indicator (transparent dome) */}
      <mesh position={[0, 1.5, 0]}>
        <sphereGeometry args={[reef.radius, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial 
          color="#10b981" 
          transparent 
          opacity={0.15}
          side={THREE.DoubleSide}
          emissive="#10b981"
          emissiveIntensity={0.1}
        />
      </mesh>

      {/* Rocky coral base */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[reef.radius * 0.9, reef.radius * 1.1, 0.8, 16]} />
        <meshStandardMaterial color="#8b7355" roughness={0.95} />
      </mesh>

      {/* Varied coral formations */}
      {coralFormations.map((coral, i) => (
        <mesh 
          key={i}
          position={[
            Math.cos(coral.angle) * coral.distance,
            coral.height / 2,
            Math.sin(coral.angle) * coral.distance
          ]}
          rotation={[
            Math.random() * 0.3 - 0.15,
            coral.angle,
            Math.random() * 0.3 - 0.15
          ]}
        >
          <coneGeometry args={[coral.radius, coral.height, 6]} />
          <meshStandardMaterial 
            color={coral.color}
            roughness={0.6}
            metalness={0.1}
          />
        </mesh>
      ))}
      
      {/* Add some rounded coral "rocks" */}
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const dist = reef.radius * 0.4;
        return (
          <mesh 
            key={`rock-${i}`}
            position={[
              Math.cos(angle) * dist,
              0.3,
              Math.sin(angle) * dist
            ]}
          >
            <sphereGeometry args={[0.6, 8, 6]} />
            <meshStandardMaterial color="#7c6f64" roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
}
