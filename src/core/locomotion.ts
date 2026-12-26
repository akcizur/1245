import { ANIMATION_CLIP_MAP } from './catalog';
import type {
  AnimatorStateId,
  BlendWeights,
  HudSnapshot,
  InputSnapshot,
  InteractableItem,
  LocomotionState,
  MovementConfig,
} from './types';

export const WORLD_BOUND_X = 23.0;
export const WORLD_BOUND_Z = 19.0;

export type BuildingKind = 'panelak' | 'potraviny' | 'pekarna' | 'lekarna';

export interface BuildingObstacle {
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
}

export interface BuildingDef {
  id: string;
  name: string;
  kind: BuildingKind;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  wallThickness: number;
  height: number; // Strictly 1-story (přízemí only)
  enterable: boolean;
  doorSide: 'south' | 'north';
  doorXCenter: number;
  doorOpeningHalfWidth: number;
  doorHeight: number;
  interiorObstacles: BuildingObstacle[];
}

const MAIN_BUILDINGS: BuildingDef[] = [
  // North row: Panelák A (enterable), Potraviny (enterable), Pekárna (enterable), Panelák B (exterior)
  {
    id: 'panelak_a',
    name: 'Panelák A',
    kind: 'panelak',
    xMin: -14.5,
    xMax: -4.5,
    zMin: -9.5,
    zMax: -3.5,
    wallThickness: 0.24,
    height: 3.5,
    enterable: true,
    doorSide: 'south',
    doorXCenter: -9.5,
    doorOpeningHalfWidth: 1.0,
    doorHeight: 2.3,
    interiorObstacles: [
      { xMin: -14.2, xMax: -13.4, zMin: -8.2, zMax: -5.2 },
      { xMin: -5.8, xMax: -4.8, zMin: -8.4, zMax: -6.2 },
      // Potted fern near west front corner
      { xMin: -14.1, xMax: -13.5, zMin: -4.7, zMax: -4.1 },
    ],
  },
  {
    id: 'shop_potraviny',
    name: 'Potraviny',
    kind: 'potraviny',
    xMin: -2.5,
    xMax: 3.5,
    zMin: -8.5,
    zMax: -3.5,
    wallThickness: 0.22,
    height: 3.3,
    enterable: true,
    doorSide: 'south',
    doorXCenter: 0.5,
    doorOpeningHalfWidth: 0.95,
    doorHeight: 2.28,
    interiorObstacles: [
      // Checkout counter, cooler fridge & red shopping baskets
      { xMin: -2.2, xMax: 1.8, zMin: -8.2, zMax: -7.45 },
      { xMin: 2.2, xMax: 3.2, zMin: -6.8, zMax: -4.9 },
      { xMin: -2.15, xMax: -1.65, zMin: -4.6, zMax: -4.2 },
    ],
  },
  {
    id: 'shop_pekarna',
    name: 'Pekárna',
    kind: 'pekarna',
    xMin: 5.5,
    xMax: 11.5,
    zMin: -8.5,
    zMax: -3.5,
    wallThickness: 0.22,
    height: 3.3,
    enterable: true,
    doorSide: 'south',
    doorXCenter: 8.5,
    doorOpeningHalfWidth: 0.95,
    doorHeight: 2.28,
    interiorObstacles: [
      // Bakery pastry counter & grounded bell pedestal
      { xMin: 5.9, xMax: 10.6, zMin: -8.1, zMax: -7.35 },
      { xMin: 8.28, xMax: 8.72, zMin: -6.88, zMax: -6.52 },
    ],
  },
  {
    id: 'panelak_b',
    name: 'Panelák B',
    kind: 'panelak',
    xMin: 13.5,
    xMax: 21.5,
    zMin: -9.5,
    zMax: -3.5,
    wallThickness: 0.24,
    height: 3.5,
    enterable: true,
    doorSide: 'south',
    doorXCenter: 17.5,
    doorOpeningHalfWidth: 1.0,
    doorHeight: 2.3,
    interiorObstacles: [
      { xMin: 13.8, xMax: 14.55, zMin: -8.2, zMax: -5.2 },
      { xMin: 20.1, xMax: 21.15, zMin: -8.2, zMax: -6.2 },
      { xMin: 13.9, xMax: 14.5, zMin: -4.7, zMax: -4.1 },
    ],
  },
  // South row across the road: Panelák C, Lékárna, Panelák D (all enterable)
  {
    id: 'panelak_c',
    name: 'Panelák C',
    kind: 'panelak',
    xMin: -17.5,
    xMax: -7.5,
    zMin: 10.6,
    zMax: 16.6,
    wallThickness: 0.24,
    height: 3.5,
    enterable: true,
    doorSide: 'north',
    doorXCenter: -12.5,
    doorOpeningHalfWidth: 1.0,
    doorHeight: 2.3,
    interiorObstacles: [
      { xMin: -17.2, xMax: -16.45, zMin: 12.2, zMax: 15.2 },
      { xMin: -8.9, xMax: -7.85, zMin: 13.2, zMax: 15.2 },
      { xMin: -17.1, xMax: -16.5, zMin: 11.2, zMax: 11.8 },
    ],
  },
  {
    id: 'shop_lekarna',
    name: 'Lékárna',
    kind: 'lekarna',
    xMin: -4.5,
    xMax: 1.5,
    zMin: 10.6,
    zMax: 15.6,
    wallThickness: 0.22,
    height: 3.3,
    enterable: true,
    doorSide: 'north',
    doorXCenter: -1.5,
    doorOpeningHalfWidth: 0.95,
    doorHeight: 2.28,
    interiorObstacles: [
      // Pharmacy counter along South interior wall
      { xMin: -4.1, xMax: 1.1, zMin: 14.3, zMax: 15.2 },
    ],
  },
  {
    id: 'panelak_d',
    name: 'Panelák D',
    kind: 'panelak',
    xMin: 5.5,
    xMax: 15.5,
    zMin: 10.6,
    zMax: 16.6,
    wallThickness: 0.24,
    height: 3.5,
    enterable: true,
    doorSide: 'north',
    doorXCenter: 10.5,
    doorOpeningHalfWidth: 1.0,
    doorHeight: 2.3,
    interiorObstacles: [
      { xMin: 5.8, xMax: 6.55, zMin: 12.2, zMax: 15.2 },
      { xMin: 14.1, xMax: 15.15, zMin: 13.2, zMax: 15.2 },
      { xMin: 5.9, xMax: 6.5, zMin: 11.2, zMax: 11.8 },
    ],
  },
];

export interface StaticCircleObstacle {
  x: number;
  z: number;
  r: number;
}

