import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Shark as SharkType, Vector2, SkinType } from '@shared/game-types';
import { SharkNametag } from './SharkNametag';

interface SharkProps {
  shark: SharkType;
  isPlayer?: boolean;
  mousePosition?: Vector2 | null;
  onPositionUpdate?: (position: Vector2) => void;
  onVisualPositionUpdate?: (position: Vector2) => void;
}

const SKIN_COLORS: Record<SkinType, string> = {
  'shark-blue': '#3b82f6',
  'shark-red': '#ef4444',
  'shark-green': '#10b981',
  'shark-striped': '#6366f1',
  'octopus': '#a855f7',
  'squid': '#ec4899',
  'turtle': '#14b8a6',
  'hammerhead': '#f59e0b',
  'stingray': '#64748b',
  'whale': '#0ea5e9',
  'dolphin': '#06b6d4'
};

// Create visible shark mesh - oval body with side fins
function createSharkMesh(color: string) {
  const group = new THREE.Group();

  // Main oval body - stretched sphere for streamlined look (REDUCED to 4 segments)
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1, 4, 4),
    new THREE.MeshStandardMaterial({ 
      color, 
      roughness: 0.3, 
      metalness: 0.2
    })
  );
  // Elongated along Z axis (swimming direction), fatter in X/Y
  body.scale.set(1.4, 1.0, 2.8);
  body.position.set(0, 0, 0);
  group.add(body);

  // Sharp teeth at front (narrow end) - REDUCED to 4 teeth
  const teethCount = 4;
  for (let i = 0; i < teethCount; i++) {
    const tooth = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.3, 3),
      new THREE.MeshStandardMaterial({ 
        color: '#ffffff', 
        roughness: 0.2
      })
    );
    const angle = (i / teethCount) * Math.PI * 2;
    const radius = 0.35;
    tooth.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius * 0.3,
      2.6
    );
    tooth.rotation.x = -Math.PI / 2;
    tooth.rotation.z = angle;
    group.add(tooth);
  }

  // Googly eyes at front narrow end - REDUCED to 4 segments
  const leftEye = new THREE.Group();
  const leftEyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 4, 4),
    new THREE.MeshStandardMaterial({ color: '#ffffff' })
  );
  const leftEyePupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 4, 4),
    new THREE.MeshStandardMaterial({ color: '#000000' })
  );
  leftEyePupil.position.set(0, 0, 0.54);
  leftEye.add(leftEyeWhite);
  leftEye.add(leftEyePupil);
  leftEye.position.set(-0.6, 0.5, 2.8);
  group.add(leftEye);

  const rightEye = new THREE.Group();
  const rightEyeWhite = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 4, 4),
    new THREE.MeshStandardMaterial({ color: '#ffffff' })
  );
  const rightEyePupil = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 4, 4),
    new THREE.MeshStandardMaterial({ color: '#000000' })
  );
  rightEyePupil.position.set(0, 0, 0.54);
  rightEye.add(rightEyeWhite);
  rightEye.add(rightEyePupil);
  rightEye.position.set(0.6, 0.5, 2.8);
  group.add(rightEye);

  // Isosceles triangle tail fin at rear narrow end - 2x size
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0); // Tip that attaches to body
  tailShape.lineTo(-2.0, -3.6); // Left point
  tailShape.lineTo(2.0, -3.6); // Right point
  tailShape.lineTo(0, 0); // Back to tip

  const tailGeometry = new THREE.ShapeGeometry(tailShape);
  const tail = new THREE.Mesh(
    tailGeometry,
    new THREE.MeshStandardMaterial({ 
      color, 
      roughness: 0.3,
      side: THREE.DoubleSide
    })
  );
  tail.rotation.x = Math.PI / 2;
  // Position at rear narrow end (z=-2.8)
  tail.position.set(0, 0, -2.8);
  group.add(tail);

  // Left side fin - large isosceles triangle pointing outward from middle of body (DOUBLE WIDTH)
  const leftFinShape = new THREE.Shape();
  leftFinShape.moveTo(0, 0); // Base at body
  leftFinShape.lineTo(-3.0, -1.0); // Bottom point (doubled from -0.5 to -1.0)
  leftFinShape.lineTo(-3.0, 1.0); // Top point (doubled from 0.5 to 1.0)
  leftFinShape.lineTo(-4.5, 0); // Tip pointing outward left
  leftFinShape.lineTo(0, 0); // Back to base

  const leftFinGeometry = new THREE.ShapeGeometry(leftFinShape);
  const leftFin = new THREE.Mesh(
    leftFinGeometry,
    new THREE.MeshStandardMaterial({ 
      color, 
      roughness: 0.3,
      side: THREE.DoubleSide
    })
  );
  leftFin.rotation.x = Math.PI / 2; // Lay flat horizontally
  leftFin.position.set(-1.4, -0.3, 0); // Middle of body on left side
  group.add(leftFin);

  // Right side fin - large isosceles triangle pointing outward from middle of body (DOUBLE WIDTH)
  const rightFinShape = new THREE.Shape();
  rightFinShape.moveTo(0, 0); // Base at body
  rightFinShape.lineTo(3.0, -1.0); // Bottom point (doubled from -0.5 to -1.0)
  rightFinShape.lineTo(3.0, 1.0); // Top point (doubled from 0.5 to 1.0)
  rightFinShape.lineTo(4.5, 0); // Tip pointing outward right
  rightFinShape.lineTo(0, 0); // Back to base

  const rightFinGeometry = new THREE.ShapeGeometry(rightFinShape);
  const rightFin = new THREE.Mesh(
    rightFinGeometry,
    new THREE.MeshStandardMaterial({ 
      color, 
      roughness: 0.3,
      side: THREE.DoubleSide
    })
  );
  rightFin.rotation.x = Math.PI / 2; // Lay flat horizontally
  rightFin.position.set(1.4, -0.3, 0); // Middle of body on right side
  group.add(rightFin);

  // Dorsal fin on top (REDUCED to 3 radial segments)
  const dorsalFin = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 1.2, 3),
    new THREE.MeshStandardMaterial({ 
      color, 
      roughness: 0.3
    })
  );
  dorsalFin.position.set(0, 1.0, -0.2);
  group.add(dorsalFin);

  return group;
}

