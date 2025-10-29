import { useEffect, useRef } from 'react';
import { useAudio } from '@/lib/stores/useAudio';

export function useGameSounds() {
  const { playSuccess, playHit, isMuted } = useAudio();
  const eatSoundRef = useRef<HTMLAudioElement | null>(null);
  const powerUpSoundRef = useRef<HTMLAudioElement | null>(null);
  const combatSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize sound elements
    eatSoundRef.current = new Audio('/sounds/success.mp3');
    powerUpSoundRef.current = new Audio('/sounds/success.mp3');
    combatSoundRef.current = new Audio('/sounds/hit.mp3');

    eatSoundRef.current.volume = 0.3;
    powerUpSoundRef.current.volume = 0.5;
    combatSoundRef.current.volume = 0.4;
  }, []);

  const playEatSound = () => {
    if (!isMuted && eatSoundRef.current) {
      const sound = eatSoundRef.current.cloneNode() as HTMLAudioElement;
      sound.volume = 0.3;
      sound.play().catch(() => {});
    }
  };

  const playPowerUpSound = () => {
    if (!isMuted && powerUpSoundRef.current) {
      powerUpSoundRef.current.currentTime = 0;
      powerUpSoundRef.current.play().catch(() => {});
    }
  };

  const playCombatSound = () => {
    if (!isMuted && combatSoundRef.current) {
      combatSoundRef.current.currentTime = 0;
      combatSoundRef.current.play().catch(() => {});
    }
  };

  return {
    playEatSound,
    playPowerUpSound,
    playCombatSound
  };
}