// Single-source-of-truth exterior static colliders matched 1:1 to demoCourse.ts visual placements
export const WORLD_PROP_BOXES: readonly BuildingObstacle[] = [
  // 4 hardwood benches (1.56 x 0.44)
  { xMin: -4.2, xMax: -2.6, zMin: -1.49, zMax: -1.01 },
  { xMin: 3.7, xMax: 5.3, zMin: -1.49, zMax: -1.01 },
  { xMin: 2.6, xMax: 4.2, zMin: 9.31, zMax: 9.79 },
  { xMin: -7.2, xMax: -5.6, zMin: 9.31, zMax: 9.79 },
  // MHD bus shelter (14.5, -1.65): rear glass wall, left side wall, bench inside
  { xMin: 12.9, xMax: 16.1, zMin: -2.26, zMax: -2.08 },
  { xMin: 12.9, xMax: 13.08, zMin: -2.26, zMax: -1.16 },
  { xMin: 13.18, xMax: 14.92, zMin: -2.08, zMax: -1.62 },
  // Recycling station (-20.4, -10.95) - cleanly north of cobblestone apron
  { xMin: -22.36, xMax: -18.44, zMin: -11.51, zMax: -10.39 },
  // Utility cabinet (12.2, -2.75)
  { xMin: 11.72, xMax: 12.68, zMin: -3.02, zMax: -2.48 },
  // 6 concrete flower planters (1.56 x 0.78) - clear of utility cabinet, benches & trash bins
  { xMin: -3.95, xMax: -2.35, zMin: -3.4, zMax: -2.6 },
  { xMin: 3.3, xMax: 4.9, zMin: -3.4, zMax: -2.6 },
  { xMin: 13.07, xMax: 14.63, zMin: -3.39, zMax: -2.61 },
  { xMin: -9.03, xMax: -7.47, zMin: 9.73, zMax: 10.51 },
  { xMin: 0.07, xMax: 1.63, zMin: 9.73, zMax: 10.51 },
  { xMin: 15.4, xMax: 17.0, zMin: 9.7, zMax: 10.5 },
  // 4 parked European cars & van (exact footprint matching rotation in demoCourse.ts)
  { xMin: -20.5, xMax: -18.7, zMin: -8.1, zMax: -4.3 }, // parked1 blue hatchback (rot PI/2)
  { xMin: -23.0, xMax: -21.2, zMin: -8.1, zMax: -4.3 }, // parked2 crimson hatchback (rot PI/2)
  { xMin: 24.66, xMax: 26.54, zMin: -7.92, zMax: -3.68 }, // parkedVan white van (rot -PI/2)
  { xMin: 18.3, xMax: 22.1, zMin: 12.92, zMax: 14.68 }, // parked4 moss estate (rot 0)
  // 4 courtyard brick garages behind Panelák A/Potraviny (x = -12 + i*3.8, z = -16.5)
  { xMin: -13.9, xMax: -10.1, zMin: -19.0, zMax: -14.0 },
  { xMin: -10.1, xMax: -6.3, zMin: -19.0, zMax: -14.0 },
  { xMin: -6.3, xMax: -2.5, zMin: -19.0, zMax: -14.0 },
  { xMin: -2.5, xMax: 1.3, zMin: -19.0, zMax: -14.0 },
  // Intercom console pedestal (-7.8, -3.1)
  { xMin: -7.98, xMax: -7.62, zMin: -3.24, zMax: -2.96 },
];

export const WORLD_PROP_CIRCLES: readonly StaticCircleObstacle[] = [
  // Orange Czech postbox (-12.2, -2.55)
  { x: -12.2, z: -2.55, r: 0.28 },
  // MHD bus stop totem pole (14.5 + 2.02, -1.65 + 0.38)
  { x: 16.52, z: -1.27, r: 0.14 },
  // 3 trash bins
  { x: -2.35, z: -1.25, r: 0.24 },
  { x: 5.55, z: -1.25, r: 0.24 },
  { x: 2.35, z: 9.55, r: 0.24 },
  // 10 town tree trunks
  { x: -15.45, z: -5.8, r: 0.32 },
  { x: -17.0, z: -1.35, r: 0.28 },
  { x: -3.5, z: -10.8, r: 0.32 },
  { x: 4.5, z: -10.8, r: 0.35 },
  { x: 12.6, z: -10.8, r: 0.3 },
  { x: 22.6, z: -3.8, r: 0.32 },
  { x: -19.8, z: 11.4, r: 0.32 },
  { x: -6.0, z: 15.2, r: 0.28 },
  { x: 3.5, z: 14.8, r: 0.34 },
  { x: 17.6, z: 11.8, r: 0.3 },
  // 8 street lamp poles
  { x: -12.5, z: 1.0, r: 0.18 },
  { x: -6.0, z: 1.0, r: 0.18 },
  { x: 6.0, z: 1.0, r: 0.18 },
  { x: 14.0, z: 1.0, r: 0.18 },
  { x: -11.5, z: 7.8, r: 0.18 },
  { x: -4.2, z: 7.8, r: 0.18 },
  { x: 3.1, z: 7.8, r: 0.18 },
  { x: 12.5, z: 7.8, r: 0.18 },
  // 4 crosswalk sign poles
  { x: -4.15, z: 1.12, r: 0.12 },
  { x: -7.85, z: 7.68, r: 0.12 },
  { x: 7.85, z: 1.12, r: 0.12 },
  { x: 4.15, z: 7.68, r: 0.12 },
];

export const PICKUP_CRATE_HOME = { x: -1.4, z: -2.8, half: 0.29 } as const;

function pushOutOfAabb(
  x: number,
  z: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  radius: number
): { x: number; z: number; hit: boolean } {
  const eMinX = minX - radius;
  const eMaxX = maxX + radius;
  const eMinZ = minZ - radius;
  const eMaxZ = maxZ + radius;
  if (x > eMinX && x < eMaxX && z > eMinZ && z < eMaxZ) {
    const pushL = x - eMinX;
    const pushR = eMaxX - x;
    const pushN = z - eMinZ;
    const pushS = eMaxZ - z;
    const m = Math.min(pushL, pushR, pushN, pushS);
    if (m === pushL) return { x: eMinX, z, hit: true };
    if (m === pushR) return { x: eMaxX, z, hit: true };
    if (m === pushN) return { x, z: eMinZ, hit: true };
    return { x, z: eMaxZ, hit: true };
  }
  return { x, z, hit: false };
}

/**
 * Unified solid collision solver for buildings (including split walls & doorway openings),
 * interior furniture, street props, parked cars, garages, tree trunks, poles & unpicked crate.
 * Shared across Player, NPCs, dogs, cats, and ground pigeons so nothing passes through anything.
 */
