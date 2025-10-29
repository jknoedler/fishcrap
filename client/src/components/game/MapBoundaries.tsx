import * as THREE from 'three';

interface MapBoundariesProps {
  size: number;
}

export function MapBoundaries({ size }: MapBoundariesProps) {
  const halfSize = size / 2;

  return (
    <group>
      {/* Floor grid with boundary */}
      <gridHelper args={[size, 40, '#0369a1', '#0369a1']} position={[0, -0.4, 0]} />
      
      {/* Boundary walls (visual indicators) */}
      {/* North wall */}
      <mesh position={[0, 2, -halfSize]}>
        <boxGeometry args={[size, 4, 0.5]} />
        <meshStandardMaterial color="#0c4a6e" transparent opacity={0.3} />
      </mesh>
      
      {/* South wall */}
      <mesh position={[0, 2, halfSize]}>
        <boxGeometry args={[size, 4, 0.5]} />
        <meshStandardMaterial color="#0c4a6e" transparent opacity={0.3} />
      </mesh>
      
      {/* East wall */}
      <mesh position={[halfSize, 2, 0]}>
        <boxGeometry args={[0.5, 4, size]} />
        <meshStandardMaterial color="#0c4a6e" transparent opacity={0.3} />
      </mesh>
      
      {/* West wall */}
      <mesh position={[-halfSize, 2, 0]}>
        <boxGeometry args={[0.5, 4, size]} />
        <meshStandardMaterial color="#0c4a6e" transparent opacity={0.3} />
      </mesh>

      {/* Corner markers */}
      {[
        [halfSize, 0, halfSize],
        [halfSize, 0, -halfSize],
        [-halfSize, 0, halfSize],
        [-halfSize, 0, -halfSize]
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[2, 2, 5, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} />
        </mesh>
      ))}
    </group>
  );
}
