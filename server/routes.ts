import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import type {
  Shark,
  Sardine,
  PowerUp,
  CoralReef,
  ClientMessage,
  ServerMessage,
  Vector2,
  SkinType,
  PowerUpType
} from "@shared/game-types";

// Game constants
const MAP_SIZE = 1000; // Increased from 600 for larger gameplay area
const INITIAL_SARDINES = 0; // Don't spawn sardines until first player joins
const TARGET_SARDINES = 500; // Target number of sardines to maintain
const MAX_SARDINES = 900; // Maximum number of sardines allowed in the game
const INITIAL_CORAL_REEFS = 8;
const POWERUP_SPAWN_INTERVAL = 10000; // 10 seconds
const SHARK_INITIAL_SIZE = 1.5; // Increased from 1 for better visibility
const SARDINE_GROWTH = 0.05;
const SAFE_ZONE_PROTECTION = true;
const MAX_BOTS = 3; // Further reduced for better performance
const BOT_UPDATE_INTERVAL = 100; // Update bot AI every 100ms

// Random bot names
const BOT_NAMES = [
  'Jaws', 'Chomper', 'Finn', 'Razor', 'Neptune', 'Tidal', 'Reef',
  'Bubbles', 'Splash', 'Wave', 'Torpedo', 'Striker', 'Hunter',
  'Shadow', 'Swift', 'Thunder', 'Storm', 'Hammerhead', 'Tiger',
  'Mako', 'Megalodon', 'Apex', 'Predator', 'Shredder', 'Fang',
  'Spike', 'Bruce', 'Duke', 'Flash', 'Bluefin', 'Blacktip',
  'Whitetip', 'Bullseye', 'Captain', 'Admiral', 'Skipper'
];

function getRandomBotName(): string {
  return BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
}

// Progressive growth calculation
function calculateSharkSize(sardineCount: number): number {
  let size = SHARK_INITIAL_SIZE;

  if (sardineCount <= 100) {
    // First 100 sardines: grow every sardine (halved growth rate)
    size += sardineCount * (SARDINE_GROWTH * 0.5);
  } else if (sardineCount <= 1000) {
    // 101-1000 sardines: grow every 10 sardines (halved growth rate)
    size += 100 * (SARDINE_GROWTH * 0.5); // Base growth from first 100
    const remainingSardines = sardineCount - 100;
    const growthUnits = Math.floor(remainingSardines / 10);
    size += growthUnits * (SARDINE_GROWTH * 0.5);
  } else {
    // 1001+ sardines: grow every 100 sardines (halved growth rate)
    size += 100 * (SARDINE_GROWTH * 0.5); // Base growth from first 100
    size += 90 * (SARDINE_GROWTH * 0.5); // Growth from 101-1000 (900 sardines / 10)
    const remainingSardines = sardineCount - 1000;
    const growthUnits = Math.floor(remainingSardines / 100);
    size += growthUnits * (SARDINE_GROWTH * 0.5);
  }

  return size;
}