export function resolveWorldObstacles(
  x: number,
  z: number,
  prevX: number,
  prevZ: number,
  radius: number,
  opts?: {
    allowOpenDoorFor?: (b: BuildingDef) => boolean;
    includeCrate?: boolean;
    boundsPad?: number;
  }
): { x: number; z: number; hit: boolean } {
  const pad = opts?.boundsPad ?? 0;
  let nx = clamp(x, -WORLD_BOUND_X + pad, WORLD_BOUND_X - pad);
  let nz = clamp(z, -WORLD_BOUND_Z + pad, WORLD_BOUND_Z - pad);
  let hit = nx !== x || nz !== z;

  // 1. All 7 buildings (split walls + doorway opening + interior obstacles)
  for (let bi = 0; bi < COURSE.buildings.length; bi++) {
    const b = COURSE.buildings[bi];
    const ht = b.wallThickness * 0.5;

    if (!b.enterable) {
      const r = pushOutOfAabb(nx, nz, b.xMin, b.xMax, b.zMin, b.zMax, ht + radius);
      if (r.hit) {
        nx = r.x;
        nz = r.z;
        hit = true;
      }
      continue;
    }

    // Solid west & east walls (exact slabs — prevents corner tunneling!)
    const rW = pushOutOfAabb(nx, nz, b.xMin - ht, b.xMin + ht, b.zMin - ht, b.zMax + ht, radius);
    if (rW.hit) {
      nx = rW.x;
      nz = rW.z;
      hit = true;
    }
    const rE = pushOutOfAabb(nx, nz, b.xMax - ht, b.xMax + ht, b.zMin - ht, b.zMax + ht, radius);
    if (rE.hit) {
      nx = rE.x;
      nz = rE.z;
      hit = true;
    }

    // Back wall (opposite doorSide)
    const backZ = b.doorSide === 'south' ? b.zMin : b.zMax;
    const rBack = pushOutOfAabb(nx, nz, b.xMin - ht, b.xMax + ht, backZ - ht, backZ + ht, radius);
    if (rBack.hit) {
      nx = rBack.x;
      nz = rBack.z;
      hit = true;
    }

    // Front wall split around doorway opening (with exact frame side edges!)
    const frontZ = b.doorSide === 'south' ? b.zMax : b.zMin;
    const doorMinX = b.doorXCenter - b.doorOpeningHalfWidth;
    const doorMaxX = b.doorXCenter + b.doorOpeningHalfWidth;

    const rFL = pushOutOfAabb(nx, nz, b.xMin - ht, doorMinX, frontZ - ht, frontZ + ht, radius);
    if (rFL.hit) {
      nx = rFL.x;
      nz = rFL.z;
      hit = true;
    }
    const rFR = pushOutOfAabb(nx, nz, doorMaxX, b.xMax + ht, frontZ - ht, frontZ + ht, radius);
    if (rFR.hit) {
      nx = rFR.x;
      nz = rFR.z;
      hit = true;
    }

    // Closed sliding door leaves block passage cleanly until opened
    const doorOpen = opts?.allowOpenDoorFor ? opts.allowOpenDoorFor(b) : false;
    if (!doorOpen) {
      const rDoor = pushOutOfAabb(nx, nz, doorMinX, doorMaxX, frontZ - ht, frontZ + ht, radius);
      if (rDoor.hit) {
        // Keep entity on the side it came from
        if (Math.abs(prevZ - frontZ) >= 0.02) {
          nz = prevZ < frontZ ? frontZ - ht - radius : frontZ + ht + radius;
        } else {
          nx = rDoor.x;
          nz = rDoor.z;
        }
        hit = true;
      }
    }

    // Interior counters, shelves, mailboxes
    for (let oi = 0; oi < b.interiorObstacles.length; oi++) {
      const obs = b.interiorObstacles[oi];
      const rObs = pushOutOfAabb(nx, nz, obs.xMin, obs.xMax, obs.zMin, obs.zMax, radius);
      if (rObs.hit) {
        nx = rObs.x;
        nz = rObs.z;
        hit = true;
      }
    }
  }

  // 2. Exterior static prop boxes, parked cars, planters, benches, bus shelter, garages
  for (let i = 0; i < WORLD_PROP_BOXES.length; i++) {
    const box = WORLD_PROP_BOXES[i];
    const r = pushOutOfAabb(nx, nz, box.xMin, box.xMax, box.zMin, box.zMax, radius);
    if (r.hit) {
      nx = r.x;
      nz = r.z;
      hit = true;
    }
  }

  // 3. Unpicked crate at Potraviny
  if (opts?.includeCrate) {
    const rC = pushOutOfAabb(
      nx,
      nz,
      PICKUP_CRATE_HOME.x - PICKUP_CRATE_HOME.half,
      PICKUP_CRATE_HOME.x + PICKUP_CRATE_HOME.half,
      PICKUP_CRATE_HOME.z - PICKUP_CRATE_HOME.half,
      PICKUP_CRATE_HOME.z + PICKUP_CRATE_HOME.half,
      radius
    );
    if (rC.hit) {
      nx = rC.x;
      nz = rC.z;
      hit = true;
    }
  }

  // 4. Exterior cylindrical poles, bins, postbox, tree trunks
  for (let i = 0; i < WORLD_PROP_CIRCLES.length; i++) {
    const c = WORLD_PROP_CIRCLES[i];
    const dx = nx - c.x;
    const dz = nz - c.z;
    const minD = c.r + radius;
    const d2 = dx * dx + dz * dz;
    if (d2 < minD * minD) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        nx = c.x + (dx / d) * minD;
        nz = c.z + (dz / d) * minD;
      } else {
        nx = c.x + minD;
      }
      hit = true;
    }
  }

  return { x: nx, z: nz, hit };
}

/**
 * Checks if a ground point (x, z) is clear of buildings, props, cars, poles, and trees.
 */
export function isPositionClear(x: number, z: number, radius: number, includeRoad = false): boolean {
  if (includeRoad && z >= COURSE.road.zMin - radius && z <= COURSE.road.zMax + radius) return false;
  const res = resolveWorldObstacles(x, z, x, z, radius, { includeCrate: true });
  return !res.hit;
}

// Single-story Czech sídliště layout shared between physics collision and Three.js rendering
export const COURSE = {
  road: {
    zMin: 1.6,
    zMax: 7.2,
    centerZ: 4.4,
    width: 5.6,
    crosswalkXs: [-6.0, 6.0] as const,
    crosswalkHalfX: 1.4,
  },
  sidewalkNorth: { zMin: -3.5, zMax: 1.6 },
  sidewalkSouth: { zMin: 7.2, zMax: 10.6 },
  buildings: MAIN_BUILDINGS,
  // Primary building alias (Panelák A) for backward compatibility
  building: MAIN_BUILDINGS[0],
} as const;

export function findBuildingAt(x: number, z: number, margin = 0): BuildingDef | null {
  for (let i = 0; i < COURSE.buildings.length; i++) {
    const b = COURSE.buildings[i];
    if (!b.enterable) continue;
    if (
      x >= b.xMin + margin &&
      x <= b.xMax - margin &&
      z >= b.zMin + margin &&
      z <= b.zMax - margin
    ) {
      return b;
    }
  }
  return null;
}

export function isInsideBuilding(x: number, z: number, margin = 0): boolean {
  return findBuildingAt(x, z, margin) !== null;
}

export const ISOMETRIC_ANGLES = [
  { index: 0, label: '45°', compass: 'JV', yawRad: Math.PI * 0.25 },
  { index: 1, label: '135°', compass: 'SV', yawRad: Math.PI * 0.75 },
  { index: 2, label: '225°', compass: 'SZ', yawRad: Math.PI * 1.25 },
  { index: 3, label: '315°', compass: 'JZ', yawRad: Math.PI * 1.75 },
] as const;

export function wrapIsoAngleIndex(index: number): 0 | 1 | 2 | 3 {
  return (((index % 4) + 4) % 4) as 0 | 1 | 2 | 3;
}

export function getIsometricYawRadians(index: number): number {
  return ISOMETRIC_ANGLES[wrapIsoAngleIndex(index)].yawRad;
}

