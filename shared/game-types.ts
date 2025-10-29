export interface Vector2 {
  x: number;
  y: number;
}

export type SardineType = 'regular' | 'golden';

export interface Sardine {
  id: string;
  position: Vector2;
  collected: boolean;
  type: SardineType;
}

export type PowerUpType = 'magnet' | 'speed' | 'shield' | 'size';

export interface PowerUp {
  id: string;
  type: PowerUpType;
  position: Vector2;
  collected: boolean;
  createdAt: number;
}

export interface CoralReef {
  id: string;
  position: Vector2;
  radius: number;
}

export type SkinType = 
  | 'shark-blue' 
  | 'shark-red' 
  | 'shark-green' 
  | 'shark-striped'
  | 'octopus'
  | 'squid'
  | 'turtle'
  | 'hammerhead'
  | 'stingray'
  | 'whale'
  | 'dolphin';

export interface Shark {
  id: string;
  position: Vector2;
  targetPosition: Vector2;
  rotation: number; // Angle in radians that shark is facing
  size: number;
  sardineCount: number;
  skin: SkinType;
  isInSafeZone: boolean;
  hasMagnet: boolean;
  hasSpeed: boolean;
  hasShield: boolean;
  hasSizeBoost: boolean;
  magnetEndTime?: number;
  speedEndTime?: number;
  shieldEndTime?: number;
  sizeBoostEndTime?: number;
  baseSizeBeforeBoost?: number;
  color?: string;
  nickname?: string;
}

export interface GameState {
  sharks: Map<string, Shark>;
  sardines: Sardine[];
  powerUps: PowerUp[];
  coralReefs: CoralReef[];
}

export type ClientMessage = 
  | { type: 'join'; skin: SkinType; nickname: string }
  | { type: 'move'; targetPosition: Vector2 }
  | { type: 'select-skin'; skin: SkinType }
  | { type: 'boost' };

export type ServerMessage = 
  | { type: 'init'; playerId: string; gameState: any }
  | { type: 'update'; gameState: any }
  | { type: 'player-joined'; playerId: string; shark: Shark }
  | { type: 'player-left'; playerId: string }
  | { type: 'sardine-collected'; sardineId: string; sharkId: string }
  | { type: 'powerup-collected'; powerupId: string; sharkId: string }
  | { type: 'shark-consumed'; victimId: string; consumerId: string }
  | { type: 'sardines-dropped'; sardines: Sardine[] };
