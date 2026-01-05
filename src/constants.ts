/**
 * Game Constants - All measurements based on GAME_DESIGN.md
 * Physical game uses inches, we convert to 3D units (1 inch = 1 unit)
 */

// Unit conversion (1 inch = 1 unit in 3D space)
export const INCHES_TO_UNITS = 1;

// Play area dimensions (minimum from design doc)
export const PLAY_AREA = {
  WIDTH: 60 * INCHES_TO_UNITS,   // 60 inches
  DEPTH: 36 * INCHES_TO_UNITS,   // 36 inches
  GROUND_Y: 0,
} as const;

// Train car dimensions
export const CAR = {
  LENGTH: 2 * INCHES_TO_UNITS,   // 2 inches long
  WIDTH: 1 * INCHES_TO_UNITS,    // 1 inch wide
  HEIGHT: 1 * INCHES_TO_UNITS,   // 1 inch tall (approximate)
  WHEEL_RADIUS: 0.15 * INCHES_TO_UNITS,
  SPACING: 0.1 * INCHES_TO_UNITS, // Gap between cars in a train
} as const;

// Track dimensions
export const TRACK = {
  WIDTH: 1.2 * INCHES_TO_UNITS,
  RAIL_HEIGHT: 0.1 * INCHES_TO_UNITS,
  TIE_SPACING: 0.5 * INCHES_TO_UNITS,
  // Standard track lengths from design doc
  LENGTHS: {
    SHORT: 4 * INCHES_TO_UNITS,
    MEDIUM: 6 * INCHES_TO_UNITS,
    LONG: 8 * INCHES_TO_UNITS,
  },
  // Turn angles from design doc
  TURN_ANGLES: [30, 45, 90] as const,
} as const;

// String lengths for range measurement (from design doc)
export const STRING_LENGTHS = {
  SHORT: 8 * INCHES_TO_UNITS,
  MEDIUM_SHORT: 12 * INCHES_TO_UNITS,
  MEDIUM: 16 * INCHES_TO_UNITS,
  MEDIUM_LONG: 20 * INCHES_TO_UNITS,
  LONG: 24 * INCHES_TO_UNITS,
  VERY_LONG: 28 * INCHES_TO_UNITS,
} as const;

// Physics constants
export const PHYSICS = {
  GRAVITY: 32 * INCHES_TO_UNITS,  // ~32 inches/s² (scaled down for game feel)
  AIR_RESISTANCE: 0.01,           // Optional drag coefficient
  MAX_PROJECTILE_SPEED: 80 * INCHES_TO_UNITS,
  MIN_PROJECTILE_SPEED: 10 * INCHES_TO_UNITS,
} as const;

// Shot type parameters
export const SHOT_TYPES = {
  STRAIGHT: {
    name: 'Straight',
    gravityMultiplier: 0.3,      // Minimal gravity effect
    color: 0x00ff00,             // Green
    trailColor: 0x00ff00,
  },
  LOB: {
    name: 'Lob',
    gravityMultiplier: 1.0,      // Full gravity
    color: 0xffff00,             // Yellow
    trailColor: 0xffff00,
  },
  CURVE: {
    name: 'Curve',
    gravityMultiplier: 0.5,      // Moderate gravity
    curveStrength: 0.5,          // How much mouse affects trajectory
    color: 0xff00ff,             // Magenta
    trailColor: 0xff00ff,
  },
} as const;

// Car type stats (from GAME_DESIGN.md)
export const CAR_STATS = {
  // Launchers
  LAUNCHER_1: { hp: 3, energyCost: 2, range: 12, damage: 2, shotType: 'STRAIGHT' },
  LAUNCHER_2: { hp: 3, energyCost: 4, range: 16, damage: 4, shotType: 'STRAIGHT' },
  LAUNCHER_3: { hp: 5, energyCost: 7, range: 24, damage: 4, shotType: 'STRAIGHT' },
  LOB_LAUNCHER: { hp: 4, energyCost: 3, range: 20, damage: 2, shotType: 'LOB' },
  LOB_LAUNCHER_2: { hp: 4, energyCost: 6, range: 24, damage: 3, shotType: 'LOB' },
  CURVE_LAUNCHER: { hp: 3, energyCost: 4, range: 16, damage: 2, shotType: 'CURVE' },
  CURVE_LAUNCHER_2: { hp: 2, energyCost: 6, range: 28, damage: 2, shotType: 'CURVE' },
  
  // Engines
  ENGINE_1: { hp: 6, energyCost: 1, carsMoved: 3, distance: 4 },
  ENGINE_2: { hp: 6, energyCost: 2, carsMoved: 3, distance: 12 },
  ENGINE_3: { hp: 6, energyCost: 3, carsMoved: 3, distance: 20 },
  HEAVY_ENGINE: { hp: 6, energyCost: 2, carsMoved: 6, distance: 8 },
  STURDY_ENGINE: { hp: 10, energyCost: 2, carsMoved: 4, distance: 4 },
  
  // Generators
  STANDARD_GENERATOR: { hp: 6, energyPerTurn: 2, maxEnergy: 6 },
  STURDY_GENERATOR: { hp: 8, energyPerTurn: 2, maxEnergy: 4 },
  OVERCLOCKED_GENERATOR: { hp: 3, energyPerTurn: 3, maxEnergy: 6 },
  BACKUP_GENERATOR: { hp: 6, energyPerTurn: 1, maxEnergy: 8 },
  
  // Builders
  BUILDER_1: { hp: 6, energyCost: 2, buildRange: 4 },
  BUILDER_2: { hp: 6, energyCost: 4, buildRange: 8 },
} as const;

// Colors
export const COLORS = {
  // Players
  PLAYER_1: 0x4FC3F7,  // Light blue
  PLAYER_2: 0xFF8A65,  // Orange
  
  // Car types
  ENGINE: 0x8B4513,     // Saddle brown
  GENERATOR: 0xFFD700,  // Gold
  LAUNCHER: 0xDC143C,   // Crimson
  BUILDER: 0x228B22,    // Forest green
  
  // Environment
  GROUND: 0x2d5a27,     // Dark green
  GRID: 0x3d7a37,       // Lighter green
  TRACK_RAIL: 0x444444, // Dark gray
  TRACK_TIE: 0x8B4513,  // Brown
  OBSTACLE: 0x8B7355,   // Tan/cardboard
  
  // Effects
  SELECTION: 0x00ffff,  // Cyan
  DAMAGE: 0xff0000,     // Red
  HEAL: 0x00ff00,       // Green
} as const;

// Camera defaults
export const CAMERA = {
  FOV: 60,
  NEAR: 0.1,
  FAR: 1000,
  INITIAL_POSITION: { x: 30, y: 40, z: 50 },
  LOOK_AT: { x: 30, y: 0, z: 18 },
  MIN_DISTANCE: 10,
  MAX_DISTANCE: 150,
} as const;

// Game settings
export const GAME = {
  TURN_PHASES: ['GENERATE', 'BUILD', 'MOVE', 'LAUNCH', 'PLAY_CARDS', 'DRAW'] as const,
  MAX_CAR_CARDS_PER_TURN: 2,
  CONTROL_POINT_RADIUS: 4 * INCHES_TO_UNITS,
  VICTORY_POINTS_TO_WIN: 100,
} as const;