/**
 * Converts screen-relative WASD input (screenX: right +, screenY: up +)
 * into stepLocomotion world input (moveX: +X world, moveZ: -Z world)
 * for an orthographic isometric camera orbiting at camYaw.
 */
export function screenInputToWorld(
  screenX: number,
  screenY: number,
  camYaw: number
): { moveX: number; moveZ: number } {
  const c = Math.cos(camYaw);
  const s = Math.sin(camYaw);
  return {
    moveX: screenX * c - screenY * s,
    moveZ: screenX * s + screenY * c,
  };
}

export function createInitialInteractables(): InteractableItem[] {
  return [
    {
      id: 'button_console',
      kind: 'button',
      label: 'Interkom Paneláku A',
      actionLabel: 'Zazvonit',
      x: -7.8,
      y: 0,
      z: -3.1,
      anchorY: 1.48,
      radius: 2.0,
      active: false,
      clipId: 'push_button',
    },
    {
      id: 'pickup_crate',
      kind: 'pickup',
      label: 'Bedna u Potravin',
      actionLabel: 'Zvednout',
      x: -1.4,
      y: 0,
      z: -2.8,
      anchorY: 0.72,
      radius: 1.95,
      active: false,
      clipId: 'pick_up',
    },
    {
      id: 'lever_station',
      kind: 'lever',
      label: 'Zvonek v Pekárně',
      actionLabel: 'Přepnout',
      x: 8.5,
      y: 0,
      z: -6.7,
      anchorY: 1.45,
      radius: 2.0,
      active: false,
      clipId: 'lever_pull',
    },
  ];
}

export function createInitialState(): LocomotionState {
  return {
    x: 0.5,
    y: 0,
    z: 0.4,
    yaw: 0, // facing -Z toward Potraviny & courtyard
    vx: 0,
    vy: 0,
    vz: 0,
    lastRootDeltaX: 0,
    lastRootDeltaZ: 0,
    speedParam: 0,
    directionParam: 0,
    moveXSmoothed: 0,
    moveYSmoothed: 0,
    isGrounded: true,
    isCrouching: false,
    groundHeight: 0,
    surfaceName: 'Chodník',
    activeState: 'Locomotion',
    previousState: 'Locomotion',
    stateTime: 0,
    activeClipId: 'idle',
    activeClipDuration: 2.4,
    activeClipLoop: true,
    transitionTimer: 0,
    cyclePhase: 0,
    lastFootstepIndex: -1,
    attackVariant: 0,
    previewTimer: 0,
    elapsed: 0,
    hitCount: 0,
    blendWeights: computeBlendWeights(0, 0),
    interactables: createInitialInteractables(),
    nearestInteractableId: null,
    doorOpenAmount: 0,
    buildingDoorOpenAmount: 0,
    isIndoor: false,
    leverAngle: 0,
    buttonPressedAmount: 0,
    dummyHitTilt: 0,
    dummyHitVel: 0,
    cubePickedUp: false,
    pendingClimbMount: false,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    hitstopTimer: 0,
    cameraTrauma: 0,
    completedStationIds: [],
    courseTimer: 0,
    events: [],
    nextEventId: 1,
    lastEventTag: null,
    lastEventTime: -1,
  };
}

/**
 * Pure 2D Freeform Directional Blend Tree calculation across 9 nodes:
 * Idle (0,0), Walk F/B/L/R (±0.4), Run F/B/L/R (±1.0).
 * Uses inverse-distance gradient weighting matching Unity's directional feel.
 */
export function computeBlendWeights(mx: number, my: number): BlendWeights {
  const x = clamp(mx, -1, 1);
  const y = clamp(my, -1, 1);
  const mag = Math.hypot(x, y);

  if (mag < 0.001) {
    return {
      idle: 1,
      walkFwd: 0,
      walkBack: 0,
      walkLeft: 0,
      walkRight: 0,
      runFwd: 0,
      runBack: 0,
      runLeft: 0,
      runRight: 0,
    };
  }

  // Normalized direction weights (cardinal projection)
  const dirFwd = Math.max(0, y) / mag;
  const dirBack = Math.max(0, -y) / mag;
  const dirLeft = Math.max(0, -x) / mag;
  const dirRight = Math.max(0, x) / mag;
  const dirSum = dirFwd + dirBack + dirLeft + dirRight || 1;

  const nFwd = dirFwd / dirSum;
  const nBack = dirBack / dirSum;
  const nLeft = dirLeft / dirSum;
  const nRight = dirRight / dirSum;

  const walkThreshold = 0.4;
  let idleW = 0;
  let walkW = 0;
  let runW = 0;

  if (mag <= walkThreshold) {
    walkW = mag / walkThreshold;
    idleW = 1 - walkW;
  } else {
    runW = clamp((mag - walkThreshold) / (1 - walkThreshold), 0, 1);
    walkW = 1 - runW;
  }

  return {
    idle: round3(idleW),
    walkFwd: round3(walkW * nFwd),
    walkBack: round3(walkW * nBack),
    walkLeft: round3(walkW * nLeft),
    walkRight: round3(walkW * nRight),
    runFwd: round3(runW * nFwd),
    runBack: round3(runW * nBack),
    runLeft: round3(runW * nLeft),
    runRight: round3(runW * nRight),
  };
}

/**
 * Evaluates terrain height & surface label simulating GroundDetector SphereCast.
 * Single-story sídliště: all ground floors are y=0, with labeled shops, panel house, road, crosswalks, and sidewalks.
 */
export function sampleGround(x: number, z: number, _currentY = 0): { height: number; surface: string } {
  const inside = findBuildingAt(x, z, 0);
  if (inside) {
    return { height: 0, surface: inside.name };
  }

  if (z >= COURSE.road.zMin && z <= COURSE.road.zMax) {
    for (let i = 0; i < COURSE.road.crosswalkXs.length; i++) {
      if (Math.abs(x - COURSE.road.crosswalkXs[i]) <= COURSE.road.crosswalkHalfX) {
        return { height: 0, surface: 'Přechod' };
      }
    }
    return { height: 0, surface: 'Silnice' };
  }

  if (
    (z >= COURSE.sidewalkNorth.zMin && z <= COURSE.sidewalkNorth.zMax) ||
    (z >= COURSE.sidewalkSouth.zMin && z <= COURSE.sidewalkSouth.zMax)
  ) {
    return { height: 0, surface: 'Chodník' };
  }

  return { height: 0, surface: 'Sídliště · zeleň' };
}

