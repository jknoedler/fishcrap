# Shark Battle - Multiplayer Ocean Game

## Overview

Shark Battle is a real-time multiplayer ocean survival game where players control sharks (or other sea creatures) to collect sardines, grow bigger, and compete against other players. The game features a 3D ocean environment built with Three.js, real-time WebSocket communication, and a variety of power-ups and skins.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- React with TypeScript for UI components
- Three.js via @react-three/fiber for 3D rendering
- @react-three/drei for enhanced 3D utilities
- Vite as the build tool and development server
- TailwindCSS with shadcn/ui components for 2D UI elements
- Zustand for client-side state management

**Component Structure:**
- Game components are organized in `client/src/components/game/` including:
  - 3D game entities (Shark, Sardine, PowerUp, CoralReef)
  - Game UI overlays (GameUI, Leaderboard, Welcome, Shop)
  - Camera and input controllers
- UI components use shadcn/ui library in `client/src/components/ui/`
- Custom hooks for WebSocket communication (`useWebSocket`) and game sounds (`useGameSounds`)

**Rendering Approach:**
- Canvas-based 3D rendering with orthographic camera
- Real-time mouse-based movement controls
- Dynamic camera following player with zoom based on size
- GLSL shader support for advanced visual effects

### Backend Architecture

**Technology Stack:**
- Express.js server with TypeScript
- WebSocket (ws library) for real-time game state synchronization
- In-memory game state management
- Drizzle ORM configured for PostgreSQL (database optional)

**Game Server Design:**
- Centralized game loop running on the server
- WebSocket-based client-server communication protocol
- Server authoritative game state to prevent cheating
- Event-driven architecture for game events (sardine collection, power-up activation, player consumption)

**Game State Management:**
- Server maintains canonical state for all sharks, sardines, power-ups, and coral reefs
- Periodic game state broadcasts to all connected clients
- Event-based notifications for specific game actions
- Player actions validated server-side before state updates

**Key Game Mechanics:**
- Map boundaries (200x200 units)
- Sardine collection for growth
- Power-up system (magnet, speed, shield, size boost)
- Safe zones (coral reefs) where players cannot attack each other
- Larger sharks can consume smaller sharks

### Data Storage Solutions

**Current Implementation:**
- In-memory storage via `MemStorage` class for user data
- No persistent database required for core gameplay
- Game state exists only during server runtime

**Database Schema (Optional):**
- Drizzle ORM configured with PostgreSQL dialect
- User table schema defined in `shared/schema.ts`
- Schema supports username/password authentication
- Migration system ready via drizzle-kit

**Design Rationale:**
- In-memory storage chosen for simplicity and performance during gameplay
- Database schema available for future features like persistent accounts, leaderboards, or achievements
- Schema shared between client and server via `shared/` directory

### Communication Protocol

**WebSocket Message Types:**

Server to Client:
- `init` - Initial player ID and game state on connection
- `update` - Periodic full game state synchronization
- `sardine-collected` - Event when a sardine is eaten
- `powerup-collected` - Event when a power-up is collected
- `shark-consumed` - Event when a shark eats another shark
- `player-joined` / `player-left` - Player connection events
- `sardines-dropped` - Event when a defeated shark drops sardines

Client to Server:
- `join` - Join game with selected skin and nickname
- `move` - Update player's target position
- `change-skin` - Request to change player skin

**State Synchronization:**
- Server broadcasts full game state at regular intervals
- Client interpolates between states for smooth rendering
- Events sent immediately for responsive feedback

## External Dependencies

### Third-Party Libraries

**Frontend 3D Rendering:**
- `three` - Core 3D rendering engine
- `@react-three/fiber` - React renderer for Three.js
- `@react-three/drei` - Helper components and utilities for React Three Fiber
- `@react-three/postprocessing` - Post-processing effects

**UI Framework:**
- `@radix-ui/*` - Headless UI component primitives
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` - Component variant management
- `lucide-react` - Icon library

**State Management:**
- `@tanstack/react-query` - Server state management
- `zustand` - Client state management (audio, game state)

**Real-time Communication:**
- `ws` - WebSocket library for Node.js
- Browser native WebSocket API on client

### Database & ORM

**Database:**
- `@neondatabase/serverless` - Neon serverless PostgreSQL driver
- Configured but not required for core gameplay

**ORM:**
- `drizzle-orm` - TypeScript ORM
- `drizzle-kit` - Schema migrations and management
- `drizzle-zod` - Zod schema validation integration

### Development Tools

- `vite` - Build tool and dev server
- `tsx` - TypeScript execution for Node.js
- `esbuild` - Fast JavaScript bundler
- `@replit/vite-plugin-runtime-error-modal` - Development error overlay
- `vite-plugin-glsl` - GLSL shader support

### Design Rationale

The architecture separates concerns cleanly:
- Shared types in `shared/` directory ensure type safety across client/server boundary
- WebSocket chosen for real-time, bidirectional communication with low latency
- Server-authoritative design prevents client-side cheating
- In-memory storage provides fast gameplay without database overhead
- Optional database integration allows future feature expansion without major refactoring