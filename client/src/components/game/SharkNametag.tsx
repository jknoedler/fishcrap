import { useRef } from 'react';
import { Text } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface SharkNametagProps {
  nickname: string;
  position: [number, number, number];
  isPlayer: boolean;
}

export function SharkNametag({ nickname, position, isPlayer }: SharkNametagProps) {
  const textRef = useRef<any>(null);
  const { camera } = useThree();

  useFrame(() => {
    if (textRef.current) {
      // Make text always face camera
      textRef.current.quaternion.copy(camera.quaternion);
    }
  });

  return (
    <Text
      ref={textRef}
      position={position}
      fontSize={0.8}
      color={isPlayer ? '#ffffff' : '#cbd5e1'}
      anchorX="center"
      anchorY="middle"
      outlineWidth={0.1}
      outlineColor="#000000"
    >
      {nickname}
    </Text>
  );
}