export function findNearestInteractable(
  x: number,
  y: number,
  z: number,
  interactables: InteractableItem[],
  range: number
): InteractableItem | null {
  let best: InteractableItem | null = null;
  let bestDist = Infinity;

  for (const item of interactables) {
    const dist = Math.hypot(item.x - x, (item.y - y) * 0.5, item.z - z);
    const maxR = Math.max(range, item.radius);
    if (dist <= maxR && dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

export function emitEvent(state: LocomotionState, tag: string, source: string): void {
  state.events.unshift({
    id: state.nextEventId++,
    time: state.elapsed,
    tag,
    source,
  });
  if (state.events.length > 10) {
    state.events.length = 10;
  }
  state.lastEventTag = tag;
  state.lastEventTime = state.elapsed;
}

export function transitionToState(
  state: LocomotionState,
  target: AnimatorStateId,
  clipId: string | null,
  transitionDuration: number
): void {
  if (state.activeState !== target || state.activeClipId !== clipId) {
    state.previousState = state.activeState;
    state.activeState = target;
    state.stateTime = 0;
    state.transitionTimer = Math.max(0.05, transitionDuration);
    state.activeClipId = clipId;
    const clip = clipId ? ANIMATION_CLIP_MAP.get(clipId) : undefined;
    state.activeClipDuration = clip ? clip.duration : 0.8;
    state.activeClipLoop = clip ? clip.loopTime : true;
  }
}

export function triggerClipPreview(
  state: LocomotionState,
  clipId: string,
  config: MovementConfig
): void {
  const clip = ANIMATION_CLIP_MAP.get(clipId);
  if (!clip) return;

  if (clipId.startsWith('crouch_')) {
    state.isCrouching = true;
    transitionToState(state, 'CrouchBlend', clipId, config.transitionDuration);
    return;
  }

  if (clipId === 'jump_start') {
    state.vy = Math.sqrt(Math.max(0.1, config.jumpHeight) * -2 * config.gravity);
    state.y = Math.max(state.y, state.groundHeight + 0.02);
    state.isGrounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    transitionToState(state, 'Jump', 'jump_start', 0.08);
    emitEvent(state, 'JumpTakeoff', 'Jump Start');
    return;
  }

  if (clipId === 'fall_loop') {
    state.y = Math.max(state.groundHeight + 1.4, state.y);
    state.vy = -0.5;
    state.isGrounded = false;
    transitionToState(state, 'Fall', 'fall_loop', 0.1);
    return;
  }

  if (clipId === 'death') {
    transitionToState(state, 'Death', 'death', 0.12);
    emitEvent(state, 'CharacterDefeated', 'Death');
    return;
  }

  if (clipId === 'punch_l' || clipId === 'punch_r') {
    transitionToState(state, 'Attack', clipId, 0.1);
    emitEvent(state, clipId === 'punch_l' ? 'PunchHit_L' : 'PunchHit_R', clip.name);
    return;
  }

  if (clipId === 'open_door') {
    const door = state.interactables.find((i) => i.id === 'demo_door');
    if (door) door.active = !door.active;
    emitEvent(state, 'DoorSwing', 'Open Door');
  } else if (clipId === 'lever_pull') {
    const lever = state.interactables.find((i) => i.id === 'lever_station');
    if (lever) lever.active = !lever.active;
    emitEvent(state, 'LeverToggled', 'Lever Pull');
  } else if (clipId === 'push_button') {
    const btn = state.interactables.find((i) => i.id === 'button_console');
    if (btn) btn.active = !btn.active;
    emitEvent(state, 'ButtonPressed', 'Push Button');
  } else if (clipId === 'pick_up') {
    const cube = state.interactables.find((i) => i.id === 'pickup_crate');
    if (cube) {
      cube.active = !cube.active;
      state.cubePickedUp = cube.active;
    }
    emitEvent(state, 'ItemAttached', 'Pick Up');
  } else if (clipId === 'knockdown') {
    emitEvent(state, 'BodyImpactGround', 'Knockdown');
  } else if (clipId === 'hit_react') {
    emitEvent(state, 'HitImpulse', 'Hit React');
  } else if (clipId === 'slide') {
    emitEvent(state, 'SlideStart', 'Slide');
  } else if (clipId === 'climb_ledge') {
    emitEvent(state, 'LedgeGrab', 'Climb Ledge');
  } else if (clipId === 'get_up') {
    emitEvent(state, 'GetUpBalance', 'Get Up');
  }

  if (clip.stateTarget === 'Locomotion' || clip.stateTarget === 'CrouchBlend') {
    state.isCrouching = clip.stateTarget === 'CrouchBlend';
    state.previewTimer = clipId === 'idle' || clipId === 'crouch_idle' ? 0 : 2.6;
    if (clip.blendNode) {
      state.moveXSmoothed = clip.blendNode.x;
      state.moveYSmoothed = clip.blendNode.y;
      state.blendWeights = computeBlendWeights(clip.blendNode.x, clip.blendNode.y);
      state.speedParam = Math.hypot(clip.blendNode.x, clip.blendNode.y);
      state.directionParam = clip.blendNode.x;
    } else if (clipId === 'crouch_walk') {
      state.speedParam = 0.2;
    } else if (clipId === 'crouch_run') {
      state.speedParam = 0.45;
    } else if (clipId === 'stairs_up' || clipId === 'stairs_down') {
      state.speedParam = 0.42;
    }
    transitionToState(state, clip.stateTarget, clipId, config.transitionDuration);
  } else {
    state.previewTimer = 0;
    transitionToState(state, clip.stateTarget, clipId, 0.12);
  }
}

export function triggerInteractable(
  state: LocomotionState,
  itemId: string,
  config: MovementConfig
): boolean {
  const item = state.interactables.find((i) => i.id === itemId);
  if (!item) return false;

  // Turn character toward the interaction station
  const dx = item.x - state.x;
  const dz = item.z - state.z;
  if (Math.hypot(dx, dz) > 0.05) {
    state.yaw = Math.atan2(-dx, -dz);
  }

  switch (item.kind) {
    case 'pickup':
      item.active = !item.active;
      state.cubePickedUp = item.active;
      emitEvent(state, 'ItemAttached', 'Pick Up');
      transitionToState(state, 'Interact', 'pick_up', 0.1);
      break;
    case 'door':
      item.active = !item.active;
      emitEvent(state, 'DoorLatch', 'Open Door');
      emitEvent(state, item.active ? 'DoorSwingOpen' : 'DoorSwingClose', 'Open Door');
      transitionToState(state, 'Interact', 'open_door', 0.1);
      break;
    case 'lever':
      item.active = !item.active;
      emitEvent(state, 'LeverToggled', 'Lever Pull');
      transitionToState(state, 'Interact', 'lever_pull', 0.1);
      break;
    case 'button':
      item.active = !item.active;
      emitEvent(state, 'ButtonPressed', 'Push Button');
      transitionToState(state, 'Interact', 'push_button', 0.1);
      break;
    case 'ledge':
      state.pendingClimbMount = true;
      state.isGrounded = false;
      state.vy = 0;
      emitEvent(state, 'LedgeGrab', 'Climb Ledge');
      transitionToState(state, 'ClimbLedge', 'climb_ledge', 0.1);
      break;
    case 'slide':
      emitEvent(state, 'SlideStart', 'Slide');
      transitionToState(state, 'Slide', 'slide', 0.08);
      break;
    case 'combat': {
      const clipId = state.attackVariant % 2 === 0 ? 'punch_l' : 'punch_r';
      state.attackVariant += 1;
      state.hitCount += 1;
      state.dummyHitVel = 6.5;
      state.hitstopTimer = 0.045;
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.42);
      emitEvent(state, clipId === 'punch_l' ? 'PunchHit_L' : 'PunchHit_R', clipId === 'punch_l' ? 'Fist Punch L' : 'Fist Punch R');
      transitionToState(state, 'Attack', clipId, 0.08);
      break;
    }
    case 'knockdown':
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.55);
      emitEvent(state, 'BodyImpactGround', 'Knockdown');
      transitionToState(state, 'Knockdown', 'knockdown', 0.1);
      break;
  }

  if (!state.completedStationIds.includes(item.id)) {
    state.completedStationIds = [...state.completedStationIds, item.id];
  }

  return true;
}

export function resetState(state: LocomotionState): void {
  const fresh = createInitialState();
  Object.assign(state, fresh);
}

/**
 * Steps the pure simulation forward by dt seconds.
 * Implements MovementController.cs + GroundDetector.cs + InteractionSystem.cs behavior.
 */
export function stepLocomotion(
  state: LocomotionState,
  input: InputSnapshot,
  config: MovementConfig,
  rawDt: number
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return;

  // Decay camera trauma in real time even during hitstop
  state.cameraTrauma = Math.max(0, state.cameraTrauma - dt * 1.9);

  // Brief impact freeze (hitstop) for heavy punches
  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    if (input.jumpPressed) state.jumpBufferTimer = 0.12;
    return;
  }

  state.elapsed += dt;
  state.courseTimer += dt;
  state.stateTime += dt;
  state.transitionTimer = Math.max(0, state.transitionTimer - dt);
  if (input.jumpPressed) {
    state.jumpBufferTimer = 0.12;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }
  if (state.isGrounded) {
    state.coyoteTimer = 0.1;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  // Smooth interactable visual animations regardless of active state
  const door = state.interactables.find((i) => i.id === 'demo_door');
  const lever = state.interactables.find((i) => i.id === 'lever_station');
  const btn = state.interactables.find((i) => i.id === 'button_console');
  state.doorOpenAmount = damp(state.doorOpenAmount, door?.active ? 1 : 0, 5.5, dt);
  state.leverAngle = damp(state.leverAngle, lever?.active ? 1 : 0, 8.0, dt);
  state.buttonPressedAmount = damp(state.buttonPressedAmount, btn?.active ? 1 : 0, 12.0, dt);

  // Automatic proximity sliding double doors for ALL 7 enterable single-story buildings
  let nearestDoorDist = Infinity;
  let nearestDoorName = 'Dveře';
  for (let i = 0; i < COURSE.buildings.length; i++) {
    const b = COURSE.buildings[i];
    if (!b.enterable) continue;
    const doorZ = b.doorSide === 'south' ? b.zMax : b.zMin;
    const d = Math.hypot(state.x - b.doorXCenter, state.z - doorZ);
    if (d < nearestDoorDist) {
      nearestDoorDist = d;
      nearestDoorName = b.name;
    }
  }
  const doorShouldOpen = nearestDoorDist < 3.8;
  const prevBuildingDoor = state.buildingDoorOpenAmount;
  state.buildingDoorOpenAmount = damp(state.buildingDoorOpenAmount, doorShouldOpen ? 1 : 0, 11.0, dt);
  if (prevBuildingDoor < 0.25 && state.buildingDoorOpenAmount >= 0.25) {
    emitEvent(state, 'DoorSwingOpen', nearestDoorName);
  } else if (prevBuildingDoor > 0.25 && state.buildingDoorOpenAmount <= 0.25) {
    emitEvent(state, 'DoorSwingClose', nearestDoorName);
  }

  // Spring recoil physics for combat training dummy
  const springK = 42;
  const springDamp = 6.5;
  state.dummyHitVel += (-springK * state.dummyHitTilt - springDamp * state.dummyHitVel) * dt;
  state.dummyHitTilt += state.dummyHitVel * dt;

  // Handle Crouch toggle only in valid locomotion/air states
  const canToggleCrouch =
    state.activeState === 'Locomotion' ||
    state.activeState === 'CrouchBlend' ||
    state.activeState === 'Land' ||
    state.activeState === 'Jump' ||
    state.activeState === 'Fall';
  if (input.crouchToggle && canToggleCrouch) {
    state.isCrouching = !state.isCrouching;
  }

  // Handle Block held
  if (input.blockHeld && state.isGrounded && (state.activeState === 'Locomotion' || state.activeState === 'CrouchBlend')) {
    emitEvent(state, 'BlockGuardUp', 'Block');
    transitionToState(state, 'Block', 'block', 0.1);
  } else if (!input.blockHeld && state.activeState === 'Block') {
    transitionToState(state, state.isCrouching ? 'CrouchBlend' : 'Locomotion', state.isCrouching ? 'crouch_idle' : 'idle', 0.12);
  }

  // Normalize movement vector
  let inX = input.moveX;
  let inZ = input.moveZ;
  const inMag = Math.hypot(inX, inZ);
  if (inMag > 0.01) {
    const scale = inMag > 1 ? 1 / inMag : 1;
    inX *= scale;
    inZ *= scale;
  } else {
    inX = 0;
    inZ = 0;
  }

  // If Death state is active, allow waking up on Jump or Interact press
  if (state.activeState === 'Death') {
    if (input.jumpPressed || input.interactPressed) {
      transitionToState(state, 'GetUp', 'get_up', 0.18);
      emitEvent(state, 'GetUpBalance', 'Get Up');
    }
    state.speedParam = damp(state.speedParam, 0, 10, dt);
    state.blendWeights = computeBlendWeights(0, 0);
    return;
  }

  // Determine nearest interactable for InteractionSystem
  const nearest = findNearestInteractable(state.x, state.y, state.z, state.interactables, config.interactRange);
  state.nearestInteractableId = nearest ? nearest.id : null;

  // Trigger Interact (E)
  const canAction =
    state.isGrounded &&
    (state.activeState === 'Locomotion' || state.activeState === 'CrouchBlend');

  if (input.interactPressed && canAction && nearest) {
    triggerInteractable(state, nearest.id, config);
  }

  // Trigger Attack (F or click)
  if (input.attackPressed && canAction) {
    const clipId = state.attackVariant % 2 === 0 ? 'punch_l' : 'punch_r';
    state.attackVariant += 1;
    state.hitCount += 1;
    if (nearest?.kind === 'combat') {
      const dx = nearest.x - state.x;
      const dz = nearest.z - state.z;
      if (Math.hypot(dx, dz) > 0.05) {
        state.yaw = Math.atan2(-dx, -dz);
      }
      state.dummyHitVel = 6.5;
      state.hitstopTimer = 0.045;
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.42);
      if (!state.completedStationIds.includes(nearest.id)) {
        state.completedStationIds = [...state.completedStationIds, nearest.id];
      }
    } else {
      state.cameraTrauma = Math.min(1, state.cameraTrauma + 0.14);
    }
    emitEvent(state, clipId === 'punch_l' ? 'PunchHit_L' : 'PunchHit_R', clipId === 'punch_l' ? 'Fist Punch L' : 'Fist Punch R');
    transitionToState(state, 'Attack', clipId, 0.08);
  }

  // Smoothly complete ClimbLedge without referencing removed proving-ground platform
  if (state.activeState === 'ClimbLedge' && state.pendingClimbMount) {
    state.vy = 0;
  }

  // One-shot state completion (Exit Time transitions back to Locomotion)
  if (
    (state.activeState === 'Interact' ||
      state.activeState === 'Attack' ||
      state.activeState === 'HitReact' ||
      state.activeState === 'Slide' ||
      state.activeState === 'ClimbLedge' ||
      state.activeState === 'GetUp' ||
      state.activeState === 'Land') &&
    state.stateTime >= state.activeClipDuration
  ) {
    if (state.activeState === 'ClimbLedge' && state.pendingClimbMount) {
      state.pendingClimbMount = false;
      state.isGrounded = true;
      emitEvent(state, 'LedgeMount', 'Climb Ledge');
    } else if (state.activeState === 'Slide') {
      emitEvent(state, 'SlideEnd', 'Slide');
    }
    const nextState = state.isCrouching ? 'CrouchBlend' : 'Locomotion';
    const nextClip = state.isCrouching ? 'crouch_idle' : 'idle';
    transitionToState(state, nextState, nextClip, config.transitionDuration);
  }

  // Knockdown chains automatically to Get Up after brief ground hold
  if (state.activeState === 'Knockdown' && state.stateTime >= state.activeClipDuration + 0.35) {
    transitionToState(state, 'GetUp', 'get_up', 0.16);
    emitEvent(state, 'GetUpBalance', 'Get Up');
  }

  // Movement lock during one-shot combat/interact/slide/knockdown clips
  const movementLocked =
    state.activeState === 'Interact' ||
    state.activeState === 'Attack' ||
    state.activeState === 'Block' ||
    state.activeState === 'HitReact' ||
    state.activeState === 'Slide' ||
    state.activeState === 'Knockdown' ||
    state.activeState === 'GetUp' ||
    state.activeState === 'ClimbLedge';

  // Rotation toward input direction (mirrors MovementController.HandleInput)
  const effectiveInX = movementLocked ? 0 : inX;
  const effectiveInZ = movementLocked ? 0 : inZ;
  const moving = Math.hypot(effectiveInX, effectiveInZ) > 0.01;

  if (moving) {
    // Character forward is -Z when yaw = 0
    const targetYaw = Math.atan2(-effectiveInX, effectiveInZ);
    state.yaw = dampAngle(state.yaw, targetYaw, config.rotationSpeed, dt);
  }

  // Clear catalog preview immediately when user gives real movement input; otherwise tick preview
  const isPreviewingLocomotion = state.previewTimer > 0 && !moving && !input.jumpPressed && !input.attackPressed && !input.interactPressed;
  if (moving || input.jumpPressed || input.attackPressed || input.interactPressed) {
    state.previewTimer = 0;
  } else if (state.previewTimer > 0) {
    state.previewTimer = Math.max(0, state.previewTimer - dt);
  }

  // Compute speed & Animator params (mirrors MovementController.cs)
  const running = input.sprint && !state.isCrouching;
  const maxSpeed = state.isCrouching
    ? config.crouchSpeed
    : running
      ? config.runSpeed
      : config.walkSpeed;

  const inputMag = moving ? Math.min(1, Math.hypot(effectiveInX, effectiveInZ)) : 0;
  const targetWorldSpeed = inputMag * maxSpeed;
  const targetNormSpeed = config.runSpeed > 0 ? targetWorldSpeed / config.runSpeed : 0;

  if (!isPreviewingLocomotion) {
    // Apply damping similar to animator.SetFloat(..., 0.1f, Time.deltaTime)
    state.speedParam = damp(state.speedParam, targetNormSpeed, 10, dt);
    state.directionParam = damp(state.directionParam, effectiveInX, 10, dt);

    // For the 2D Freeform Directional Blend Tree:
    const nodeMag = running ? 1.0 : 0.4;
    const targetBlendX = moving ? effectiveInX * nodeMag : 0;
    const targetBlendY = moving ? effectiveInZ * nodeMag : 0;
    state.moveXSmoothed = damp(state.moveXSmoothed, targetBlendX, 10, dt);
    state.moveYSmoothed = damp(state.moveYSmoothed, targetBlendY, 10, dt);
    state.blendWeights = computeBlendWeights(state.moveXSmoothed, state.moveYSmoothed);
  }

  // Sync Locomotion / CrouchBlend state smoothly when grounded and not in one-shot action
  if (state.isGrounded && (state.activeState === 'Locomotion' || state.activeState === 'CrouchBlend')) {
    const desiredState: AnimatorStateId = state.isCrouching ? 'CrouchBlend' : 'Locomotion';
    if (state.activeState !== desiredState) {
      transitionToState(
        state,
        desiredState,
        state.isCrouching ? 'crouch_idle' : 'idle',
        config.transitionDuration
      );
    } else if (moving) {
      if (state.isCrouching) {
        state.activeClipId = input.sprint ? 'crouch_run' : 'crouch_walk';
      } else if (state.surfaceName === 'Schody') {
        state.activeClipId = effectiveInZ > 0 ? 'stairs_up' : 'stairs_down';
      } else {
        // Character rotates smoothly to face its movement vector (yaw -> targetYaw),
        // so ArrowLeft/ArrowRight/ArrowDown/A/D/S always play crisp forward locomotion instead of sideways strafe or moonwalk!
        state.activeClipId = running ? 'run_fwd' : 'walk_fwd';
      }
    } else if (!isPreviewingLocomotion) {
      state.activeClipId = state.isCrouching ? 'crouch_idle' : 'idle';
    }
  }

  // Horizontal displacement: stride cadence locked to real physical world speed so feet never skate or freeze on stop
  const currentWorldSpeed = Math.hypot(state.vx, state.vz);
  const strideLength = state.isCrouching ? 1.18 : running ? 2.95 : 1.72;
  const previewSpeed = isPreviewingLocomotion ? state.speedParam * config.runSpeed : 0;
  const activeStrideSpeed = moving ? targetWorldSpeed : Math.max(currentWorldSpeed, previewSpeed);
  const strideCadence = activeStrideSpeed > 0.12 ? activeStrideSpeed / strideLength : 0;
  const inWalkState = state.activeState === 'Locomotion' || state.activeState === 'CrouchBlend';
  if (strideCadence > 0 && state.isGrounded && inWalkState) {
    state.cyclePhase = (state.cyclePhase + dt * strideCadence) % 1;
    if (moving) {
      const footIdx = state.cyclePhase < 0.5 ? 0 : 1;
      if (footIdx !== state.lastFootstepIndex) {
        state.lastFootstepIndex = footIdx;
        const prefix = state.surfaceName === 'Schody' ? 'StairStep' : state.isCrouching ? 'Footstep_Soft' : 'Footstep';
        emitEvent(state, `${prefix}_${footIdx === 0 ? 'L' : 'R'}`, state.activeClipId ?? 'Locomotion');
      }
    }
  }

  const rootMotionFactor = config.applyRootMotion
    ? 1.0 + Math.sin(state.cyclePhase * Math.PI * 2 * 2) * 0.1
    : 1.0;

  let desiredVx = moving ? effectiveInX * targetWorldSpeed * rootMotionFactor : 0;
  let desiredVz = moving ? -effectiveInZ * targetWorldSpeed * rootMotionFactor : 0;

  // Slide adds forward drift along character facing
  if (state.activeState === 'Slide') {
    const slideDecay = Math.max(0, 1 - state.stateTime / Math.max(0.2, state.activeClipDuration));
    desiredVx = -Math.sin(state.yaw) * 5.2 * slideDecay;
    desiredVz = -Math.cos(state.yaw) * 5.2 * slideDecay;
  }

  // Carry horizontal momentum smoothly while airborne instead of halting abruptly in mid-air
  const accelDamp =
    !state.isGrounded && state.activeState !== 'Slide'
      ? moving
        ? 5.5
        : 2.2
      : config.applyRootMotion
        ? 16
        : 20;
  state.vx = damp(state.vx, desiredVx, accelDamp, dt);
  state.vz = damp(state.vz, desiredVz, accelDamp, dt);

  const deltaX = state.vx * dt;
  const deltaZ = state.vz * dt;
  state.lastRootDeltaX = deltaX;
  state.lastRootDeltaZ = deltaZ;

  // Apply X/Z with unified solid collision solver (buildings, per-building doors, interiors, street props, cars, trees & crate)
  const solved = resolveWorldObstacles(
    state.x + deltaX,
    state.z + deltaZ,
    state.x,
    state.z,
    0.28,
    {
      includeCrate: !state.cubePickedUp,
      allowOpenDoorFor: (b) => {
        const doorZ = b.doorSide === 'south' ? b.zMax : b.zMin;
        return Math.hypot(state.x - b.doorXCenter, state.z - doorZ) < 3.8;
      },
    }
  );
  state.x = solved.x;
  state.z = solved.z;

  // Indoor/outdoor transition with hysteresis around any enterable building doorway
  if (!state.isIndoor && isInsideBuilding(state.x, state.z, 0.14)) {
    state.isIndoor = true;
  } else if (state.isIndoor && !isInsideBuilding(state.x, state.z, -0.06)) {
    state.isIndoor = false;
  }

  // GroundDetector SphereCast update
  const ground = sampleGround(state.x, state.z, state.y);
  state.groundHeight = ground.height;
  state.surfaceName = ground.surface;

  const heightAboveGround = state.y - state.groundHeight;
  const wasGrounded = state.isGrounded;
  const groundSnapTolerance = Math.max(0.08, config.rayLength * 0.4);

  // Jump (Space) with coyote time + input buffering (never interrupt ClimbLedge/Knockdown/Interact/Attack/Block)
  const canJump =
    (state.isGrounded || state.coyoteTimer > 0) &&
    (state.activeState === 'Locomotion' ||
      state.activeState === 'CrouchBlend' ||
      state.activeState === 'Land' ||
      state.activeState === 'Slide');
  if (state.jumpBufferTimer > 0 && canJump) {
    state.vy = Math.sqrt(Math.max(0.1, config.jumpHeight) * -2 * config.gravity);
    state.y = Math.max(state.y, state.groundHeight + 0.02);
    state.isGrounded = false;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    transitionToState(state, 'Jump', 'jump_start', 0.08);
    emitEvent(state, 'JumpTakeoff', 'Jump Start');
  } else if (state.activeState !== 'ClimbLedge' && wasGrounded) {
    // Only stay snapped while already grounded; airborne landings are resolved after gravity integration
    // so crossing the ray tolerance mid-fall never swallows the Land animation or gets stuck in Fall.
    state.isGrounded = heightAboveGround <= groundSnapTolerance && state.vy <= 0.1;
  }

  // Gravity handling (skip ground snap while rising so steep stairs/ramps never cancel takeoff)
  if (state.activeState === 'ClimbLedge') {
    state.vy = 0;
  } else if (state.isGrounded && state.vy < 0) {
    state.vy = -2.0;
    state.y = state.groundHeight;
  } else {
    state.vy += config.gravity * dt;
    state.y += state.vy * dt;
    if (state.vy <= 0.25 && state.y <= state.groundHeight) {
      const impactSpeed = Math.abs(state.vy);
      state.y = state.groundHeight;
      state.isGrounded = true;
      state.vy = -2.0;
      if (!wasGrounded && impactSpeed >= 3.2) {
        state.cameraTrauma = Math.min(1, state.cameraTrauma + Math.min(0.32, impactSpeed * 0.025));
        transitionToState(state, 'Land', 'jump_land', 0.06);
        emitEvent(state, 'LandImpact', 'Jump Land');
      } else if (state.activeState === 'Jump' || state.activeState === 'Fall') {
        const nextState = state.isCrouching ? 'CrouchBlend' : 'Locomotion';
        const nextClip = state.isCrouching ? 'crouch_idle' : 'idle';
        transitionToState(state, nextState, nextClip, config.transitionDuration);
      }
    }
  }

  // Safety guard: never leave the character stuck in an airborne animation while grounded
  if (state.isGrounded && (state.activeState === 'Jump' || state.activeState === 'Fall')) {
    const nextState = state.isCrouching ? 'CrouchBlend' : 'Locomotion';
    const nextClip = state.isCrouching ? 'crouch_idle' : 'idle';
    transitionToState(state, nextState, nextClip, config.transitionDuration);
  }

  // Transition Jump -> Fall only after reaching true apex (descending) so full jump arc plays cleanly
  if (!state.isGrounded) {
    if (state.activeState === 'Jump' && (state.vy <= -0.35 || state.stateTime >= 0.42)) {
      transitionToState(state, 'Fall', 'fall_loop', 0.1);
    } else if (state.activeState === 'Locomotion' || state.activeState === 'CrouchBlend') {
      transitionToState(state, 'Fall', 'fall_loop', 0.1);
    }
  }
}