export function Shark({ shark, isPlayer = false, mousePosition, onPositionUpdate, onVisualPositionUpdate }: SharkProps) {
  const groupRef = useRef<THREE.Group>(null);
  const prevPositionRef = useRef({ x: shark.position.x, y: shark.position.y });
  const lastSyncTime = useRef(0);
  const initialPositionSet = useRef(false);
  const color = SKIN_COLORS[shark.skin] || '#3b82f6';
  
  // Constants for smooth movement and updates
  const UPDATE_INTERVAL = 50; // milliseconds for server updates
  const lerpFactor = 0.3; // For player movement interpolation (increased for smoothness)
  const otherLerpFactor = 0.2; // For non-player interpolation (increased for smoothness)

  // Create different creatures based on skin type
  const creatureModel = useMemo(() => {
    const group = new THREE.Group();

    // Use procedural mesh for shark skins
    const isSharkSkin = shark.skin.startsWith('shark-') || shark.skin === 'hammerhead' || shark.skin === 'dolphin';

    if (isSharkSkin) {
      return createSharkMesh(color);
    }

    // Use 3D meshes for non-shark creatures
    switch (shark.skin) {
      case 'octopus':
        const octopusBody = new THREE.Mesh(
          new THREE.SphereGeometry(1, 4, 4),
          new THREE.MeshStandardMaterial({ color })
        );
        group.add(octopusBody);
        break;
      case 'squid':
        const squidBody = new THREE.Mesh(
          new THREE.ConeGeometry(0.8, 2, 4),
          new THREE.MeshStandardMaterial({ color })
        );
        squidBody.rotation.x = Math.PI / 2;
        group.add(squidBody);
        break;
      case 'turtle':
        const turtleShell = new THREE.Mesh(
          new THREE.SphereGeometry(1, 4, 4),
          new THREE.MeshStandardMaterial({ color })
        );
        turtleShell.scale.set(1.2, 0.6, 1);
        group.add(turtleShell);
        break;
      case 'stingray':
        const stingrayBody = new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 0.2, 1.8),
          new THREE.MeshStandardMaterial({ color })
        );
        stingrayBody.rotation.y = Math.PI / 4;
        group.add(stingrayBody);
        const stingrayTail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 2, 3),
          new THREE.MeshStandardMaterial({ color })
        );
        stingrayTail.position.set(-1.2, 0, 0);
        stingrayTail.rotation.z = Math.PI / 2;
        group.add(stingrayTail);
        break;
      case 'whale':
        const whaleBody = new THREE.Mesh(
          new THREE.SphereGeometry(1, 4, 4),
          new THREE.MeshStandardMaterial({ color })
        );
        whaleBody.scale.set(2.5, 1.3, 1.2);
        group.add(whaleBody);
        break;
      default:
        return createSharkMesh(color);
    }

    return group;
  }, [shark.skin, color]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      // Set initial position once - Y=1 same level as sardines
      if (!initialPositionSet.current) {
        groupRef.current.position.set(shark.position.x, 1, shark.position.y);
        initialPositionSet.current = true;
      }

      const currentX = groupRef.current.position.x;
      const currentZ = groupRef.current.position.z;

      if (isPlayer) {
        // Use SERVER position for rendering (server-authoritative)
        const targetX = shark.position.x;
        const targetZ = shark.position.y;

        // Smooth movement toward server's authoritative position
        groupRef.current.position.x = currentX + (targetX - currentX) * lerpFactor;
        groupRef.current.position.z = currentZ + (targetZ - currentZ) * lerpFactor;

        // Smooth mouse rotation - make shark rotate smoothly toward mouse
        if (mousePosition) {
          // Calculate rotation to mouse position
          const dx = mousePosition.x - groupRef.current.position.x;
          const dz = mousePosition.y - groupRef.current.position.z;
          const targetMouseRotation = Math.atan2(dx, dz);
          
          // Smooth rotation with gentle lerping for fluid motion
          const currentRotation = groupRef.current.rotation.y;
          let rotationDiff = targetMouseRotation - currentRotation;

          // Normalize rotation difference to take shortest path
          while (rotationDiff > Math.PI) rotationDiff -= Math.PI * 2;
          while (rotationDiff < -Math.PI) rotationDiff += Math.PI * 2;

          // Smooth rotation (0.15) for fluid, non-jerky turning
          groupRef.current.rotation.y = currentRotation + rotationDiff * 0.15;

          // Send mouse position to server at regular intervals (server will calculate rotation)
          const now = Date.now();
          if (onPositionUpdate && now - lastSyncTime.current >= UPDATE_INTERVAL) {
            onPositionUpdate(mousePosition);
            lastSyncTime.current = now;
          }
        }

        // Update camera position every frame (use rendered position)
        if (onVisualPositionUpdate) {
          onVisualPositionUpdate({
            x: groupRef.current.position.x,
            y: groupRef.current.position.z
          });
        }
      } else {
        // Other sharks use server position with smooth interpolation
        const targetX = shark.position.x;
        const targetZ = shark.position.y;

        groupRef.current.position.x = currentX + (targetX - currentX) * otherLerpFactor;
        groupRef.current.position.z = currentZ + (targetZ - currentZ) * otherLerpFactor;

        // Use server's rotation for other sharks
        const targetRotation = shark.rotation;
        const currentRotation = groupRef.current.rotation.y;
        let rotationDiff = targetRotation - currentRotation;

        // Normalize rotation difference
        while (rotationDiff > Math.PI) rotationDiff -= Math.PI * 2;
        while (rotationDiff < -Math.PI) rotationDiff += Math.PI * 2;

        groupRef.current.rotation.y = currentRotation + rotationDiff * 0.15; // Smooth rotation for other sharks

        prevPositionRef.current = { x: targetX, y: targetZ };
      }

      // Smooth scale changes
      const targetScale = shark.size;
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.1
      );

      // Keep shark at y=1 - same level as sardines for head-on collision
      groupRef.current.position.y = 1;
    }
  });

  return (
    <group>
      <primitive 
        ref={groupRef} 
        object={creatureModel}
      >
        {isPlayer && (
          <meshStandardMaterial 
            attach="material"
            color={color}
            emissive="#ffffff"
            emissiveIntensity={0.3}
          />
        )}
        {shark.isInSafeZone && !isPlayer && (
          <meshStandardMaterial 
            attach="material"
            color={color}
            emissive="#00ff00"
            emissiveIntensity={0.2}
          />
        )}
      </primitive>

      {/* Power-up indicators */}
      {shark.hasMagnet && (
        <mesh position={[shark.position.x, shark.size + 1, shark.position.y]}>
          <sphereGeometry args={[0.3, 8, 8]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      )}

      {shark.hasSpeed && (
        <mesh position={[shark.position.x, shark.size + 0.5, shark.position.y]}>
          <coneGeometry args={[0.3, 0.6, 4]} />
          <meshBasicMaterial color="#3b82f6" />
        </mesh>
      )}

      {shark.hasShield && (
        <mesh position={[shark.position.x, 0, shark.position.y]}>
          <sphereGeometry args={[shark.size * 1.3, 16, 16]} />
          <meshBasicMaterial color="#10b981" transparent opacity={0.2} />
        </mesh>
      )}

      {shark.hasSizeBoost && (
        <mesh position={[shark.position.x, shark.size + 0.3, shark.position.y]}>
          <dodecahedronGeometry args={[0.3]} />
          <meshBasicMaterial color="#a855f7" />
        </mesh>
      )}

      {/* Nickname display */}
      {shark.nickname && (
        <SharkNametag
          nickname={shark.nickname}
          position={[shark.position.x, shark.size + 1.5, shark.position.y]}
          isPlayer={isPlayer}
        />
      )}
    </group>
  );
}