class GameServer {
  private sharks: Map<string, Shark> = new Map();
  private sardines: Sardine[] = [];
  private powerUps: PowerUp[] = [];
  private coralReefs: CoralReef[] = [];
  private clients: Map<string, WebSocket> = new Map();
  private powerUpTimer: NodeJS.Timeout | null = null;
  private botIds: Set<string> = new Set(); // Track which sharks are bots
  private botTimer: NodeJS.Timeout | null = null;
  private botsSpawned: boolean = false; // Track if bots have been spawned
  private physicsTimer: NodeJS.Timeout | null = null;
  private broadcastTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.initializeGame();
    this.startPowerUpSpawner();
    this.startBotAI();
    this.startPhysicsLoop();
    this.startBroadcastLoop();
  }

  private initializeGame() {
    // Spawn initial sardines
    for (let i = 0; i < INITIAL_SARDINES; i++) {
      this.spawnSardine();
    }

    // No coral reefs (safe zones removed)
    // Bots will be spawned when first player joins
  }

  private spawnInitialBots() {
    if (this.botsSpawned) return;
    this.botsSpawned = true;
    console.log(`Spawning initial ${MAX_BOTS} bots...`);
    for (let i = 0; i < MAX_BOTS; i++) {
      this.spawnBot();
    }
    console.log(`Total bots spawned: ${this.botIds.size}`);

    // Spawn sardines after 3 second delay to reduce initial load
    setTimeout(() => {
      console.log(`Spawning ${TARGET_SARDINES} sardines...`);
      for (let i = 0; i < TARGET_SARDINES; i++) {
        this.spawnSardine();
      }
      console.log(`✅ ${this.sardines.length} sardines spawned across the map`);
    }, 3000);
  }

  private spawnSardine() {
    // Don't spawn if at max capacity - count only active sardines
    const activeSardines = this.sardines.filter(s => !s.collected).length;
    if (activeSardines >= MAX_SARDINES) {
      return;
    }

    // 40% chance of golden sardine (2/3 as common means golden spawns 40% of the time)
    const isGolden = Math.random() < 0.4;

    const sardine: Sardine = {
      id: `sardine-${Date.now()}-${Math.random()}`,
      position: {
        x: (Math.random() - 0.5) * MAP_SIZE * 3,
        y: (Math.random() - 0.5) * MAP_SIZE * 3
      },
      collected: false,
      type: isGolden ? 'golden' : 'regular'
    };
    this.sardines.push(sardine);
  }

  private spawnPowerUp() {
    const types: PowerUpType[] = ['magnet', 'speed', 'shield', 'size'];
    const randomType = types[Math.floor(Math.random() * types.length)];

    const powerUp: PowerUp = {
      id: `powerup-${Date.now()}-${Math.random()}`,
      type: randomType,
      position: {
        x: (Math.random() - 0.5) * MAP_SIZE * 1.5,
        y: (Math.random() - 0.5) * MAP_SIZE * 1.5
      },
      collected: false,
      createdAt: Date.now()
    };
    this.powerUps.push(powerUp);
    this.broadcast({
      type: 'update',
      gameState: this.getGameState()
    });
  }

  private startPowerUpSpawner() {
    this.powerUpTimer = setInterval(() => {
      this.spawnPowerUp();
    }, POWERUP_SPAWN_INTERVAL);
  }

  private spawnBot() {
    const botId = `bot-${Date.now()}-${Math.random()}`;
    const skins: SkinType[] = ['shark-blue', 'shark-red', 'shark-green', 'shark-striped'];
    const randomSkin = skins[Math.floor(Math.random() * skins.length)];

    const bot: Shark = {
      id: botId,
      position: {
        x: (Math.random() - 0.5) * MAP_SIZE,
        y: (Math.random() - 0.5) * MAP_SIZE
      },
      targetPosition: {
        x: (Math.random() - 0.5) * MAP_SIZE,
        y: (Math.random() - 0.5) * MAP_SIZE
      },
      rotation: Math.random() * Math.PI * 2, // Random initial direction
      size: SHARK_INITIAL_SIZE,
      sardineCount: 0, // Bots always start with 0
      skin: randomSkin,
      isInSafeZone: false,
      hasMagnet: false,
      hasSpeed: false,
      hasShield: false,
      hasSizeBoost: false,
      nickname: getRandomBotName()
    };

    this.sharks.set(botId, bot);
    this.botIds.add(botId);

    console.log(`Bot spawned: ${bot.nickname} with ${bot.sardineCount} sardines`);

    this.broadcast({
      type: 'player-joined',
      playerId: botId,
      shark: bot
    });
  }

  private removeBot() {
    // Find and remove one bot
    const botIdArray = Array.from(this.botIds);
    if (botIdArray.length > 0) {
      const botId = botIdArray[0];
      this.sharks.delete(botId);
      this.botIds.delete(botId);
    }
  }

  private startBotAI() {
    this.botTimer = setInterval(() => {
      this.updateBots();

      // Dynamically spawn sardines to maintain target density
      // First, clean up collected sardines to prevent memory buildup
      this.sardines = this.sardines.filter(s => !s.collected);
      
      const activeSardines = this.sardines.length;
      if (activeSardines < TARGET_SARDINES - 50) {
        // Spawn in batches of 20 when below target
        const toSpawn = Math.min(20, TARGET_SARDINES - activeSardines);
        for (let i = 0; i < toSpawn; i++) {
          this.spawnSardine();
        }
      }
    }, BOT_UPDATE_INTERVAL);
  }

  private startPhysicsLoop() {
    // Physics loop runs at 30 FPS (33.33ms per frame)
    const PHYSICS_INTERVAL = 1000 / 30;
    
    this.physicsTimer = setInterval(() => {
      this.updatePhysics();
    }, PHYSICS_INTERVAL);
  }

  private startBroadcastLoop() {
    // Broadcast game state at 30 FPS (33.33ms interval) for smooth updates
    const BROADCAST_INTERVAL = 1000 / 30;
    
    this.broadcastTimer = setInterval(() => {
      this.broadcast({
        type: 'update',
        gameState: this.getGameState()
      });
    }, BROADCAST_INTERVAL);
  }

  private updatePhysics() {
    const BASE_SPEED = 12.0; // High base speed for smooth, fast movement
    const halfMap = (MAP_SIZE * 3) / 2;
    
    this.sharks.forEach(shark => {
      // Calculate speed based on size (smaller = faster)
      const sizeSpeedModifier = Math.max(0.7, 1.5 / Math.sqrt(shark.size));
      let speed = BASE_SPEED * sizeSpeedModifier;
      
      // Speed boost powerup
      if (shark.hasSpeed) {
        speed *= 1.5;
      }
      
      // Move directly toward target position
      const dx = shark.targetPosition.x - shark.position.x;
      const dy = shark.targetPosition.y - shark.position.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Only move if we're far enough from target (prevents jitter)
      if (distance > 5.0) {
        // Normalize direction and apply speed
        const dirX = dx / distance;
        const dirY = dy / distance;
        
        // Update position with constant speed
        shark.position.x += dirX * speed;
        shark.position.y += dirY * speed;
        
        // Update rotation to match movement direction
        shark.rotation = Math.atan2(dirY, dirX);
      }
      
      // Clamp position to boundaries
      if (shark.position.x < -halfMap) {
        shark.position.x = -halfMap;
      } else if (shark.position.x > halfMap) {
        shark.position.x = halfMap;
      }
      
      if (shark.position.y < -halfMap) {
        shark.position.y = -halfMap;
      } else if (shark.position.y > halfMap) {
        shark.position.y = halfMap;
      }
      
      // Update safe zone status
      shark.isInSafeZone = this.isInSafeZone(shark.position);
    });
    // Don't broadcast here - let the separate broadcast timer handle it
  }

  private updateBots() {
    // Cleanup: Remove collected sardines from array periodically
    this.sardines = this.sardines.filter(s => !s.collected);

    Array.from(this.botIds).forEach(botId => {
      const bot = this.sharks.get(botId);
      if (!bot) return;

      // Simple AI: Move towards nearest sardine or random direction
      const nearestSardine = this.findNearestSardine(bot.position);

      if (nearestSardine && this.distance(bot.position, nearestSardine.position) < 300) {
        // Set target position to sardine location for smooth movement
        bot.targetPosition = nearestSardine.position;
      } else {
        // Move in a random direction - occasionally change target
        if (Math.random() < 0.02 || !bot.targetPosition) { // 2% chance each update or if no target
          const angle = Math.random() * Math.PI * 2;
          const distance = 200 + Math.random() * 300;
          bot.targetPosition = {
            x: bot.position.x + Math.cos(angle) * distance,
            y: bot.position.y + Math.sin(angle) * distance
          };
        }
      }

      // Check for sardine collection - radius scales with shark size
      const collectionRadius = bot.size * 15.0;
      this.sardines.forEach(sardine => {
        const distanceToSardine = this.distance(bot.position, sardine.position);

        if (!sardine.collected && distanceToSardine < collectionRadius) {
          sardine.collected = true;
          // Golden sardines are worth 2 points, regular sardines worth 1
          const sardineValue = sardine.type === 'golden' ? 2 : 1;
          bot.sardineCount += sardineValue;

          bot.size = calculateSharkSize(bot.sardineCount);
        }
      });
      // Check if bot can consume other sharks
      this.sharks.forEach(otherShark => {
        if (otherShark.id === botId) return;
        if (this.distance(bot.position, otherShark.position) > bot.size + otherShark.size) return;
        if (bot.isInSafeZone || otherShark.isInSafeZone) return;

        if (bot.size > otherShark.size * 1.2) {
          if (otherShark.hasShield) return;
          this.consumeShark(botId, otherShark.id);
        }
      });
    });

    // Broadcast game state regularly for smooth movement
    this.broadcast({
      type: 'update',
      gameState: this.getGameState()
    });
  }

  private findNearestSardine(position: Vector2): Sardine | null {
    let nearest: Sardine | null = null;
    let minDistance = Infinity;

    this.sardines.forEach(sardine => {
      if (sardine.collected) return;
      const dist = this.distance(position, sardine.position);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = sardine;
      }
    });

    return nearest;
  }

  private getGameState() {
    return {
      sharks: Array.from(this.sharks.values()),
      sardines: this.sardines.filter(s => !s.collected),
      powerUps: this.powerUps.filter(p => !p.collected),
      coralReefs: this.coralReefs
    };
  }

  private broadcast(message: ServerMessage, excludeId?: string) {
    const data = JSON.stringify(message);
    this.clients.forEach((client, id) => {
      if (id !== excludeId && client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  private distance(a: Vector2, b: Vector2): number {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }

  private isInSafeZone(position: Vector2): boolean {
    return this.coralReefs.some(reef =>
      this.distance(position, reef.position) < reef.radius
    );
  }

  handleConnection(ws: WebSocket, playerId: string) {
    this.clients.set(playerId, ws);

    ws.on('message', (data: Buffer) => {
      try {
        const message: ClientMessage = JSON.parse(data.toString());
        this.handleMessage(playerId, message, ws);
      } catch (error) {
        console.error('Error parsing message:', error);
      }
    });

    ws.on('close', () => {
      this.handleDisconnect(playerId);
    });
  }

  private handleMessage(playerId: string, message: ClientMessage, ws: WebSocket) {
    switch (message.type) {
      case 'join':
        this.handleJoin(playerId, message.skin, message.nickname, ws);
        break;
      case 'move':
        this.handleMove(playerId, message.targetPosition);
        break;
      case 'select-skin':
        this.handleSkinChange(playerId, message.skin);
        break;
      case 'boost':
        this.handleBoost(playerId);
        break;
    }
  }

  private handleBoost(playerId: string) {
    const shark = this.sharks.get(playerId);
    if (!shark || shark.sardineCount <= 0) return;

    // Burn 1 sardine for the boost
    shark.sardineCount = Math.max(0, shark.sardineCount - 1);

    // Recalculate size based on new sardine count
    const baseSize = calculateSharkSize(shark.sardineCount);
    if (shark.hasSizeBoost) {
      shark.baseSizeBeforeBoost = baseSize;
      shark.size = baseSize * 1.5;
    } else {
      shark.size = baseSize;
    }

    this.broadcast({
      type: 'update',
      gameState: this.getGameState()
    });
  }

  private handleJoin(playerId: string, skin: SkinType, nickname: string, ws: WebSocket) {
    console.log(`🎮 JOIN REQUEST from ${playerId.substring(0, 15)}, skin: ${skin}, nickname: ${nickname}`);

    // Check if shark already exists (duplicate join message)
    if (this.sharks.has(playerId)) {
      console.log(`⚠️ Shark ${playerId.substring(0, 15)} already exists, sending existing game state`);
      // Send init with current state
      const initMessage = {
        type: 'init',
        playerId: playerId,
        gameState: this.getGameState()
      } as ServerMessage;
      ws.send(JSON.stringify(initMessage));
      return;
    }

    // Spawn bots when first player joins
    this.spawnInitialBots();

    const shark: Shark = {
      id: playerId,
      position: {
        x: (Math.random() - 0.5) * MAP_SIZE,
        y: (Math.random() - 0.5) * MAP_SIZE
      },
      targetPosition: { x: 0, y: 0 },
      rotation: Math.random() * Math.PI * 2, // Random initial direction
      size: SHARK_INITIAL_SIZE,
      sardineCount: 0,
      skin: skin,
      isInSafeZone: false,
      hasMagnet: false,
      hasSpeed: false,
      hasShield: false,
      hasSizeBoost: false,
      nickname: nickname || 'Shark'
    };

    // IMPORTANT: Add shark to the map BEFORE getting game state
    this.sharks.set(playerId, shark);

    console.log(`✅ Player joined: ${nickname}. Total sharks: ${this.sharks.size}, Bots: ${this.botIds.size}`);

    // Get game state AFTER shark is added
    const gameState = this.getGameState();
    
    // Verify shark is in game state
    const sharkInState = gameState.sharks.find(s => s.id === playerId);
    console.log(`🦈 Shark in game state:`, sharkInState ? 'YES' : 'NO');

    // Send init to the new player with the updated game state (including their shark)
    // CRITICAL: Send this synchronously and wait for it to be processed
    const initMessage = {
      type: 'init',
      playerId: playerId,
      gameState: gameState
    } as ServerMessage;

    console.log(`📤 Sending INIT message to ${playerId.substring(0, 15)} with ${gameState.sharks.length} sharks`);
    
    // Send init with immediate flush to ensure it's the first message
    const initData = JSON.stringify(initMessage);
    ws.send(initData);
    
    // Small delay to ensure init is processed before broadcasts start
    setTimeout(() => {
      // Broadcast new player to others
      this.broadcast({
        type: 'player-joined',
        playerId: playerId,
        shark: shark
      }, playerId);
    }, 50);
  }

  private handleMove(playerId: string, targetPosition: Vector2) {
    const shark = this.sharks.get(playerId);
    if (!shark) return;

    // Simply store the target position - movement happens in updatePhysics
    shark.targetPosition = targetPosition;

    // Check for sardine collection - radius scales with shark size
    const collectedSardines: string[] = [];

    this.sardines.forEach(sardine => {
      if (sardine.collected) return; // Skip already collected

      // Collection radius - 12x shark size for players, 8x for bots
      const collectionRadius = this.botIds.has(playerId) ? shark.size * 8.0 : shark.size * 12.0;
      const distanceToSardine = this.distance(shark.position, sardine.position);

      if (distanceToSardine < collectionRadius) {
        sardine.collected = true;
        collectedSardines.push(sardine.id);

        // Golden sardines are worth 2 points, regular sardines worth 1
        const sardineValue = sardine.type === 'golden' ? 2 : 1;
        shark.sardineCount += sardineValue;

        // Calculate base size using progressive growth
        const baseSize = calculateSharkSize(shark.sardineCount);

        // Apply size boost if active, otherwise use base size
        if (shark.hasSizeBoost) {
          shark.baseSizeBeforeBoost = baseSize;
          shark.size = baseSize * 1.5;
        } else {
          shark.size = baseSize;
        }

      }
    });

    // Remove collected sardines immediately and broadcast
    if (collectedSardines.length > 0) {
      this.sardines = this.sardines.filter(s => !collectedSardines.includes(s.id));

      collectedSardines.forEach(sardineId => {
        this.broadcast({
          type: 'sardine-collected',
          sardineId: sardineId,
          sharkId: playerId
        });
      });
    }

    // Check for power-up collection  
    this.powerUps.forEach(powerUp => {
      if (!powerUp.collected && this.distance(shark.position, powerUp.position) < shark.size * 10) {
        powerUp.collected = true;
        const duration = 5000; // 5 seconds

        switch (powerUp.type) {
          case 'magnet':
            shark.hasMagnet = true;
            shark.magnetEndTime = Date.now() + duration;
            setTimeout(() => {
              if (shark.hasMagnet && shark.magnetEndTime && Date.now() >= shark.magnetEndTime) {
                shark.hasMagnet = false;
              }
            }, duration);
            break;
          case 'speed':
            shark.hasSpeed = true;
            shark.speedEndTime = Date.now() + duration;
            setTimeout(() => {
              if (shark.hasSpeed && shark.speedEndTime && Date.now() >= shark.speedEndTime) {
                shark.hasSpeed = false;
              }
            }, duration);
            break;
          case 'shield':
            shark.hasShield = true;
            shark.shieldEndTime = Date.now() + duration;
            setTimeout(() => {
              if (shark.hasShield && shark.shieldEndTime && Date.now() >= shark.shieldEndTime) {
                shark.hasShield = false;
              }
            }, duration);
            break;
          case 'size':
            // Temporary size boost - multiply current size by 1.5
            shark.hasSizeBoost = true;
            const currentBaseSize = calculateSharkSize(shark.sardineCount);
            shark.baseSizeBeforeBoost = currentBaseSize;
            shark.size = currentBaseSize * 1.5;
            shark.sizeBoostEndTime = Date.now() + duration;
            setTimeout(() => {
              if (shark.hasSizeBoost && shark.sizeBoostEndTime && Date.now() >= shark.sizeBoostEndTime) {
                shark.hasSizeBoost = false;
                // Recalculate size from current sardine count (includes any sardines eaten during boost)
                shark.size = calculateSharkSize(shark.sardineCount);
                shark.baseSizeBeforeBoost = undefined;
                // Broadcast update so clients see the size revert
                this.broadcast({
                  type: 'update',
                  gameState: this.getGameState()
                });
              }
            }, duration);
            break;
        }

        this.broadcast({
          type: 'powerup-collected',
          powerupId: powerUp.id,
          sharkId: playerId
        });
      }
    });

    // Apply magnet effect
    if (shark.hasMagnet) {
      this.sardines.forEach(sardine => {
        if (!sardine.collected && this.distance(shark.position, sardine.position) < 20) {
          const dx = shark.position.x - sardine.position.x;
          const dy = shark.position.y - sardine.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            sardine.position.x += (dx / dist) * 0.3;
            sardine.position.y += (dy / dist) * 0.3;
          }
        }
      });
    }

    // Check for shark-vs-shark combat
    this.sharks.forEach(otherShark => {
      if (otherShark.id === playerId) return;

      const dist = this.distance(shark.position, otherShark.position);
      const overlap = (shark.size + otherShark.size) - dist;
      const overlapPercent = overlap / (otherShark.size * 2);

      // 30% overlap required and attacker must be larger
      if (overlapPercent >= 0.3 && shark.size > otherShark.size) {
        // Check shield protection
        if (otherShark.hasShield) {
          return; // Smaller shark is protected by shield
        }

        // Consume the smaller shark
        this.consumeShark(playerId, otherShark.id);
      }
    });

    this.broadcast({
      type: 'update',
      gameState: this.getGameState()
    });
  }

  private consumeShark(consumerId: string, victimId: string) {
    const consumer = this.sharks.get(consumerId);
    const victim = this.sharks.get(victimId);

    if (!consumer || !victim) return;

    // Drop sardines around the victim's position
    const droppedSardines: Sardine[] = [];
    for (let i = 0; i < victim.sardineCount; i++) {
      const angle = (i / victim.sardineCount) * Math.PI * 2;
      const distance = 3 + Math.random() * 5;
      const sardine: Sardine = {
        id: `sardine-${Date.now()}-${i}-${Math.random()}`,
        position: {
          x: victim.position.x + Math.cos(angle) * distance,
          y: victim.position.y + Math.sin(angle) * distance
        },
        collected: false,
        type: 'regular'
      };
      this.sardines.push(sardine);
      droppedSardines.push(sardine);
    }

    // Respawn the victim at a new location
    victim.position = {
      x: (Math.random() - 0.5) * MAP_SIZE,
      y: (Math.random() - 0.5) * MAP_SIZE
    };
    victim.targetPosition = victim.position;
    victim.sardineCount = 0;
    victim.size = SHARK_INITIAL_SIZE;
    victim.hasMagnet = false;
    victim.hasSpeed = false;
    victim.hasShield = false;
    victim.hasSizeBoost = false;
    victim.isInSafeZone = this.isInSafeZone(victim.position);

    // Broadcast consumption event
    this.broadcast({
      type: 'shark-consumed',
      victimId: victimId,
      consumerId: consumerId
    });

    // Broadcast sardine drops
    this.broadcast({
      type: 'sardines-dropped',
      sardines: droppedSardines
    });

    // Broadcast updated game state to sync respawned shark and sardines
    this.broadcast({
      type: 'update',
      gameState: this.getGameState()
    });
  }

  private handleSkinChange(playerId: string, skin: SkinType) {
    const shark = this.sharks.get(playerId);
    if (shark) {
      shark.skin = skin;
      this.broadcast({
        type: 'update',
        gameState: this.getGameState()
      });
    }
  }

  private handleDisconnect(playerId: string) {
    // Don't add bots back if the disconnecting player is a bot
    const wasBot = this.botIds.has(playerId);

    this.sharks.delete(playerId);
    this.clients.delete(playerId);

    if (wasBot) {
      this.botIds.delete(playerId);
      // Spawn a new bot to maintain bot count
      this.spawnBot();
      console.log(`Bot disconnected and replaced. Total bots: ${this.botIds.size}`);
    } else {
      console.log(`Player disconnected: ${playerId.substring(0, 15)}. Total sharks: ${this.sharks.size}, Bots: ${this.botIds.size}`);
      
      // If no real players left (only bots or no one), clean up the game state
      const realPlayers = this.sharks.size - this.botIds.size;
      if (realPlayers === 0) {
        console.log('🧹 No real players left - cleaning up game state');
        // Clear all bots
        this.botIds.forEach(botId => this.sharks.delete(botId));
        this.botIds.clear();
        // Clear sardines and power-ups
        this.sardines = [];
        this.powerUps = [];
        console.log('✅ Game state cleaned - ready for next player');
      }
    }

    this.broadcast({
      type: 'player-left',
      playerId: playerId
    });
  }
}

const gameServer = new GameServer();

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws'
  });

  wss.on('connection', (ws: WebSocket) => {
    const playerId = `player-${Date.now()}-${Math.random()}`;
    gameServer.handleConnection(ws, playerId);
  });

  return httpServer;
}