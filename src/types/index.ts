import * as THREE from 'three';

// ============= Enums =============

export enum CarType {
  ENGINE = 'ENGINE',
  GENERATOR = 'GENERATOR',
  LAUNCHER = 'LAUNCHER',
  BUILDER = 'BUILDER',
}

export enum ShotType {
  STRAIGHT = 'STRAIGHT',
  LOB = 'LOB',
  CURVE = 'CURVE',
}

export enum GamePhase {
  GENERATE = 'GENERATE',
  BUILD = 'BUILD',
  MOVE = 'MOVE',
  LAUNCH = 'LAUNCH',
  PLAY_CARDS = 'PLAY_CARDS',
  DRAW = 'DRAW',
}

export enum PlayerID {
  PLAYER_1 = 1,
  PLAYER_2 = 2,
}

// ============= Interfaces =============

// Base car interface
export interface CarStats {
  hp: number;
  maxHp: number;
  type: CarType;
}

// Launcher-specific stats
export interface LauncherStats extends CarStats {
  type: CarType.LAUNCHER;
  energyCost: number;
  range: number;
  damage: number;
  shotType: ShotType;
}

// Engine-specific stats
export interface EngineStats extends CarStats {
  type: CarType.ENGINE;
  energyCost: number;
  carsMoved: number;
  distance: number;
}

// Generator-specific stats
export interface GeneratorStats extends CarStats {
  type: CarType.GENERATOR;
  energyPerTurn: number;
  maxEnergy: number;
  currentEnergy: number;
}

// Builder-specific stats
export interface BuilderStats extends CarStats {
  type: CarType.BUILDER;
  energyCost: number;
  buildRange: number;
}

// Union type for all car stats
export type AnyCarStats = LauncherStats | EngineStats | GeneratorStats | BuilderStats;

// Train car entity
export interface TrainCarEntity {
  id: string;
  stats: AnyCarStats;
  mesh: THREE.Group;
  owner: PlayerID;
  position: THREE.Vector3;
  rotation: number; // Y-axis rotation in radians
  isSelected: boolean;
  trainId: string | null;
}

// Train (collection of cars)
export interface TrainEntity {
  id: string;
  cars: string[]; // Car IDs in order (front to back)
  owner: PlayerID;
  trackId: string;
  positionOnTrack: number; // Distance from track start
}

// Track piece
export interface TrackPiece {
  id: string;
  type: 'straight' | 'curve';
  length: number;
  angle?: number; // For curves, in degrees
  mesh: THREE.Group;
  startPoint: THREE.Vector3;
  endPoint: THREE.Vector3;
  startDirection: THREE.Vector3;
  endDirection: THREE.Vector3;
  connectedTracks: {
    start: string | null;
    end: string | null;
  };
}

// Projectile
export interface Projectile {
  id: string;
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  shotType: ShotType;
  damage: number;
  owner: PlayerID;
  sourceCarId: string;
  active: boolean;
  trail: THREE.Vector3[];
  curveTarget?: THREE.Vector3; // For curve shots
}

// Aiming state
export interface AimState {
  active: boolean;
  sourceCar: TrainCarEntity | null;
  direction: THREE.Vector3;
  elevation: number; // Angle in radians (0 = horizontal, π/2 = straight up)
  azimuth: number;   // Horizontal angle in radians
  power: number;     // 0 to 1
  shotType: ShotType;
  trajectoryPreview: THREE.Vector3[];
}

// Player state
export interface PlayerState {
  id: PlayerID;
  name: string;
  color: number;
  cars: string[];      // Car IDs owned by this player
  trains: string[];    // Train IDs owned by this player
  victoryPoints: number;
  cardsInHand: number; // Simplified for prototype
}

// Game state
export interface GameState {
  currentPlayer: PlayerID;
  currentPhase: GamePhase;
  turnNumber: number;
  players: Map<PlayerID, PlayerState>;
  winner: PlayerID | null;
  isPaused: boolean;
}

// Obstacle
export interface Obstacle {
  id: string;
  mesh: THREE.Mesh;
  bounds: THREE.Box3;
  position: THREE.Vector3;
  size: THREE.Vector3;
}

// Event types
export interface GameEvents {
  'car:selected': { car: TrainCarEntity };
  'car:deselected': { car: TrainCarEntity };
  'car:damaged': { car: TrainCarEntity; damage: number; source: Projectile };
  'car:destroyed': { car: TrainCarEntity };
  'projectile:fired': { projectile: Projectile };
  'projectile:hit': { projectile: Projectile; target: TrainCarEntity };
  'projectile:missed': { projectile: Projectile };
  'turn:started': { player: PlayerID; turnNumber: number };
  'turn:ended': { player: PlayerID };
  'phase:changed': { phase: GamePhase };
  'game:won': { winner: PlayerID };
}

// Input state
export interface InputState {
  mouse: {
    position: THREE.Vector2;
    worldPosition: THREE.Vector3;
    isDown: boolean;
    button: number;
  };
  keyboard: {
    keys: Set<string>;
  };
}

// System update context
export interface UpdateContext {
  deltaTime: number;
  totalTime: number;
  inputState: InputState;
}
