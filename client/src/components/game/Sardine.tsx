import * as THREE from 'three';
import type { Sardine as SardineType } from '@shared/game-types';

interface SardineProps {
  sardine: SardineType;
}

export function Sardine({ sardine }: SardineProps) {
  // Ultra-simplified sardine - just 3 meshes total for 600 sardines
  const sardineScale = 3.75;

  const isGolden = sardine.type === 'golden';
  const bodyColor = isGolden ? '#FFD700' : '#87CEEB';
  const emissiveIntensity = isGolden ? 0.3 : 0;

  return (
    <group 
      position={[sardine.position.x, 1, sardine.position.y]}
      scale={[sardineScale, sardineScale, sardineScale]}
    >
      {/* Simple ellipsoid body - REDUCED to 3 segments */}
      <mesh scale={[1.8, 1, 0.9]}>
        <sphereGeometry args={[0.4, 3, 3]} />
        <meshStandardMaterial 
          color={bodyColor}
          metalness={isGolden ? 0.6 : 0.4}
          roughness={0.5}
          emissive={bodyColor}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Simple tail - REDUCED to 3 segments */}
      <mesh position={[-0.7, 0, 0]} rotation={[0, 0, Math.PI / 4]}>
        <coneGeometry args={[0.3, 0.5, 3]} />
        <meshStandardMaterial 
          color={bodyColor}
          metalness={0.3}
          roughness={0.6}
        />
      </mesh>

      {/* Simple dorsal fin - REDUCED to 3 segments */}
      <mesh position={[0, 0.3, 0]}>
        <coneGeometry args={[0.12, 0.25, 3]} />
        <meshStandardMaterial 
          color={bodyColor}
          metalness={0.3}
          roughness={0.6}
        />
      </mesh>
    </group>
  );
}