export function buildHudSnapshot(state: LocomotionState): HudSnapshot {
  const nearest = state.nearestInteractableId
    ? state.interactables.find((i) => i.id === state.nearestInteractableId) ?? null
    : null;
  const door = state.interactables.find((i) => i.id === 'demo_door');
  const lever = state.interactables.find((i) => i.id === 'lever_station');
  const btn = state.interactables.find((i) => i.id === 'button_console');

  return {
    activeState: state.activeState,
    activeClipId: state.activeClipId,
    speedParam: state.speedParam,
    worldSpeedMs: Math.hypot(state.vx, state.vz),
    directionParam: state.directionParam,
    moveX: state.moveXSmoothed,
    moveY: state.moveYSmoothed,
    isGrounded: state.isGrounded,
    isCrouching: state.isCrouching,
    surfaceName: state.surfaceName,
    elevation: state.y,
    nearestInteractable: nearest
      ? {
          id: nearest.id,
          label: nearest.label,
          actionLabel: nearest.actionLabel,
          kind: nearest.kind,
          active: nearest.active,
        }
      : null,
    lastEventTag: state.lastEventTag,
    events: state.events.slice(0, 5),
    blendWeights: state.blendWeights,
    worldX: state.x,
    worldZ: state.z,
    doorOpen: Boolean(door?.active),
    buildingDoorOpen: state.buildingDoorOpenAmount > 0.45,
    isIndoor: state.isIndoor,
    leverOn: Boolean(lever?.active),
    cubePickedUp: state.cubePickedUp,
    buttonActive: Boolean(btn?.active),
    completedCount: state.completedStationIds.length,
    totalStations: state.interactables.length,
    completedStationIds: state.completedStationIds,
    courseTimer: state.courseTimer,
    hitCount: state.hitCount,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}
